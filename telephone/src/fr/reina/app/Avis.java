package fr.reina.app;

import android.app.*;
import android.content.*;
import android.net.Uri;
import android.os.Build;
import java.util.Calendar;
import org.json.*;

/** Notifications et rappels. Les rappels sont confiés à Android : ils sonnent même si le PC est éteint. */
final class Avis {
  static void canaux(Context c) {
    NotificationManager n = c.getSystemService(NotificationManager.class);
    NotificationChannel a = new NotificationChannel("mots", Mot.t("Ses messages"), NotificationManager.IMPORTANCE_HIGH), b = new NotificationChannel("rappels", Mot.t("Rappels"), NotificationManager.IMPORTANCE_HIGH), d = new NotificationChannel("veille", Mot.t("En cours"), NotificationManager.IMPORTANCE_LOW);
    a.enableVibration(true); a.setVibrationPattern(new long[]{0, 40, 90, 60}); b.enableVibration(true); b.setVibrationPattern(new long[]{0, 200, 120, 200, 120, 320}); d.setShowBadge(false);
    NotificationChannel m = new NotificationChannel("missions", Mot.t("Reina Agent : messages et accords"), NotificationManager.IMPORTANCE_HIGH), s = new NotificationChannel("missions-nuit", Mot.t("Reina Agent : la nuit, sans bruit"), NotificationManager.IMPORTANCE_LOW), g = new NotificationChannel("agent", Mot.t("Reina Agent : en veille"), NotificationManager.IMPORTANCE_MIN); m.enableVibration(true); m.setVibrationPattern(new long[]{0, 40, 90, 60}); g.setShowBadge(false); n.createNotificationChannel(m); n.createNotificationChannel(s); n.createNotificationChannel(g);
    n.createNotificationChannel(a); n.createNotificationChannel(b); n.createNotificationChannel(d);
  }
  static PendingIntent ouvre(Context c, String action, String disc) {
    Intent i = new Intent(c, Principale.class).setAction(action).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP); if (disc != null) i.putExtra("disc", disc);
    return PendingIntent.getActivity(c, (action + disc).hashCode(), i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
  }
  static void montre(Context c, String canal, int id, String titre, String texte, String disc) {
    canaux(c); c.getSystemService(NotificationManager.class).notify(id, new Notification.Builder(c, canal).setSmallIcon(R.drawable.n_reina).setColor(0xFF050506).setContentTitle(titre).setContentText(texte).setStyle(new Notification.BigTextStyle().bigText(texte)).setAutoCancel(true).setCategory(canal.equals("rappels") ? Notification.CATEGORY_REMINDER : Notification.CATEGORY_MESSAGE).setContentIntent(ouvre(c, "fr.reina.app.OUVRE", disc)).build());
  }

  /** L'application est ouverte : ses messages sont lus. */
  static void lus(Context c) { NotificationManager n = c.getSystemService(NotificationManager.class); for (android.service.notification.StatusBarNotification s : n.getActiveNotifications()) { String k = s.getNotification().getChannelId(); if ("mots".equals(k) || k != null && k.startsWith("missions")) n.cancel(s.getTag(), s.getId()); } }

  private static PendingIntent alarme(Context c, String id, boolean cree) { return PendingIntent.getBroadcast(c, 0, new Intent(c, Alarme.class).setData(Uri.parse("reina-rappel:" + id)), PendingIntent.FLAG_IMMUTABLE | (cree ? PendingIntent.FLAG_UPDATE_CURRENT : PendingIntent.FLAG_NO_CREATE)); }
  static synchronized void pose(Context c, String json) {
    SharedPreferences p = c.getSharedPreferences("rappels", 0); AlarmManager m = c.getSystemService(AlarmManager.class);
    try { JSONArray v = new JSONArray(p.getString("l", "[]")); for (int i = 0; i < v.length(); i++) { PendingIntent q = alarme(c, v.getJSONObject(i).getString("id"), false); if (q != null) { m.cancel(q); q.cancel(); } } } catch (JSONException ignore) { }
    try {
      JSONArray l = new JSONArray(json); p.edit().putString("l", l.toString()).apply();
      for (int i = 0; i < l.length() && i < 200; i++) {
        JSONObject r = l.getJSONObject(i); if (r.getLong("quand") <= System.currentTimeMillis() - 1000) continue; PendingIntent q = alarme(c, r.getString("id"), true);
        if (Build.VERSION.SDK_INT < 31 || m.canScheduleExactAlarms()) m.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, r.getLong("quand"), q); else m.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, r.getLong("quand"), q);
      }
    } catch (JSONException ignore) { }
  }
  static synchronized void sonne(Context c, String id) {
    try {
      JSONArray l = new JSONArray(c.getSharedPreferences("rappels", 0).getString("l", "[]")), n = new JSONArray();
      for (int i = 0; i < l.length(); i++) {
        JSONObject r = l.getJSONObject(i);
        if (r.getString("id").equals(id)) {
          montre(c, "rappels", id.hashCode(), Mot.t("Reina te rappelle"), r.getString("texte"), null); String f = r.optString("repete"); if (f.isEmpty()) continue;
          Calendar k = Calendar.getInstance(); k.setTimeInMillis(r.getLong("quand")); do k.add(Calendar.DATE, f.equals("semaine") ? 7 : 1); while (k.getTimeInMillis() <= System.currentTimeMillis()); r.put("quand", k.getTimeInMillis());
        }
        n.put(r);
      }
      pose(c, n.toString());
    } catch (JSONException ignore) { }
  }
  /** Après un redémarrage : les alarmes sont reposées, et celles ratées pendant ce temps sonnent maintenant. */
  static void redemarre(Context c) {
    String l = c.getSharedPreferences("rappels", 0).getString("l", "[]"); pose(c, l);
    try { JSONArray a = new JSONArray(l); for (int i = 0; i < a.length(); i++) if (a.getJSONObject(i).getLong("quand") < System.currentTimeMillis()) sonne(c, a.getJSONObject(i).getString("id")); } catch (JSONException ignore) { }
  }
}
