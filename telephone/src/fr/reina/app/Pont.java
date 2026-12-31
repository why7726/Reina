package fr.reina.app;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.SharedPreferences;
import android.net.Uri;
import android.provider.MediaStore.MediaColumns;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.util.*;
import java.util.concurrent.*;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Le pont : la page parle à 127.0.0.1 sur le téléphone, le pont fait suivre au PC ou au NAS (Tailscale ou Wi-Fi de la maison) en ajoutant la clé de l'appareil.
 * La page ne voit jamais la clé, et une autre application du téléphone n'entre pas : il faut le secret tiré à chaque lancement.
 */
final class Pont {
  static final class Rep { final String type; final InputStream corps; Rep(String t, InputStream i) { type = t; corps = i; } }
  interface Partages { Rep donne(int n) throws IOException; }

  final String secret; final int port;
  private final ServerSocket ecoute; private final Context ctx; private final SharedPreferences p; private final Partages partages; private final Copie copie; private volatile long absent; // le PC vient de ne pas répondre : inutile d'attendre encore à chaque morceau de la page
  private final ExecutorService fils = Executors.newCachedThreadPool(r -> { Thread t = new Thread(r, "pont"); t.setDaemon(true); return t; });

  Pont(Context c, Partages x) throws IOException {
    ctx = c.getApplicationContext(); partages = x; p = ctx.getSharedPreferences("lien", 0); copie = new Copie(ctx.getFilesDir());
    byte[] b = new byte[24]; new SecureRandom().nextBytes(b); StringBuilder s = new StringBuilder(); for (byte q : b) s.append(String.format("%02x", q)); secret = s.toString();
    ServerSocket e = null;
    for (int n = 8799; n < 8810 && e == null; n++) try { ServerSocket t = new ServerSocket(); t.setReuseAddress(true); t.bind(new InetSocketAddress(InetAddress.getByAddress(new byte[]{127, 0, 0, 1}), n), 64); e = t; } catch (IOException ignore) { }
    if (e == null) throw new IOException("aucun port libre");
    ecoute = e; port = e.getLocalPort();
    fils.execute(() -> { while (!ecoute.isClosed()) try { Socket k = ecoute.accept(); fils.execute(() -> sert(k)); } catch (IOException | RejectedExecutionException ex) { if (ecoute.isClosed()) return; } });
  }
  String ici() { return "http://127.0.0.1:" + port; }
  boolean relie() { return p.getString("cle", null) != null && p.getString("hote", null) != null; }
  void ferme() { try { ecoute.close(); } catch (IOException ignore) { } fils.shutdownNow(); }

  /** Une adresse Tailscale (100.64.0.0/10), ou une machine de la maison sur le même Wi-Fi. Jamais une adresse d'internet. */
  static boolean bonHote(String h) {
    if (h == null || !h.matches("\\d{1,3}(\\.\\d{1,3}){3}:\\d{2,5}")) return false;
    String[] q = h.split("[.:]"); int a = Integer.parseInt(q[0]), b = Integer.parseInt(q[1]);
    return (a == 100 && b >= 64 && b <= 127 || a == 10 || a == 192 && b == 168 || a == 172 && b >= 16 && b <= 31) && b < 256 && Integer.parseInt(q[2]) < 256 && Integer.parseInt(q[3]) < 256 && Integer.parseInt(q[4]) < 65536;
  }
  static Socket joint(String hote, int ms) throws IOException {
    if (!bonHote(hote)) throw new IOException("adresse refusée");
    String[] q = hote.split(":"); Socket s = new Socket(); s.setTcpNoDelay(true); s.connect(new InetSocketAddress(q[0], Integer.parseInt(q[1])), ms); return s;
  }

  static byte[] tete(InputStream in) throws IOException {
    ByteArrayOutputStream o = new ByteArrayOutputStream(1024); int v = 0, c;
    while ((c = in.read()) >= 0) { o.write(c); v = c == '\n' ? (v == 1 || v == 3 ? v + 1 : 0) : c == '\r' ? (v == 0 || v == 2 ? v + 1 : 1) : 0; if (v == 4) return o.toByteArray(); if (o.size() > 48000) break; }
    return null;
  }
  private static void pompe(InputStream a, OutputStream b) throws IOException { byte[] t = new byte[32768]; int n; while ((n = a.read(t)) > 0) { b.write(t, 0, n); b.flush(); } }
  private static byte[] octets(String s) { return s.getBytes(StandardCharsets.ISO_8859_1); }
  private static void dit(OutputStream o, int code, String type, InputStream corps) throws IOException {
    ByteArrayOutputStream b = new ByteArrayOutputStream(); if (corps != null) { pompe(corps, b); corps.close(); }
    o.write(octets("HTTP/1.1 " + code + " R\r\nContent-Type: " + type + "\r\nContent-Length: " + b.size() + "\r\nCache-Control: " + (code != 200 || type.startsWith("text/html") ? "no-store" : "max-age=600") + "\r\nX-Content-Type-Options: nosniff\r\nConnection: close\r\n\r\n")); b.writeTo(o); o.flush();
  }
  private static String type(String f) { return f.endsWith(".html") ? "text/html; charset=utf-8" : f.endsWith(".webp") ? "image/webp" : f.endsWith(".woff2") ? "font/woff2" : f.endsWith(".js") ? "text/javascript; charset=utf-8" : f.endsWith(".css") ? "text/css; charset=utf-8" : "application/octet-stream"; }

  private void sert(Socket c) {
    Socket s = null;
    try {
      c.setTcpNoDelay(true); InputStream in = new BufferedInputStream(c.getInputStream(), 32768); OutputStream out = c.getOutputStream();
      byte[] b = tete(in); if (b == null) return;
      String[] l = new String(b, StandardCharsets.ISO_8859_1).split("\r\n"), un = l[0].split(" "); if (un.length < 3) return;
      String chemin = un[1], cookie = "", accepte = ""; boolean monte = false; final boolean garde = Copie.garde(un[0], chemin), aCopie = garde && copie.a(chemin); StringBuilder h = new StringBuilder(l[0]).append("\r\n");
      for (int i = 1; i < l.length; i++) {
        int k = l[i].indexOf(':'); if (k < 1) continue; String n = l[i].substring(0, k).trim().toLowerCase(Locale.ROOT), v = l[i].substring(k + 1).trim();
        if (n.equals("cookie")) { cookie = v; continue; }
        if (n.equals("host") || n.equals("connection") || n.equals("x-reina-appareil") || n.equals("authorization") || n.equals("if-none-match") && garde && !aCopie) continue;
        if (n.equals("upgrade")) monte = true; if (n.equals("accept")) accepte = v;
        h.append(l[i]).append("\r\n");
      }
      boolean ami = false; for (String q : cookie.split(";")) { q = q.trim(); if (q.startsWith("pont=") && MessageDigest.isEqual(octets(q.substring(5)), octets(secret))) ami = true; }
      // retour d'un service après sa connexion dans le navigateur : le PC vérifie le code secret de la demande
      boolean retour = un[0].equals("GET") && chemin.startsWith("/callback?") && chemin.contains("state=");
      if (!ami && !retour) { dit(out, 403, "text/plain", null); return; }
      if (chemin.startsWith("/_local/")) { local(chemin.substring(8).split("\\?")[0], out); return; }
      if (chemin.equals("/_moteur/chat") && un[0].equals("POST")) { // le modèle du téléphone : même garde à l'entrée, et sa propre clé
        Cerveau k = Cerveau.de(ctx); int o = k.port; if (o == 0) { dit(out, 503, "application/json; charset=utf-8", new ByteArrayInputStream("{\"erreur\":\"dort\"}".getBytes(StandardCharsets.UTF_8))); return; }
        s = new Socket(); s.setTcpNoDelay(true); s.connect(new InetSocketAddress(InetAddress.getByAddress(new byte[]{127, 0, 0, 1}), o), 3000);
        String t = h.toString(); t = "POST /v1/chat/completions HTTP/1.1" + t.substring(t.indexOf("\r\n")) + "Host: moteur\r\nAuthorization: Bearer " + k.cle + "\r\nConnection: close\r\n\r\n"; final Socket m = s; final OutputStream mo = s.getOutputStream(); mo.write(octets(t)); mo.flush();
        fils.execute(() -> { try { pompe(in, mo); } catch (IOException ignore) { } try { m.close(); } catch (IOException ignore) { } }); // la page s'en va : le modèle s'arrête d'écrire
        pompe(s.getInputStream(), out); return;
      }
      boolean page = chemin.split("\\?")[0].equals("/") && accepte.contains("text/html");
      boolean seule = Cerveau.de(ctx).pret(), sonde = monte || page || chemin.equals("/api/telephone");
      try { if (!sonde && seule && android.os.SystemClock.elapsedRealtime() < absent) throw new IOException("absent"); s = joint(p.getString("hote", ""), page && seule ? 3500 : 6000); absent = 0; } catch (IOException e) {
        if (sonde || absent == 0) absent = android.os.SystemClock.elapsedRealtime() + 6000;
        // un modèle vit ici : la même page s'ouvre, avec les discussions déjà vues, et elle répond toute seule
        byte[] b2 = seule && garde ? copie.lis(chemin) : null; if (b2 != null) { out.write(b2); out.flush(); return; }
        if (page) dit(out, 200, "text/html; charset=utf-8", ctx.getAssets().open("local/absente.html"));
        else dit(out, 503, "application/json; charset=utf-8", new ByteArrayInputStream(("{\"erreur\":\"" + Mot.t("Ton PC ne répond pas.") + "\"}").getBytes(StandardCharsets.UTF_8)));
        return;
      }
      h.append("Host: reina\r\nX-Reina-Appareil: ").append(p.getString("cle", "")).append("\r\nConnection: ").append(monte ? "Upgrade" : "close").append("\r\n\r\n");
      final Socket v = s; final OutputStream vo = s.getOutputStream(); vo.write(octets(h.toString())); vo.flush();
      fils.execute(() -> { try { pompe(in, vo); } catch (IOException ignore) { } try { v.shutdownOutput(); } catch (IOException ignore) { } });
      if (garde) copie.suit(chemin, s.getInputStream(), out); else pompe(s.getInputStream(), out);
    } catch (Exception ignore) { } finally {
      try { c.close(); } catch (IOException ignore) { }
      if (s != null) try { s.close(); } catch (IOException ignore) { }
    }
  }
  private void local(String f, OutputStream out) throws IOException {
    if (f.matches("partage/\\d")) { Rep r = partages.donne(f.charAt(8) - '0'); if (r == null) dit(out, 404, "text/plain", null); else dit(out, 200, r.type, r.corps); return; }
    if (!f.matches("[\\w-]+\\.\\w+")) { dit(out, 404, "text/plain", null); return; }
    try { dit(out, 200, type(f), ctx.getAssets().open("local/" + f)); } catch (FileNotFoundException e) { dit(out, 404, "text/plain", null); }
  }

  static String nom() { String m = android.os.Build.MODEL, f = android.os.Build.MANUFACTURER; return m.toLowerCase(Locale.ROOT).startsWith(f.toLowerCase(Locale.ROOT)) ? m : Character.toUpperCase(f.charAt(0)) + f.substring(1) + " " + m; }

  /** Échange le code à six chiffres contre la clé de l'appareil. Renvoie null si tout va bien, sinon la raison. */
  static String associe(Context c, String hote, String code) {
    if (!bonHote(hote)) return Mot.t("Cette adresse n’est ni sur ton Wi-Fi, ni sur Tailscale.");
    try (Socket s = joint(hote, 7000)) {
      s.setSoTimeout(15000); byte[] b = new JSONObject().put("code", code).put("nom", nom()).toString().getBytes(StandardCharsets.UTF_8); OutputStream o = s.getOutputStream();
      o.write(octets("POST /relie HTTP/1.0\r\nHost: reina\r\nContent-Type: application/json\r\nContent-Length: " + b.length + "\r\n\r\n")); o.write(b); o.flush();
      InputStream in = new BufferedInputStream(s.getInputStream()); if (tete(in) == null) return Mot.t("Ton PC a coupé la liaison. Réessaie.");
      ByteArrayOutputStream r = new ByteArrayOutputStream(); pompe(in, r); String x = r.toString("UTF-8"); int a = x.indexOf('{'), z = x.lastIndexOf('}'); if (a < 0) return Mot.t("Reina n’est pas à jour sur ton PC.");
      JSONObject k = new JSONObject(x.substring(a, z + 1)); if (!k.has("cle")) return k.optString("erreur", Mot.t("Le code n’a pas marché."));
      c.getSharedPreferences("lien", 0).edit().putString("hote", hote).putString("cle", k.getString("cle")).commit(); new Copie(c.getFilesDir()).vide(); return null;
    } catch (IOException e) { return Mot.t("Reina ne répond pas. Vérifie qu’elle est ouverte, et que tu es sur le même Wi-Fi ou que Tailscale est allumé."); } catch (JSONException e) { return Mot.t("Réponse inattendue du PC."); }
  }

  /** Télécharge un fichier du PC dans les Téléchargements du téléphone. */
  static Uri telecharge(Context c, String chemin, String nom, String[] type) throws IOException {
    SharedPreferences p = c.getSharedPreferences("lien", 0);
    try (Socket s = joint(p.getString("hote", ""), 7000)) {
      s.setSoTimeout(60000); s.getOutputStream().write(octets("GET /api/telecharge?chemin=" + URLEncoder.encode(chemin, "UTF-8").replace("+", "%20") + " HTTP/1.0\r\nHost: reina\r\nX-Reina-Appareil: " + p.getString("cle", "") + "\r\n\r\n")); s.getOutputStream().flush();
      InputStream in = new BufferedInputStream(s.getInputStream(), 65536); byte[] t = tete(in); if (t == null) throw new IOException(Mot.t("Liaison coupée, réessaie."));
      String h = new String(t, StandardCharsets.ISO_8859_1); if (!h.split("\r\n")[0].contains(" 200")) throw new IOException(Mot.t("Ce fichier n’est plus là."));
      long taille = -1; for (String l : h.split("\r\n")) if (l.toLowerCase(Locale.ROOT).startsWith("content-length:")) taille = Long.parseLong(l.substring(15).trim());
      String e = nom.contains(".") ? nom.substring(nom.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT) : "", m = android.webkit.MimeTypeMap.getSingleton().getMimeTypeFromExtension(e); type[0] = m == null ? "application/octet-stream" : m;
      ContentValues v = new ContentValues(); v.put(MediaColumns.DISPLAY_NAME, nom); v.put(MediaColumns.MIME_TYPE, type[0]); v.put(MediaColumns.RELATIVE_PATH, "Download/Reina"); v.put(MediaColumns.IS_PENDING, 1);
      ContentResolver r = c.getContentResolver(); Uri u = r.insert(android.provider.MediaStore.Downloads.EXTERNAL_CONTENT_URI, v); if (u == null) throw new IOException(Mot.t("Impossible d’enregistrer."));
      long n = 0; try (OutputStream o = r.openOutputStream(u)) { byte[] b = new byte[65536]; int k; while ((k = in.read(b)) > 0) { o.write(b, 0, k); n += k; } } catch (IOException x) { r.delete(u, null, null); throw x; }
      if (taille >= 0 && n != taille) { r.delete(u, null, null); throw new IOException(Mot.t("Téléchargement coupé, réessaie.")); }
      v.clear(); v.put(MediaColumns.IS_PENDING, 0); r.update(u, v, null, null); return u;
    }
  }
}
