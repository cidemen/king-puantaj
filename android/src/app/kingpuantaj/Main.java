package app.kingpuantaj;

import android.app.Activity;
import android.content.*;
import android.graphics.Insets;
import android.net.Uri;
import android.os.*;
import android.util.Base64;
import android.view.*;
import android.webkit.*;
import android.widget.FrameLayout;
import java.io.*;
import java.util.concurrent.*;
import org.json.JSONObject;

/** One screen: shows the web page packed in the app, with the phone's own web engine. */
public class Main extends Activity {
  static final String HOST = "king.app.invalid"; // never leaves the phone: every request is answered from the app's files
  WebView web;
  FrameLayout frame;
  /** the other phones at the table, when this one holds the game */
  final Table table = new Table(new Table.App() {
    public InputStream open(String asset) throws IOException { return getAssets().open(asset); }
    public int act(String json) {
      int[] code = {503};
      CountDownLatch done = new CountDownLatch(1);
      runOnUiThread(() -> web.evaluateJavascript("window.kingDo ? kingDo(" + JSONObject.quote(json) + ") : 503", r -> { try { code[0] = Integer.parseInt(r); } catch (NumberFormatException e) { } done.countDown(); }));
      try { done.await(5, TimeUnit.SECONDS); } catch (InterruptedException e) { }
      return code[0];
    }
    public void screens(String json) { runOnUiThread(() -> web.evaluateJavascript("window.kingScreens && kingScreens(" + json + ")", null)); }
  });
  volatile boolean hosting = false;

  @Override protected void onCreate(Bundle saved) {
    super.onCreate(saved);
    frame = new FrameLayout(this);
    frame.setBackgroundColor(0xFF0A3126);
    setContentView(frame);
    frame.setOnApplyWindowInsetsListener((v, in) -> {
      if (Build.VERSION.SDK_INT >= 30) {
        Insets i = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
        v.setPadding(i.left, i.top, i.right, i.bottom);
        return WindowInsets.CONSUMED;
      }
      v.setPadding(in.getSystemWindowInsetLeft(), in.getSystemWindowInsetTop(), in.getSystemWindowInsetRight(), in.getSystemWindowInsetBottom());
      return in.consumeSystemWindowInsets();
    });
    open();
  }

  void open() {
    web = new WebView(this);
    web.setBackgroundColor(0xFF0C5560);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    web.addJavascriptInterface(new Bridge(), "AndroidKing");
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return file(r.getUrl()); }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        if (HOST.equals(r.getUrl().getHost())) return false;
        if ("https".equals(r.getUrl().getScheme())) try { startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl())); } catch (ActivityNotFoundException e) { }
        return true;
      }
      // the phone may stop the web engine when memory is short: start it again, the game is saved
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { frame.removeAllViews(); v.destroy(); open(); return true; }
    });
    frame.addView(web);
    web.loadUrl("https://" + HOST + "/index.html");
  }

  WebResourceResponse file(Uri u) {
    String p = u.getPath() == null ? "" : u.getPath().replaceFirst("^/", "");
    String type = Table.type(p);
    if (HOST.equals(u.getHost()) && !type.isEmpty()) try { return new WebResourceResponse(type, type.startsWith("text") ? "utf-8" : null, getAssets().open(p)); } catch (IOException e) { }
    return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", null, new ByteArrayInputStream(new byte[0]));
  }

  @Override public void onBackPressed() { web.evaluateJavascript("window.kingBack ? kingBack() : false", r -> { if (!"true".equals(r)) finish(); }); }
  @Override protected void onPause() { super.onPause(); if (!hosting) web.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); }
  @Override protected void onDestroy() { table.stop(); frame.removeAllViews(); web.destroy(); super.onDestroy(); }

  /** what the page may ask of the phone */
  class Bridge {
    @JavascriptInterface public void awake(boolean on) {
      runOnUiThread(() -> { if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); });
    }
    @JavascriptInterface public void hostStart() { hosting = true; table.start(); }
    @JavascriptInterface public void hostStop() { hosting = false; table.stop(); }
    @JavascriptInterface public String address() { return Table.address(); }
    @JavascriptInterface public void publish(String json) { table.publish(json); }
    @JavascriptInterface public void tap() { runOnUiThread(() -> web.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY)); }
    @JavascriptInterface public void share(String png, String name) {
      File f = new File(getCacheDir(), "king.png"); // always the same file, so shared pictures never pile up
      try (FileOutputStream o = new FileOutputStream(f)) { o.write(Base64.decode(png, Base64.DEFAULT)); } catch (IOException e) { return; }
      Uri u = Uri.parse("content://app.kingpuantaj.pictures/king.png");
      Intent i = new Intent(Intent.ACTION_SEND).setType("image/png").putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
      i.setClipData(ClipData.newRawUri(name, u));
      runOnUiThread(() -> startActivity(Intent.createChooser(i, null)));
    }
  }
}
