package fr.reina.app;

import android.app.*;
import android.content.*;
import android.content.pm.ServiceInfo;
import android.graphics.drawable.Icon;
import android.os.*;

/** Garde l'appel (écran éteint) ou une réponse en cours, le temps qu'il faut et pas plus. */
public final class Veille extends Service {
  private static volatile boolean modele; // un téléchargement passe avant : la page ne peut pas l'arrêter en fermant sa réponse
  static void modele(boolean on) { modele = on; }
  static void avance(Context c, String nom, int pct) { NotificationManager m = c.getSystemService(NotificationManager.class); if (modele) m.notify(7, telecharge(c, nom, pct).build()); }
  private static Notification.Builder telecharge(Context c, String nom, int pct) { return new Notification.Builder(c, "veille").setSmallIcon(R.drawable.n_reina).setColor(0xFF050506).setOngoing(true).setOnlyAlertOnce(true).setContentTitle(nom == null ? Mot.t("J’installe un modèle") : nom).setContentText(pct < 0 ? Mot.t("Touche pour revenir") : pct + " %").setProgress(100, Math.max(0, pct), pct < 0).setContentIntent(Avis.ouvre(c, "fr.reina.app.RETOUR", null)); }
  private static int enRoute; private static boolean finit;
  static void regle(Context c, String quoi) {
    if ("modele".equals(quoi)) modele = true; else if (quoi == null && modele) return;
    Intent i = new Intent(c, Veille.class).putExtra("quoi", quoi);
    synchronized (Veille.class) {
      if (quoi == null && enRoute > 0) { finit = true; return; } // Android ferme l'appli si on arrête un service qui n'a pas encore eu le temps de s'afficher : il s'arrêtera lui-même
      if (quoi != null) { finit = false; enRoute++; }
    }
    try { if (quoi == null) c.stopService(i); else c.startForegroundService(i); } catch (RuntimeException e) { if (quoi != null) synchronized (Veille.class) { enRoute--; } } // refusé en arrière-plan : l'appli continue sans
  }
  private PowerManager.WakeLock verrou;
  @Override public IBinder onBind(Intent i) { return null; }
  @Override public int onStartCommand(Intent i, int f, int id) {
    boolean appel = i != null && "appel".equals(i.getStringExtra("quoi")), prise = modele && !appel; Avis.canaux(this);
    Notification.Builder n = new Notification.Builder(this, "veille").setSmallIcon(appel ? R.drawable.n_phone : R.drawable.n_reina).setColor(0xFF050506).setOngoing(true).setContentTitle(appel ? Mot.t("En appel avec Reina") : Mot.t("Reina travaille")).setContentText(appel ? Mot.t("Touche pour revenir") : Mot.t("Elle te prévient quand c’est prêt")).setContentIntent(Avis.ouvre(this, "fr.reina.app.RETOUR", null));
    if (appel) n.setUsesChronometer(true).setCategory(Notification.CATEGORY_CALL).addAction(new Notification.Action.Builder(Icon.createWithResource(this, R.drawable.n_phone_off), Mot.t("Raccrocher"), Avis.ouvre(this, "fr.reina.app.RACCROCHE", null)).build());
    if (prise) n = telecharge(this, null, -1);
    if (Build.VERSION.SDK_INT >= 31) n.setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE);
    boolean la = affiche(n.build(), appel ? ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE : ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC) || appel && affiche(n.build(), ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC), assez;
    synchronized (Veille.class) { enRoute = Math.max(0, enRoute - 1); assez = finit && enRoute == 0; if (assez) finit = false; }
    if (!la || assez) { stopSelf(); return START_NOT_STICKY; }
    if (verrou == null) { verrou = getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "reina:veille"); verrou.setReferenceCounted(false); }
    verrou.acquire(appel || prise ? 3 * 3600000L : 12 * 60000L); return START_NOT_STICKY;
  }
  private boolean affiche(Notification n, int type) { try { startForeground(7, n, type); return true; } catch (RuntimeException e) { return false; } }
  @Override public void onTimeout(int id, int type) { if (modele) Cerveau.de(this).pause(); modele = false; stopSelf(); }
  @Override public void onTaskRemoved(Intent i) { Cerveau.de(this).dors(); if (!modele) stopSelf(); }
  @Override public void onDestroy() { if (verrou != null && verrou.isHeld()) verrou.release(); super.onDestroy(); }
}
