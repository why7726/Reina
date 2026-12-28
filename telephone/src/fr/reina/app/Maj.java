package fr.reina.app;

import android.app.PendingIntent;
import android.content.*;
import android.content.pm.*;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import java.io.*;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Locale;
import org.json.JSONObject;

/** Les mises à jour, prises sur le PC par Tailscale. Android vérifie que la signature est la même que celle déjà installée. */
final class Maj {
  interface Dit { void dit(String etat, String x); }
  private static volatile Dit dit; private static volatile boolean occupe; private static volatile String attend;

  private static PackageInfo info(Context c) { try { return c.getPackageManager().getPackageInfo(c.getPackageName(), 0); } catch (PackageManager.NameNotFoundException e) { throw new IllegalStateException(e); } }
  static String version(Context c) { return info(c).versionName; }
  static int code(Context c) { return (int) info(c).getLongVersionCode(); }

  static void lance(Context c, String somme, Dit d) {
    dit = d; if (occupe) return;
    if (!c.getPackageManager().canRequestPackageInstalls()) { attend = somme; d.dit("permission", "null"); c.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + c.getPackageName())).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); return; }
    occupe = true; PackageInstaller i = c.getPackageManager().getPackageInstaller(); int n = -1;
    try {
      PackageInstaller.SessionParams p = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL); p.setAppPackageName(c.getPackageName()); if (Build.VERSION.SDK_INT >= 31) p.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
      n = i.createSession(p);
      try (PackageInstaller.Session s = i.openSession(n)) {
        prend(c, s, somme, d); d.dit("installe", "null");
        s.commit(PendingIntent.getBroadcast(c, 7, new Intent(c, Suite.class), PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0)).getIntentSender());
      }
    } catch (Exception e) { if (n >= 0) try { i.abandonSession(n); } catch (RuntimeException ignore) { } occupe = false; d.dit("rate", JSONObject.quote(e instanceof IOException && e.getMessage() != null ? e.getMessage() : Mot.t("L’installation a échoué."))); }
  }
  /** Il revient des réglages d'Android : si l'autorisation est donnée, on reprend tout seul. */
  static void revient(Context c) { String s = attend; Dit d = dit; if (s == null || d == null) return; attend = null; if (c.getPackageManager().canRequestPackageInstalls()) new Thread(() -> lance(c, s, d)).start(); }

  private static void prend(Context c, PackageInstaller.Session s, String somme, Dit d) throws Exception {
    SharedPreferences p = c.getSharedPreferences("lien", 0);
    try (Socket k = Pont.joint(p.getString("hote", ""), 7000)) {
      k.setSoTimeout(30000); k.getOutputStream().write(("GET /Reina.apk HTTP/1.0\r\nHost: reina\r\nX-Reina-Appareil: " + p.getString("cle", "") + "\r\n\r\n").getBytes(StandardCharsets.ISO_8859_1)); k.getOutputStream().flush();
      InputStream in = new BufferedInputStream(k.getInputStream(), 65536); byte[] t = Pont.tete(in); if (t == null) throw new IOException(Mot.t("Liaison coupée, réessaie."));
      String h = new String(t, StandardCharsets.ISO_8859_1); if (!h.split("\r\n")[0].contains(" 200")) throw new IOException(Mot.t("Ton PC n’a pas la mise à jour."));
      long taille = -1, fait = 0; for (String l : h.split("\r\n")) if (l.toLowerCase(Locale.ROOT).startsWith("content-length:")) taille = Long.parseLong(l.substring(15).trim()); if (taille <= 0) throw new IOException(Mot.t("Liaison coupée, réessaie."));
      MessageDigest m = MessageDigest.getInstance("SHA-256"); int vu = -1;
      try (OutputStream o = s.openWrite("reina", 0, taille)) { byte[] b = new byte[65536]; int n; while ((n = in.read(b)) > 0) { o.write(b, 0, n); m.update(b, 0, n); fait += n; int q = (int) (fait * 20 / taille); if (q != vu) { vu = q; d.dit("p", String.valueOf(q / 20.0)); } } s.fsync(o); }
      StringBuilder x = new StringBuilder(); for (byte q : m.digest()) x.append(String.format("%02x", q)); if (fait != taille || !x.toString().equals(somme)) throw new IOException(Mot.t("Téléchargement abîmé, réessaie."));
    }
  }

  /** Android répond : il lui faut une confirmation, c'est refusé, ou raté. */
  public static final class Suite extends BroadcastReceiver {
    @SuppressWarnings("deprecation") @Override public void onReceive(Context c, Intent i) {
      int e = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE); Dit d = dit;
      if (e == PackageInstaller.STATUS_PENDING_USER_ACTION) { Intent q = i.getParcelableExtra(Intent.EXTRA_INTENT); if (q != null) c.startActivity(q.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); return; }
      occupe = false; if (d == null || e == PackageInstaller.STATUS_SUCCESS) return;
      if (e == PackageInstaller.STATUS_FAILURE_ABORTED) d.dit("annule", "null"); else d.dit("rate", JSONObject.quote(e == PackageInstaller.STATUS_FAILURE_BLOCKED ? Mot.t("Ton téléphone bloque l’installation. Regarde « Blocage auto » dans ses réglages de sécurité.") : e == PackageInstaller.STATUS_FAILURE_STORAGE ? Mot.t("Il n’y a plus assez de place sur ton téléphone.") : Mot.t("Android a refusé l’installation.")));
    }
  }
}
