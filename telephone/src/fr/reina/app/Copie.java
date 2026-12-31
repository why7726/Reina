package fr.reina.app;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;

/** La vraie page, gardée dans l'espace privé de l'application : sans le PC, c'est elle qui s'ouvre, avec les discussions déjà vues. */
final class Copie {
  private static final int GROS = 12_000_000; private static final long TOUT = 90_000_000L;
  private final File d;
  Copie(File base) { d = new File(base, "copie"); d.mkdirs(); range(); }

  /** Ce qui peut être gardé : la page, ses morceaux, les réglages et les discussions. Jamais le coffre, les fichiers ou les commandes. */
  static boolean garde(String verbe, String chemin) {
    String u = chemin.split("\\?")[0]; if (!verbe.equals("GET") || u.contains("..")) return false;
    return u.equals("/") || u.matches("/[\\w./-]+\\.(js|css|svg|webp|jpg|png|woff2|json|mp3|wav|glb)") || u.matches("/api/(reglages|etat|discussions|(discussions|image)/[0-9a-f-]{36})");
  }
  private File f(String chemin) { return new File(d, chemin.split("\\?")[0].replaceAll("[^\\w.-]", "_")); }
  boolean a(String chemin) { return f(chemin).isFile(); }
  byte[] lis(String chemin) { try { return Files.readAllBytes(f(chemin).toPath()); } catch (IOException e) { return null; } }
  void vide() { File[] l = d.listFiles(); if (l != null) for (File x : l) x.delete(); }
  private void range() { File[] l = d.listFiles(); if (l == null) return; long n = 0; Arrays.sort(l, (a, b) -> Long.compare(b.lastModified(), a.lastModified())); for (File x : l) { n += x.length(); if (n > TOUT || x.getName().endsWith(".neuf")) x.delete(); } }

  /** Fait suivre la réponse du PC à la page, et la garde si elle est entière. */
  void suit(String chemin, InputStream in, OutputStream out) throws IOException {
    ByteArrayOutputStream k = new ByteArrayOutputStream(); byte[] t = new byte[32768]; int n; boolean trop = false;
    while ((n = in.read(t)) > 0) { out.write(t, 0, n); out.flush(); if (!trop) { if (k.size() + n > GROS) { trop = true; k = null; } else k.write(t, 0, n); } }
    if (trop) return; byte[] b = k.toByteArray(); if (!entiere(b)) return;
    File v = f(chemin), x = File.createTempFile("copie", ".neuf", d); try { Files.write(x.toPath(), b); Files.move(x.toPath(), v.toPath(), StandardCopyOption.REPLACE_EXISTING); } finally { x.delete(); }
  }
  static boolean entiere(byte[] b) {
    int q = -1; for (int i = 0; i + 3 < b.length && i < 48000; i++) if (b[i] == 13 && b[i + 1] == 10 && b[i + 2] == 13 && b[i + 3] == 10) { q = i + 4; break; }
    if (q < 0) return false; String[] l = new String(b, 0, q, StandardCharsets.ISO_8859_1).split("\r\n"); if (!l[0].contains(" 200")) return false;
    for (int i = 1; i < l.length; i++) { String h = l[i].toLowerCase(Locale.ROOT); if (h.startsWith("content-length:")) return b.length - q == Long.parseLong(h.substring(15).trim()); }
    return b.length - q >= 5 && new String(b, b.length - 5, 5, StandardCharsets.ISO_8859_1).equals("0\r\n\r\n"); // envoyée par morceaux : le dernier dit que c'est fini
  }
}
