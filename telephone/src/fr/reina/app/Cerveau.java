package fr.reina.app;

import android.app.ActivityManager;
import android.content.*;
import android.net.*;
import android.os.*;
import java.io.*;
import java.lang.Process;
import java.net.*;
import java.net.Proxy;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.util.*;
import java.util.concurrent.*;
import org.json.*;

/**
 * Reina sans le PC : un modèle GGUF qui tourne dans le téléphone, avec llama.cpp.
 * Trois puces possibles : la NPU Hexagon et la carte graphique Adreno (Snapdragon récents, Android 14), sinon le processeur. En automatique, elle les essaie une fois et garde la plus rapide.
 */
final class Cerveau {
  interface Dit { void dit(String etat); }
  private static Cerveau seul;
  static synchronized Cerveau de(Context c) { if (seul == null) seul = new Cerveau(c.getApplicationContext()); return seul; }

  volatile Dit ecoute; private final Context ctx; private final File D; private final SharedPreferences p; private final ExecutorService fil = Executors.newSingleThreadExecutor(), prises = Executors.newSingleThreadExecutor(); private final Handler main = new Handler(Looper.getMainLooper());
  private volatile Process proc; volatile int port; volatile String cle = ""; private volatile String etat = "eteint", souci = "", la = "", puce = "", dit = ""; private volatile double vite; private volatile int tour;
  // le téléchargement en cours
  private volatile String tId = "", tNom = "", tEtat = "", tSouci = ""; private volatile long tFait, tTotal, tVite; private volatile boolean stop;

  private Cerveau(Context c) { ctx = c; D = new File(c.getFilesDir(), "modeles"); D.mkdirs(); p = c.getSharedPreferences("cerveau", 0); }

  // ------------------------------------------------------------ le téléphone
  private static String soc() { return Build.VERSION.SDK_INT >= 31 ? (Build.SOC_MANUFACTURER + " " + Build.SOC_MODEL).replace("QTI ", "Qualcomm ").trim() : Build.HARDWARE; }
  private static String cpuinfo; private static String cpu() { if (cpuinfo == null) { StringBuilder s = new StringBuilder(); try (BufferedReader r = new BufferedReader(new FileReader("/proc/cpuinfo"))) { String l; while ((l = r.readLine()) != null) if (l.startsWith("Features")) { s.append(l); break; } } catch (IOException ignore) { } cpuinfo = s.toString(); } return cpuinfo; }
  private static boolean arm64() { return Arrays.asList(Build.SUPPORTED_ABIS).contains("arm64-v8a"); }
  /** Le moteur Snapdragon demande Android 14 et un cœur ARMv8.7. */
  private boolean snapdragon() { return Build.VERSION.SDK_INT >= 34 && soc().toLowerCase(Locale.ROOT).contains("qualcomm") && cpu().contains("i8mm") && cpu().contains("bf16") && new File(natif(), "libreina_puces.so").exists(); }
  private String natif() { return ctx.getApplicationInfo().nativeLibraryDir; }
  private int ram() {
    ActivityManager.MemoryInfo m = new ActivityManager.MemoryInfo(); ctx.getSystemService(ActivityManager.class).getMemoryInfo(m); long o = m.totalMem; if (Build.VERSION.SDK_INT >= 34 && m.advertisedMem > o) o = m.advertisedMem;
    double g = o / 1073741824.0; for (int n : new int[]{2, 3, 4, 6, 8, 10, 12, 16, 18, 24, 32}) if (n >= g - .2) return n; return (int) Math.round(g);
  }
  private List<String> puces() { List<String> l = new ArrayList<>(); if (snapdragon()) { l.add("npu"); l.add("gpu"); } l.add("cpu"); return l; }

  synchronized String etat() {
    try {
      JSONObject j = new JSONObject(); j.put("ok", arm64() && new File(natif(), "libreina_cpu.so").exists()).put("ram", ram()).put("soc", soc()).put("puces", new JSONArray(puces())).put("choix", p.getString("puce", "auto")).put("libre", D.getUsableSpace());
      ConnectivityManager cm = ctx.getSystemService(ConnectivityManager.class); j.put("reseau", cm.getActiveNetwork() != null).put("compte", cm.isActiveNetworkMetered());
      j.put("etat", etat).put("souci", souci).put("la", la).put("puce", puce).put("vite", vite).put("dit", dit).put("garde", p.getString("modele", ""));
      JSONArray a = new JSONArray(); File[] l = D.listFiles(); if (l != null) for (File f : l) if (f.getName().endsWith(".gguf")) { String id = f.getName().replace(".gguf", ""); JSONObject m = new JSONObject().put("id", id).put("nom", p.getString("nom:" + id, id)).put("taille", f.length()); String b = p.getString(mesure(id), ""); if (!b.isEmpty()) m.put("banc", new JSONObject(b)); a.put(m); }
      j.put("modeles", a); if (!tEtat.isEmpty()) j.put("prise", new JSONObject().put("id", tId).put("nom", tNom).put("etat", tEtat).put("fait", tFait).put("total", tTotal).put("vite", tVite).put("souci", tSouci)); return j.toString();
    } catch (JSONException e) { return "{}"; }
  }
  private void dis() { Dit d = ecoute; if (d != null) d.dit(etat()); }
  boolean pret() { String[] l = D.list((d, n) -> n.endsWith(".gguf")); return arm64() && l != null && l.length > 0; }

  // ------------------------------------------------------------ l'installation : reprise possible, et vérifiée par empreinte
  private static boolean bon(String u) { try { URL x = new URL(u); return "https".equals(x.getProtocol()) && ("huggingface.co".equals(x.getHost()) || x.getHost().endsWith(".huggingface.co") || x.getHost().endsWith(".hf.co")); } catch (MalformedURLException e) { return false; } }
  void prends(String fiche) {
    final String id, nom, u, s; final long n;
    try { JSONObject j = new JSONObject(fiche); id = j.getString("id"); nom = j.getString("nom"); u = j.getString("u"); s = j.getString("s"); n = j.getLong("n"); } catch (JSONException e) { return; }
    if (!id.matches("[\\w.-]{1,120}") || id.contains("..") || !bon(u) || !s.matches("[0-9a-f]{64}") || n < 1000 || "cours".equals(tEtat)) return;
    p.edit().putString("prise", fiche).putString("nom:" + id, nom).apply(); tId = id; tNom = nom; tTotal = n; tFait = 0; tVite = 0; tSouci = ""; tEtat = "cours"; stop = false; dis(); Veille.regle(ctx, "modele");
    prises.execute(() -> {
      File part = new File(D, id + ".part"), fin = new File(D, id + ".gguf");
      try {
        if (D.getUsableSpace() < n - part.length() + 600_000_000L) throw new IOException(Mot.t("Il n’y a plus assez de place sur ton téléphone."));
        int rate = 0; while (part.length() < n) { if (stop) throw new InterruptedException(); long avant = part.length(); try { tire(u, part, n); rate = 0; } catch (IOException e) { if (part.length() > avant) rate = 0; if (++rate > 6) throw new IOException(Mot.t("Téléchargement coupé, réessaie.")); Thread.sleep(1500L * rate); } }
        tEtat = "verifie"; dis(); MessageDigest h = MessageDigest.getInstance("SHA-256"); try (InputStream i = new FileInputStream(part)) { byte[] b = new byte[1 << 18]; int k; while ((k = i.read(b)) > 0) h.update(b, 0, k); }
        StringBuilder x = new StringBuilder(); for (byte q : h.digest()) x.append(String.format("%02x", q)); if (part.length() != n || !x.toString().equals(s)) { part.delete(); throw new IOException(Mot.t("Téléchargement abîmé, réessaie.")); }
        if (!part.renameTo(fin)) throw new IOException(Mot.t("Impossible d’enregistrer.")); p.edit().remove("prise").putString("modele", id).apply(); tEtat = "fini"; Avis.montre(ctx, "veille", 8, nom, Mot.t("C’est prêt. On peut parler, même sans réseau."), null);
      } catch (InterruptedException e) { tEtat = "pause"; } catch (Exception e) { tEtat = "rate"; tSouci = e.getMessage(); }
      Veille.modele(false); Veille.regle(ctx, null); dis(); if ("fini".equals(tEtat)) main.postDelayed(() -> { tEtat = ""; dis(); }, 1200);
    });
  }
  private void tire(String u, File part, long n) throws IOException, InterruptedException {
    HttpURLConnection c = null;
    try {
      for (int saut = 0; ; saut++) { if (!bon(u)) throw new IOException("adresse"); c = (HttpURLConnection) new URL(u).openConnection(); c.setInstanceFollowRedirects(false); c.setConnectTimeout(15000); c.setReadTimeout(30000); c.setRequestProperty("User-Agent", "Reina"); c.setRequestProperty("Accept-Encoding", "identity"); if (part.length() > 0) c.setRequestProperty("Range", "bytes=" + part.length() + "-"); int k = c.getResponseCode(); if (k >= 300 && k < 400 && saut < 6) { u = new URL(new URL(u), c.getHeaderField("Location")).toString(); c.disconnect(); continue; } if (k == 200 && part.length() > 0) part.delete(); else if (k != 200 && k != 206) throw new IOException("réponse " + k); break; }
      try (InputStream i = c.getInputStream(); FileOutputStream o = new FileOutputStream(part, true)) {
        byte[] b = new byte[1 << 17]; int k; long f = part.length(), t0 = SystemClock.elapsedRealtime(), f0 = f; tFait = f;
        while ((k = i.read(b)) > 0) { if (f + k > n) throw new IOException("trop long"); o.write(b, 0, k); f += k; tFait = f; if (stop) throw new InterruptedException(); long t = SystemClock.elapsedRealtime(); if (t - t0 > 900) { long v = (f - f0) * 1000 / (t - t0); tVite = tVite == 0 ? v : (tVite * 2 + v) / 3; t0 = t; f0 = f; dis(); Veille.avance(ctx, tNom, (int) (f * 100 / n)); } }
      }
    } finally { if (c != null) c.disconnect(); }
  }
  void pause() { stop = true; } void reprends() { String f = p.getString("prise", ""); if (!f.isEmpty()) prends(f); }
  void annule() { stop = true; String f = p.getString("prise", ""); p.edit().remove("prise").apply(); prises.execute(() -> { try { if (!f.isEmpty()) new File(D, new JSONObject(f).getString("id") + ".part").delete(); } catch (JSONException ignore) { } tEtat = ""; dis(); }); }
  void retrouve() { String f = p.getString("prise", ""); if (tEtat.isEmpty() && !f.isEmpty()) try { JSONObject j = new JSONObject(f); tId = j.getString("id"); tNom = j.getString("nom"); tTotal = j.getLong("n"); tFait = new File(D, tId + ".part").length(); tEtat = "pause"; } catch (JSONException ignore) { } }
  void jette(String id) { if (!id.matches("[\\w.-]{1,120}") || id.contains("..")) return; if (id.equals(la)) dors(); fil.execute(() -> { new File(D, id + ".gguf").delete(); SharedPreferences.Editor e = p.edit().remove("nom:" + id); if (id.equals(p.getString("modele", ""))) e.remove("modele"); e.apply(); dis(); }); }

  // ------------------------------------------------------------ le moteur
  private String mesure(String id) { return "banc:" + Moteur.VERSION + ":" + id; }
  void choisit(String q) { if (!Arrays.asList("auto", "npu", "gpu", "cpu").contains(q)) return; p.edit().putString("puce", q).apply(); if (!"eteint".equals(etat) && !la.isEmpty()) reveille(la); else dis(); }
  void reveille(String id) {
    final String m = id == null || id.isEmpty() ? premier() : id; if (m.isEmpty() || !new File(D, m + ".gguf").exists()) return; final String choix = p.getString("puce", "auto"); if ("pret".equals(etat) && m.equals(la) && ("auto".equals(choix) || choix.equals(puce)) && vit()) { dis(); return; }
    final int n = ++tour; tue(); etat = "charge"; souci = ""; la = m; puce = ""; dit = "reveil"; vite = 0; p.edit().putString("modele", m).apply(); dis();
    fil.execute(() -> {
      if (n != tour) return; List<String> l = new ArrayList<>(); String garde = p.getString(mesure(m), "");
      try {
        if (!"auto".equals(choix) && puces().contains(choix)) l.add(choix); else if (!garde.isEmpty()) l.add(new JSONObject(garde).getString("mieux")); else if (puces().size() > 1) { String x = banc(m, n); if (n != tour) return; if (x != null) l.add(x); }
      } catch (JSONException ignore) { }
      for (String q : new String[]{"gpu", "cpu"}) if (puces().contains(q) && !l.contains(q)) l.add(q); // une puce qui refuse laisse la place à la suivante
      for (String q : l) { if (n != tour) return; dit = "reveil"; puce = q; dis(); if (lance(m, q, n)) { if (n != tour) { tue(); return; } etat = "pret"; dit = ""; surveille(proc, n); dis(); return; } }
      if (n == tour) { etat = "eteint"; puce = ""; souci = Mot.t("Ce modèle n’a pas démarré. Il est peut-être trop gros pour ton téléphone : essaie un plus petit."); dis(); }
    });
  }
  private String premier() { String g = p.getString("modele", ""); if (new File(D, g + ".gguf").exists()) return g; String[] l = D.list((d, x) -> x.endsWith(".gguf")); return l == null || l.length == 0 ? "" : l[0].replace(".gguf", ""); }
  private boolean vit() { Process q = proc; return q != null && q.isAlive(); }
  private void surveille(Process q, int n) { Thread t = new Thread(() -> { try { q.waitFor(); } catch (InterruptedException e) { return; } if (n == tour && "pret".equals(etat)) { etat = "eteint"; port = 0; dis(); } }, "moteur"); t.setDaemon(true); t.start(); }
  void dors() { tour++; tue(); etat = "eteint"; puce = ""; dit = ""; souci = ""; dis(); }
  private void tue() { Process q; synchronized (this) { port = 0; q = proc; proc = null; } if (q == null) return; q.destroyForcibly(); if (Looper.myLooper() != Looper.getMainLooper()) try { q.waitFor(2, TimeUnit.SECONDS); } catch (InterruptedException ignore) { } }

  /** Chaque puce répond à la même petite question ; on garde celle qui ferait attendre le moins, à condition que sa réponse ait un sens. */
  private String banc(String m, int n) throws JSONException {
    JSONObject r = new JSONObject(); String mieux = null; double court = 1e9;
    for (String q : puces()) {
      if (n != tour) return null; dit = "essai"; puce = q; dis(); JSONObject x = new JSONObject(); r.put(q, x); if (!lance(m, q, n)) { if (n != tour) return null; x.put("ok", false); continue; }
      try {
        JSONObject c = demande(new JSONObject().put("messages", new JSONArray().put(new JSONObject().put("role", "system").put("content", QUESTION)).put(new JSONObject().put("role", "user").put("content", "Raconte-moi ta journée en trois phrases."))).put("max_tokens", 48).put("temperature", 0).put("cache_prompt", false).put("chat_template_kwargs", new JSONObject().put("enable_thinking", false)));
        JSONObject t = c.getJSONObject("timings"); double lit = t.getDouble("prompt_per_second"), ecrit = t.getDouble("predicted_per_second"), s = 500 / lit + 60 / ecrit; boolean ok = sense(c.getJSONArray("choices").getJSONObject(0).getJSONObject("message").optString("content")); x.put("ok", ok).put("lit", Math.round(lit)).put("ecrit", Math.round(ecrit * 10) / 10.0); if (ok && s < court) { court = s; mieux = q; }
      } catch (IOException | JSONException e) { x.put("ok", false); }
      tue();
    }
    if (n != tour) return null; if (mieux != null) p.edit().putString(mesure(m), r.put("mieux", mieux).toString()).apply(); return mieux;
  }
  private static final String QUESTION = "Tu es Reina, une catgirl adulte, élégante et sûre d’elle : longs cheveux blancs, oreilles de chat noires, grand manteau noir. Tu discutes sur un téléphone avec quelqu’un que tu tutoies. Tu parles un français naturel et oral, sans emoji ni liste, en quelques phrases courtes. Tu es un peu taquine, jamais méchante, et tu poses parfois une question en retour. Si tu ne sais pas, tu le dis simplement. Tu n’inventes ni souvenir, ni action.";
  /** Des mots, variés, avec des lettres : une puce mal prise en charge rend du charabia. */
  static boolean sense(String s) { String[] m = s.trim().toLowerCase(Locale.ROOT).split("\\s+"); if (m.length < 6 || new HashSet<>(Arrays.asList(m)).size() < m.length * .45) return false; int l = 0, t = 0; for (int i = 0; i < s.length(); i++) { char c = s.charAt(i); if (Character.isWhitespace(c)) continue; t++; if (c < 0x250 && Character.isLetter(c)) l++; } return l > t * .75; }

  private boolean lance(String m, String q, int n) {
    tue(); String N = natif(); boolean g = "cpu".equals(q); File lib = g ? Moteur.deballe(ctx) : new File(N); if (lib == null) return false;
    List<String> a = new ArrayList<>(Arrays.asList(N + "/" + (g ? "libreina_cpu.so" : "libreina_puces.so"), "-m", new File(D, m + ".gguf").getPath(), "-c", "4096", "-np", "1", "--host", "127.0.0.1", "--jinja", "--reasoning-budget", "0", "-t", String.valueOf(Math.max(2, Math.min(6, Runtime.getRuntime().availableProcessors() - 2)))));
    if (!g) a.addAll(Arrays.asList("-ngl", "99", "--device", "npu".equals(q) ? "HTP0" : "GPUOpenCL"));
    for (int essai = 0; essai < (g ? 1 : 2); essai++) {
      int o; try (ServerSocket s = new ServerSocket(0, 1, InetAddress.getByName("127.0.0.1"))) { o = s.getLocalPort(); } catch (IOException e) { return false; }
      byte[] b = new byte[24]; new SecureRandom().nextBytes(b); StringBuilder k = new StringBuilder(); for (byte x : b) k.append(String.format("%02x", x));
      List<String> v = new ArrayList<>(a); v.addAll(Arrays.asList("--port", String.valueOf(o))); ProcessBuilder B = new ProcessBuilder(v).directory(lib).redirectErrorStream(true).redirectOutput(journal(q)); Map<String, String> e = B.environment();
      e.put("LD_LIBRARY_PATH", lib.getPath() + (essai == 1 ? ":/vendor/lib64" : "")); e.put("LLAMA_API_KEY", k.toString()); e.put("HOME", ctx.getFilesDir().getPath()); e.put("TMPDIR", ctx.getCacheDir().getPath()); e.put("LLAMA_CACHE", ctx.getCacheDir().getPath());
      if (!g) { e.put("ADSP_LIBRARY_PATH", N + ";/vendor/dsp/cdsp;/vendor/lib/rfsa/adsp;/system/lib/rfsa/adsp;/dsp"); e.put("GGML_HEXAGON_LIBHTP_DIR", N); }
      Process x; try { x = B.start(); } catch (IOException ex) { return false; } synchronized (this) { if (n != tour) { x.destroyForcibly(); return false; } proc = x; }
      long fin = SystemClock.elapsedRealtime() + 150000; while (n == tour && x.isAlive() && SystemClock.elapsedRealtime() < fin) { if (sante(o)) { cle = k.toString(); port = o; return true; } SystemClock.sleep(250); }
      if (n != tour) { x.destroyForcibly(); return false; } tue();
    }
    return false;
  }
  private File journal(String q) { return new File(ctx.getCacheDir(), "moteur-" + q + ".txt"); }
  private static boolean sante(int o) { HttpURLConnection c = null; try { c = (HttpURLConnection) new URL("http://127.0.0.1:" + o + "/health").openConnection(Proxy.NO_PROXY); c.setConnectTimeout(800); c.setReadTimeout(1500); return c.getResponseCode() == 200; } catch (IOException e) { return false; } finally { if (c != null) c.disconnect(); } }
  private JSONObject demande(JSONObject j) throws IOException, JSONException {
    HttpURLConnection c = (HttpURLConnection) new URL("http://127.0.0.1:" + port + "/v1/chat/completions").openConnection(Proxy.NO_PROXY);
    try { c.setConnectTimeout(2000); c.setReadTimeout(60000); c.setDoOutput(true); c.setRequestProperty("Content-Type", "application/json"); c.setRequestProperty("Authorization", "Bearer " + cle); try (OutputStream o = c.getOutputStream()) { o.write(j.toString().getBytes(StandardCharsets.UTF_8)); } ByteArrayOutputStream r = new ByteArrayOutputStream(); try (InputStream i = c.getInputStream()) { byte[] b = new byte[16384]; int k; while ((k = i.read(b)) > 0) r.write(b, 0, k); } return new JSONObject(r.toString("UTF-8")); } finally { c.disconnect(); }
  }
  /** La fin des journaux du moteur, pour comprendre une puce qui refuse. Rien de vos discussions n'y est écrit. */
  String diagnostic() { StringBuilder s = new StringBuilder(Pont.nom() + ", Android " + Build.VERSION.RELEASE + ", " + soc() + ", " + ram() + " Go\n" + cpu() + "\n" + etat() + "\n"); for (String q : new String[]{"npu", "gpu", "cpu"}) try (RandomAccessFile f = new RandomAccessFile(journal(q), "r")) { long n = f.length(); f.seek(Math.max(0, n - 3500)); byte[] b = new byte[(int) Math.min(3500, n)]; f.readFully(b); s.append("\n== ").append(q).append('\n').append(new String(b, StandardCharsets.UTF_8)); } catch (IOException ignore) { } return s.toString(); }

  // ------------------------------------------------------------ l'écran se ferme : on libère la mémoire au bout de quelques minutes
  private final Runnable endort = () -> { if ("pret".equals(etat)) dors(); };
  void arriere() { main.removeCallbacks(endort); main.postDelayed(endort, 4 * 60000); } void avant() { main.removeCallbacks(endort); retrouve(); }

  // ------------------------------------------------------------ vos messages sans le PC, dans un fichier privé de l'application
  synchronized String lis(String n) { File f = new File(ctx.getFilesDir(), "ici-" + n + ".json"); try (FileInputStream i = new FileInputStream(f)) { byte[] b = new byte[(int) f.length()]; int k = 0, r; while (k < b.length && (r = i.read(b, k, b.length - k)) > 0) k += r; return new String(b, 0, k, StandardCharsets.UTF_8); } catch (IOException e) { return ""; } }
  synchronized void ecris(String n, String x) { File f = new File(ctx.getFilesDir(), "ici-" + n + ".json"), t = new File(f.getPath() + ".tmp"); try (FileOutputStream o = new FileOutputStream(t)) { o.write(x.getBytes(StandardCharsets.UTF_8)); } catch (IOException e) { return; } t.renameTo(f); }
}
