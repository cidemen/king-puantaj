package app.kingpuantaj;

import android.content.*;
import android.database.*;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.*;

/** Hands the shared scoresheet picture or the backup file to the app the user picks (WhatsApp, mail...). Read only. */
public class Pictures extends ContentProvider {
  static boolean json(Uri u) { return "/king-yedek.json".equals(u.getPath()); }
  File file(Uri u) { return new File(getContext().getCacheDir(), json(u) ? "king-yedek.json" : "king.png"); }
  @Override public boolean onCreate() { return true; }
  @Override public String getType(Uri u) { return json(u) ? "application/json" : "image/png"; }
  @Override public ParcelFileDescriptor openFile(Uri u, String mode) throws FileNotFoundException {
    if (!json(u) && !"/king.png".equals(u.getPath()) || !"r".equals(mode)) throw new FileNotFoundException();
    return ParcelFileDescriptor.open(file(u), ParcelFileDescriptor.MODE_READ_ONLY);
  }
  @Override public Cursor query(Uri u, String[] cols, String w, String[] a, String o) {
    MatrixCursor c = new MatrixCursor(new String[] {OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE});
    c.addRow(new Object[] {json(u) ? "king-yedek.json" : "king-puantaj.png", file(u).length()});
    return c;
  }
  @Override public Uri insert(Uri u, ContentValues v) { return null; }
  @Override public int delete(Uri u, String w, String[] a) { return 0; }
  @Override public int update(Uri u, ContentValues v, String w, String[] a) { return 0; }
}
