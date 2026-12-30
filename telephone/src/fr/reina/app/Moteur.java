package fr.reina.app;

import android.content.Context;
import java.io.*;

/** Le moteur pour processeur voyage dans l'application et se déballe au premier usage. */
final class Moteur {
  static final String VERSION = "b13566";
  static synchronized File deballe(Context c) {
    File d = new File(c.getFilesDir(), "moteur-" + VERSION), fini = new File(d, "fini"); if (fini.exists()) return d;
    File[] vieux = c.getFilesDir().listFiles((x, n) -> n.startsWith("moteur-")); if (vieux != null) for (File v : vieux) { File[] l = v.listFiles(); if (l != null) for (File f : l) f.delete(); v.delete(); }
    d.mkdirs(); byte[] b = new byte[1 << 16];
    try (BufferedReader r = new BufferedReader(new InputStreamReader(c.getAssets().open("moteur/liste.txt")))) {
      String n; while ((n = r.readLine()) != null) if (n.matches("[\\w.-]+\\.so")) try (InputStream i = c.getAssets().open("moteur/" + n); OutputStream o = new FileOutputStream(new File(d, n))) { int k; while ((k = i.read(b)) > 0) o.write(b, 0, k); }
      return fini.createNewFile() ? d : null;
    } catch (IOException e) { return null; }
  }
}
