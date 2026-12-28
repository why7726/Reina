package fr.reina.app;

import android.app.job.*;
import android.content.*;
import java.io.*;
import java.net.Socket;
import java.nio.charset.StandardCharsets;

/** De temps en temps, relit les rappels du PC : ceux créés là-bas sonnent aussi ici, même si l'application est fermée. */
public final class Suivi extends JobService {
  static void programme(Context c) {
    JobScheduler j = c.getSystemService(JobScheduler.class); if (j.getPendingJob(1) != null) return;
    j.schedule(new JobInfo.Builder(1, new ComponentName(c, Suivi.class)).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPeriodic(30 * 60000L).setPersisted(true).build());
  }
  @Override public boolean onStartJob(JobParameters p) { new Thread(() -> { try { String l = lit(this); if (l != null) Avis.pose(this, l); if (Fil.demande(this, "GET", "/api/agent/suite?n=-1", null, 15000, null).optBoolean("on")) Fil.regle(this, true); } catch (Exception ignore) { } jobFinished(p, false); }).start(); return true; }
  @Override public boolean onStopJob(JobParameters p) { return false; }

  private static String lit(Context c) throws IOException {
    SharedPreferences p = c.getSharedPreferences("lien", 0); if (p.getString("cle", null) == null) return null;
    try (Socket s = Pont.joint(p.getString("hote", ""), 7000)) {
      s.setSoTimeout(15000); s.getOutputStream().write(("GET /api/rappels HTTP/1.0\r\nHost: reina\r\nX-Reina-Appareil: " + p.getString("cle", "") + "\r\n\r\n").getBytes(StandardCharsets.ISO_8859_1)); s.getOutputStream().flush();
      ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[8192]; int n; while ((n = s.getInputStream().read(b)) > 0 && o.size() < 500000) o.write(b, 0, n);
      String r = o.toString("UTF-8"); int k = r.indexOf("\r\n\r\n"); if (k < 0 || !r.split("\r\n")[0].contains(" 200")) return null;
      int a = r.indexOf('[', k), z = r.lastIndexOf(']'); return a < 0 || z < a ? null : r.substring(a, z + 1);
    }
  }
}
