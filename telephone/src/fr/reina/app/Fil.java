package fr.reina.app;

import android.app.*;
import android.content.*;
import android.content.pm.ServiceInfo;
import android.graphics.drawable.Icon;
import android.os.*;
import java.io.*;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import org.json.*;

/** Reina Agent : tant que le mode est activé sur le PC, ce fil attend ses messages, même application fermée. Une seule connexion qui dort, pas de va-et-vient. */
public final class Fil extends Service {
  static volatile boolean ouverte; // la page est à l'écran : c'est elle qui affiche
  private static volatile Fil la; private static volatile boolean enRoute; // demandé, pas encore affiché : l'arrêter là ferait tomber l'appli
  private volatile boolean fini; private Thread fil; private volatile Socket prise; private PowerManager.WakeLock verrou;

  static void regle(Context c, boolean on) {
    c.getSharedPreferences("lien", 0).edit().putBoolean("agent", on).apply(); Intent i = new Intent(c, Fil.class);
    try { if (!on) { if (la != null || !enRoute) c.stopService(i); } else if (la == null && !enRoute) { enRoute = true; c.startForegroundService(i); } } catch (RuntimeException e) { enRoute = false; } // refusé en arrière-plan : il repartira à la prochaine ouverture
  }
  static void reprend(Context c) { SharedPreferences p = c.getSharedPreferences("lien", 0); if (p.getBoolean("agent", false) && p.getString("cle", null) != null) regle(c, true); }

  @Override public IBinder onBind(Intent i) { return null; }
  @Override public int onStartCommand(Intent i, int f, int id) {
    Avis.canaux(this); la = this;
    Notification n = new Notification.Builder(this, "agent").setSmallIcon(R.drawable.n_reina).setColor(0xFF050506).setOngoing(true).setContentTitle(Mot.t("Reina Agent est activé")).setContentText(Mot.t("Je te préviens dès que j’ai du nouveau.")).setContentIntent(Avis.ouvre(this, "fr.reina.app.MISSIONS", null)).build();
    try { if (Build.VERSION.SDK_INT >= 34) startForeground(8, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE); else startForeground(8, n); } catch (RuntimeException e) { enRoute = false; stopSelf(); return START_NOT_STICKY; }
    enRoute = false; if (!getSharedPreferences("lien", 0).getBoolean("agent", false)) { stopSelf(); return START_NOT_STICKY; }
    if (fil == null) { verrou = getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "reina:fil"); verrou.setReferenceCounted(false); fil = new Thread(this::ecoute, "agent"); fil.start(); }
    return START_STICKY;
  }
  @Override public void onDestroy() { fini = true; la = null; Socket s = prise; if (s != null) new Thread(() -> { try { s.close(); } catch (IOException ignore) { } }).start(); if (fil != null) fil.interrupt(); if (verrou != null && verrou.isHeld()) verrou.release(); super.onDestroy(); }

  private void ecoute() {
    SharedPreferences p = getSharedPreferences("lien", 0); long attente = 5000;
    while (!fini) try {
      String cle = p.getString("cle", null); if (cle == null) { stopSelf(); return; }
      JSONObject j = demande(this, "GET", "/api/agent/suite?n=" + p.getInt("avisN", -1), null, 260000, s -> prise = s); verrou.acquire(20000); attente = 5000;
      if (!j.optBoolean("on")) { p.edit().putBoolean("agent", false).apply(); stopSelf(); return; }
      JSONArray l = j.getJSONArray("l"); for (int i = 0; i < l.length(); i++) montre(l.getJSONObject(i)); p.edit().putInt("avisN", j.getInt("n")).apply();
    } catch (Exception e) { if (fini) return; try { Thread.sleep(attente); } catch (InterruptedException x) { return; } attente = Math.min(attente * 2, 300000); } // PC éteint ou plus de réseau : elle réessaie de moins en moins souvent
  }
  private void montre(JSONObject a) throws JSONException {
    String g = a.getString("genre"), id = a.optString("id"), texte = a.optString("texte"), disc = a.isNull("disc") ? null : a.optString("disc", null); NotificationManager m = getSystemService(NotificationManager.class);
    if (g.equals("repondu")) { m.cancel(id, 9); return; } if (ouverte) return;
    if (!g.equals("accord")) { Avis.montre(this, a.optBoolean("muet") ? "missions-nuit" : "missions", (a.getString("nom") + disc).hashCode(), a.getString("nom"), texte, disc); return; }
    Notification.Builder b = new Notification.Builder(this, "missions").setSmallIcon(R.drawable.n_reina).setColor(0xFF050506).setContentTitle(Mot.t("Reina a besoin de ton accord")).setSubText(a.getString("nom")).setContentText(texte).setStyle(new Notification.BigTextStyle().bigText(texte)).setCategory(Notification.CATEGORY_REMINDER).setContentIntent(Avis.ouvre(this, "fr.reina.app.MISSIONS", null)).setAutoCancel(false);
    b.addAction(choix(id, "oui", Mot.t("Oui"))); if (a.optBoolean("toujours")) b.addAction(choix(id, "toujours", Mot.t("Toujours"))); b.addAction(choix(id, "non", Mot.t("Non"))); m.notify(id, 9, b.build());
  }
  private Notification.Action choix(String id, String x, String nom) {
    Intent i = new Intent(this, Choix.class).setAction(x).putExtra("id", id); Notification.Action.Builder b = new Notification.Action.Builder((Icon) null, nom, PendingIntent.getBroadcast(this, (id + x).hashCode(), i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
    if (Build.VERSION.SDK_INT >= 31 && !x.equals("non")) b.setAuthenticationRequired(true); return b.build(); // téléphone verrouillé : personne d'autre ne peut dire oui
  }

  /** Oui, Toujours ou Non, directement depuis la notification. */
  public static final class Choix extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
      final String id = i.getStringExtra("id"), x = i.getAction(); final PendingResult r = goAsync();
      new Thread(() -> { NotificationManager m = c.getSystemService(NotificationManager.class);
        try { demande(c, "POST", "/api/agent/accord", new JSONObject().put("id", id).put("choix", x).toString(), 9000, null); m.cancel(id, 9); }
        catch (Exception e) { m.cancel(id, 9); Avis.montre(c, "missions", 10, Mot.t("Ta réponse n’est pas passée"), e instanceof Refus ? e.getMessage() : Mot.t("Ton PC ne répond pas. Ouvre Reina pour réessayer."), null); }
        r.finish(); }).start(); }
  }
  static final class Refus extends IOException { Refus(String t) { super(t); } }
  interface Prise { void tient(Socket s); }
  static JSONObject demande(Context c, String verbe, String chemin, String corps, int delai, Prise k) throws IOException, JSONException {
    SharedPreferences p = c.getSharedPreferences("lien", 0);
    try (Socket s = Pont.joint(p.getString("hote", ""), 7000)) {
      if (k != null) k.tient(s); s.setKeepAlive(true); s.setSoTimeout(delai); byte[] b = corps == null ? new byte[0] : corps.getBytes(StandardCharsets.UTF_8); OutputStream o = s.getOutputStream();
      o.write((verbe + " " + chemin + " HTTP/1.0\r\nHost: reina\r\nX-Reina-Appareil: " + p.getString("cle", "") + (corps == null ? "" : "\r\nContent-Type: application/json\r\nContent-Length: " + b.length) + "\r\n\r\n").getBytes(StandardCharsets.ISO_8859_1)); o.write(b); o.flush();
      ByteArrayOutputStream r = new ByteArrayOutputStream(); byte[] t = new byte[8192]; int n; while ((n = s.getInputStream().read(t)) > 0 && r.size() < 500000) r.write(t, 0, n);
      String x = r.toString("UTF-8"); int q = x.indexOf("\r\n\r\n"); if (q < 0) throw new IOException("coupé"); boolean ok = x.split("\r\n")[0].contains(" 200"); int a = x.indexOf('{', q), z = x.lastIndexOf('}');
      JSONObject j = a < 0 || z < a ? new JSONObject() : new JSONObject(x.substring(a, z + 1)); if (!ok) throw new Refus(j.optString("erreur", Mot.t("Ton PC a refusé."))); return j;
    }
  }
}
