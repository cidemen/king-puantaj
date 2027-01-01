package app.kingpuantaj;

import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.*;

/** Lets the phones around the table join: hands them the pages, passes their taps to the game in the app, and shows them each change. Home network only. */
class Table {
  static final int PORT = 5464, MOST = 24;
  interface App {
    InputStream open(String asset) throws IOException;
    int act(String json);               // the game's answer: 200, 409 (too late) or 400
    void screens(String json);          // which phones are connected
  }
  private static class Screen { int seat = -1; String game = ""; }

  private final App app;
  private final Object news = new Object();
  private final List<Screen> screens = new ArrayList<>();
  private final Set<Socket> open = Collections.newSetFromMap(new ConcurrentHashMap<>());
  private ServerSocket server;
  private volatile String last = "";
  private volatile long version = 0;

  Table(App app) { this.app = app; }

  synchronized void start() {
    if (server != null) return;
    try {
      ServerSocket s = new ServerSocket();
      s.setReuseAddress(true);
      s.bind(new InetSocketAddress("0.0.0.0", PORT));
      server = s;
      thread(() -> { while (!s.isClosed()) try { Socket c = s.accept(); if (open.size() >= MOST * 3) c.close(); else { open.add(c); thread(() -> serve(c)); } } catch (IOException e) { } });
    } catch (IOException e) { server = null; }
  }
  synchronized void stop() {
    if (server == null) return;
    try { server.close(); } catch (IOException e) { }
    server = null;
    for (Socket c : open) try { c.close(); } catch (IOException e) { }
  }
  private static void thread(Runnable r) { Thread t = new Thread(r); t.setDaemon(true); t.start(); }

  void publish(String json) { synchronized (news) { if (json.equals(last)) return; last = json; version++; news.notifyAll(); } }

  /** this phone's own addresses at home: its hotspot first, then Wi-Fi */
  static List<String> addresses() {
    List<String> hot = new ArrayList<>(), wifi = new ArrayList<>();
    try {
      for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) {
        String name = n.getName();
        boolean ap = name.matches("(ap|swlan|softap|wlan[1-9]|wifi_br).*"), wl = name.matches("(wlan|eth).*");
        if (!n.isUp() || !(ap || wl)) continue;
        for (InetAddress a : Collections.list(n.getInetAddresses())) if (a instanceof Inet4Address && a.isSiteLocalAddress()) (ap ? hot : wifi).add(a.getHostAddress());
      }
    } catch (Exception e) { }
    hot.addAll(wifi);
    return hot;
  }
  static String address() { List<String> a = addresses(); return a.isEmpty() ? "" : a.get(0) + ":" + PORT; }

  private void serve(Socket c) {
    try {
      c.setSoTimeout(10000); c.setTcpNoDelay(true);
      InputStream in = new BufferedInputStream(c.getInputStream());
      OutputStream out = c.getOutputStream();
      String[] first = line(in).split(" ");
      Map<String, String> h = new HashMap<>();
      for (String l; !(l = line(in)).isEmpty(); ) { int i = l.indexOf(':'); if (i > 0 && h.size() < 60) h.put(l.substring(0, i).trim().toLowerCase(Locale.ROOT), l.substring(i + 1).trim()); }
      if (first.length < 2) return;
      String host = h.getOrDefault("host", ""), path = first[1].split("\\?")[0], query = first[1].contains("?") ? first[1].substring(first[1].indexOf('?') + 1) : "";
      InetAddress from = c.getInetAddress();
      boolean mine = false;
      for (String a : addresses()) mine |= host.equals(a + ":" + PORT);
      if (!mine || !(from.isSiteLocalAddress() || from.isLoopbackAddress())) { reply(out, 403, "application/json", "{}".getBytes()); return; } // also stops web pages elsewhere from reaching in
      if (first[0].equals("GET") && path.equals("/live")) { live(c, out, query); return; }
      if (first[0].equals("POST") && path.equals("/do")) {
        int n = -1;
        try { n = Integer.parseInt(h.getOrDefault("content-length", "")); } catch (NumberFormatException e) { }
        if (!("http://" + host).equals(h.get("origin")) || !h.getOrDefault("content-type", "").startsWith("application/json") || n < 0 || n > 4000) { reply(out, 403, "application/json", "{}".getBytes()); return; }
        byte[] b = new byte[n];
        new DataInputStream(in).readFully(b);
        reply(out, app.act(new String(b, StandardCharsets.UTF_8)), "application/json", "{}".getBytes());
        return;
      }
      String file = first[0].equals("GET") ? file(path) : null;
      if (file == null) { reply(out, 404, "application/json", "{}".getBytes()); return; }
      ByteArrayOutputStream all = new ByteArrayOutputStream();
      try (InputStream f = app.open(file)) { byte[] b = new byte[16384]; for (int n; (n = f.read(b)) > 0; ) all.write(b, 0, n); }
      reply(out, 200, type(file), all.toByteArray());
    } catch (IOException e) {
    } finally { open.remove(c); try { c.close(); } catch (IOException e) { } }
  }

  /** one phone's live line: it gets the newest state, however many changes it missed */
  private void live(Socket c, OutputStream out, String query) throws IOException {
    Screen s = new Screen();
    for (String q : query.split("&")) {
      if (q.startsWith("seat=")) try { s.seat = Integer.parseInt(q.substring(5)); } catch (NumberFormatException e) { }
      if (q.startsWith("game=") && q.substring(5).matches("\\d{0,20}")) s.game = q.substring(5);
    }
    synchronized (screens) { if (screens.size() >= MOST) { reply(out, 503, "application/json", "{}".getBytes()); return; } screens.add(s); }
    tell();
    try {
      out.write("HTTP/1.1 200 OK\r\nContent-Type: text/event-stream; charset=utf-8\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n".getBytes());
      out.flush();
      long sent = -1;
      while (!c.isClosed()) {
        String text;
        synchronized (news) {
          if (version == sent || last.isEmpty()) try { news.wait(3000); } catch (InterruptedException e) { return; }
          text = version == sent || last.isEmpty() ? "event: beat\ndata: " + System.currentTimeMillis() + "\n\n" : "data: " + last + "\n\n";
          sent = version;
        }
        out.write(text.getBytes(StandardCharsets.UTF_8));
        out.flush();
      }
    } finally { synchronized (screens) { screens.remove(s); } tell(); }
  }
  private void tell() {
    StringBuilder b = new StringBuilder("[");
    synchronized (screens) { for (Screen s : screens) b.append(b.length() > 1 ? "," : "").append("{\"seat\":").append(s.seat).append(",\"game\":\"").append(s.game).append("\"}"); }
    app.screens(b.append("]").toString());
  }

  private static String file(String p) {
    switch (p) {
      case "/": return "table/index.html";
      case "/table.js": case "/table.css": case "/icon-180.png": return "table" + p;
      case "/engine.js": case "/words.js": case "/art.js": case "/app.js": case "/style.css": case "/studio.svg": case "/fonts/yeseva-latin.woff2": case "/fonts/yeseva-latin-ext.woff2": return p.substring(1);
      default: return null;
    }
  }
  static String type(String p) {
    return p.endsWith(".html") ? "text/html" : p.endsWith(".js") ? "text/javascript" : p.endsWith(".css") ? "text/css" : p.endsWith(".svg") ? "image/svg+xml" : p.endsWith(".woff2") ? "font/woff2" : p.endsWith(".png") ? "image/png" : "";
  }
  private static String line(InputStream in) throws IOException {
    ByteArrayOutputStream b = new ByteArrayOutputStream();
    for (int x; (x = in.read()) != '\n'; ) { if (x < 0 || b.size() > 8000) throw new IOException(); if (x != '\r') b.write(x); }
    return b.toString("UTF-8");
  }
  private static void reply(OutputStream out, int code, String type, byte[] body) throws IOException {
    out.write(("HTTP/1.1 " + code + " X\r\nContent-Type: " + type + (type.startsWith("text") ? "; charset=utf-8" : "") + "\r\nContent-Length: " + body.length + "\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nX-Frame-Options: DENY\r\nConnection: close\r\n\r\n").getBytes());
    out.write(body);
    out.flush();
  }
}
