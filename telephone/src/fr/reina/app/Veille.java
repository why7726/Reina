package fr.reina.app;

import android.app.*;
import android.content.*;
import android.content.pm.ServiceInfo;
import android.graphics.drawable.Icon;
import android.os.*;

/** Garde l'appel (écran éteint) ou une réponse en cours, le temps qu'il faut et pas plus. */
public final class Veille extends Service {
  static void regle(Context c, String quoi) {
    Intent i = new Intent(c, Veille.class).putExtra("quoi", quoi);
    try { if (quoi == null) c.stopService(i); else c.startForegroundService(i); } catch (RuntimeException ignore) { } // refusé en arrière-plan : l'appli continue sans
  }
  private PowerManager.WakeLock verrou;
  @Override public IBinder onBind(Intent i) { return null; }
  @Override public int onStartCommand(Intent i, int f, int id) {
    boolean appel = i != null && "appel".equals(i.getStringExtra("quoi")); Avis.canaux(this);
    Notification.Builder n = new Notification.Builder(this, "veille").setSmallIcon(appel ? R.drawable.n_phone : R.drawable.n_reina).setColor(0xFF050506).setOngoing(true).setContentTitle(appel ? Mot.t("En appel avec Reina") : Mot.t("Reina travaille")).setContentText(appel ? Mot.t("Touche pour revenir") : Mot.t("Elle te prévient quand c’est prêt")).setContentIntent(Avis.ouvre(this, "fr.reina.app.RETOUR", null));
    if (appel) n.setUsesChronometer(true).setCategory(Notification.CATEGORY_CALL).addAction(new Notification.Action.Builder(Icon.createWithResource(this, R.drawable.n_phone_off), Mot.t("Raccrocher"), Avis.ouvre(this, "fr.reina.app.RACCROCHE", null)).build());
    if (Build.VERSION.SDK_INT >= 31) n.setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE);
    try { startForeground(7, n.build(), appel ? ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE : ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC); } catch (RuntimeException e) { stopSelf(); return START_NOT_STICKY; }
    if (verrou == null) { verrou = getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "reina:veille"); verrou.setReferenceCounted(false); }
    verrou.acquire(appel ? 3 * 3600000L : 12 * 60000L); return START_NOT_STICKY;
  }
  @Override public void onTimeout(int id, int type) { stopSelf(); }
  @Override public void onTaskRemoved(Intent i) { stopSelf(); }
  @Override public void onDestroy() { if (verrou != null && verrou.isHeld()) verrou.release(); super.onDestroy(); }
}
