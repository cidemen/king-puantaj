package app.kingpuantaj;

import android.content.*;
import android.database.*;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.*;

/** Hands the one shared scoresheet picture to the app the user picks (WhatsApp, mail...). Read only. */
public class Pictures extends ContentProvider {
  File file() { return new File(getContext().getCacheDir(), "king.png"); }
  @Override public boolean onCreate() { return true; }
  @Override public String getType(Uri u) { return "image/png"; }
  @Override public ParcelFileDescriptor openFile(Uri u, String mode) throws FileNotFoundException {
    if (!"/king.png".equals(u.getPath()) || !"r".equals(mode)) throw new FileNotFoundException();
    return ParcelFileDescriptor.open(file(), ParcelFileDescriptor.MODE_READ_ONLY);
  }
  @Override public Cursor query(Uri u, String[] cols, String w, String[] a, String o) {
    MatrixCursor c = new MatrixCursor(new String[] {OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE});
    c.addRow(new Object[] {"king-puantaj.png", file().length()});
    return c;
  }
  @Override public Uri insert(Uri u, ContentValues v) { return null; }
  @Override public int delete(Uri u, String w, String[] a) { return 0; }
  @Override public int update(Uri u, ContentValues v, String w, String[] a) { return 0; }
}
