package fr.reina.app;

import android.Manifest;
import android.app.Activity;
import android.app.NotificationManager;
import android.content.*;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.graphics.*;
import android.media.AudioDeviceInfo;
import android.media.AudioManager;
import android.net.*;
import android.os.*;
import android.provider.MediaStore;
import android.provider.Settings;
import android.view.*;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
import java.util.*;
import java.util.concurrent.*;
import org.json.*;

/** Une seule page plein écran, servie par le PC à travers le pont, et tout ce que le téléphone sait faire en plus. */
public final class Principale extends Activity {
  private static final String A = "fr.reina.app."; private static final String[] SON = {PermissionRequest.RESOURCE_AUDIO_CAPTURE}, VUE = {PermissionRequest.RESOURCE_VIDEO_CAPTURE};
  private WebView w; private Pont pont; private final Handler main = new Handler(Looper.getMainLooper()); private final ExecutorService fond = Executors.newCachedThreadPool();
  private volatile boolean visible; private volatile String attente, marges = "0,0,0"; private boolean prete; private long depuis;
  private PermissionRequest micro, camera; private WebChromeClient.FileChooserParams apres; private ValueCallback<Uri[]> choix; private Uri photo; private final List<Uri> partages = Collections.synchronizedList(new ArrayList<>());

  @SuppressWarnings("deprecation") private void sonAppel(String q) {
    AudioManager m = getSystemService(AudioManager.class); boolean neuf = Build.VERSION.SDK_INT >= 31;
    if (q.isEmpty()) { if (neuf) m.clearCommunicationDevice(); else m.setSpeakerphoneOn(false); m.setMode(AudioManager.MODE_NORMAL); setVolumeControlStream(AudioManager.STREAM_MUSIC); return; }
    m.setMode(AudioManager.MODE_IN_COMMUNICATION); setVolumeControlStream(AudioManager.STREAM_VOICE_CALL); AudioDeviceInfo casque = null, haut = null, oreille = null;
    for (AudioDeviceInfo d : neuf ? m.getAvailableCommunicationDevices() : Arrays.asList(m.getDevices(AudioManager.GET_DEVICES_OUTPUTS))) switch (d.getType()) {
      case AudioDeviceInfo.TYPE_BUILTIN_SPEAKER: haut = d; break; case AudioDeviceInfo.TYPE_BUILTIN_EARPIECE: oreille = d; break;
      case AudioDeviceInfo.TYPE_BLUETOOTH_SCO: case AudioDeviceInfo.TYPE_BLE_HEADSET: case AudioDeviceInfo.TYPE_WIRED_HEADSET: case AudioDeviceInfo.TYPE_WIRED_HEADPHONES: case AudioDeviceInfo.TYPE_USB_HEADSET: case AudioDeviceInfo.TYPE_HEARING_AID: casque = d; break; default: }
    String vers = "haut".equals(q) || casque == null && !"oreille".equals(q) ? "haut" : casque != null ? "casque" : "oreille";
    if (neuf) { AudioDeviceInfo d = "haut".equals(vers) ? haut : "casque".equals(vers) ? casque : oreille; if (d != null) m.setCommunicationDevice(d); } else m.setSpeakerphoneOn("haut".equals(vers));
    if ("haut".equals(vers)) for (int s : new int[]{AudioManager.STREAM_VOICE_CALL, AudioManager.STREAM_MUSIC}) { int v = Math.round(m.getStreamMaxVolume(s) * .7f); if (m.getStreamVolume(s) < v) try { m.setStreamVolume(s, v, 0); } catch (SecurityException e) { /* mode Ne pas déranger */ } }
    js("window.sonAppel?.('" + vers + "')");
  }

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b); depuis = SystemClock.uptimeMillis(); Avis.canaux(this);
    Window f = getWindow(); f.setDecorFitsSystemWindows(false); f.setNavigationBarContrastEnforced(false); f.setStatusBarContrastEnforced(false);
    if (Build.VERSION.SDK_INT >= 31) getSplashScreen().setOnExitAnimationListener(v -> v.remove());
    if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::recule);
    try { pont = new Pont(this, this::partage); } catch (IOException e) { Toast.makeText(this, Mot.t("Reina ne peut pas démarrer : ") + e.getMessage(), Toast.LENGTH_LONG).show(); finish(); return; }
    intention(getIntent()); cree(); guette(); if (pont.relie()) { Suivi.programme(this); Fil.reprend(this); }
    // l'écran d'ouverture reste jusqu'à ce que la page soit dessinée : le logo passe de l'un à l'autre sans coupure
    final ViewTreeObserver o = w.getViewTreeObserver();
    o.addOnPreDrawListener(new ViewTreeObserver.OnPreDrawListener() { @Override public boolean onPreDraw() { if (!prete && SystemClock.uptimeMillis() - depuis < 7000) return false; if (o.isAlive()) o.removeOnPreDrawListener(this); else if (w != null) w.getViewTreeObserver().removeOnPreDrawListener(this); return true; } });
    main.postDelayed(() -> { if (w != null) w.invalidate(); }, 7050);
  }
  private Pont.Rep partage(int n) throws IOException { if (n < 0 || n >= partages.size()) return null; Uri u = partages.get(n); String t = getContentResolver().getType(u); InputStream i = getContentResolver().openInputStream(u); return i == null ? null : new Pont.Rep(t != null && t.startsWith("image/") ? t : "image/jpeg", i); }

  @android.annotation.SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"}) private void cree() {
    w = new WebView(this); w.setBackgroundColor(0xFF050506); w.setOverScrollMode(View.OVER_SCROLL_NEVER); w.setVerticalScrollBarEnabled(false); w.setHorizontalScrollBarEnabled(false); setContentView(w);
    WebView.setWebContentsDebuggingEnabled((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0);
    WebSettings s = w.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false); s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setSupportZoom(false); s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW); s.setTextZoom(Math.min(130, s.getTextZoom())); s.setUserAgentString(s.getUserAgentString() + " ReinaTel/1");
    w.addJavascriptInterface(new Natif(), "natif"); w.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false);
    w.setOnApplyWindowInsetsListener((v, i) -> {
      Insets a = i.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout()), k = i.getInsets(WindowInsets.Type.ime()); float d = getResources().getDisplayMetrics().density;
      marges = Math.round(a.top / d) + "," + Math.round(a.bottom / d) + "," + Math.round(k.bottom / d); js("window.marges?.(" + marges + ")"); return WindowInsets.CONSUMED; });
    w.setWebViewClient(new WebViewClient() {
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { Uri u = r.getUrl(); if (u.toString().startsWith(pont.ici() + "/")) return false; dehors(u); return true; }
      @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) { if (r.isForMainFrame()) main.postDelayed(() -> charge(), 800); }
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { ViewGroup p = (ViewGroup) v.getParent(); if (p != null) p.removeView(v); v.destroy(); Veille.regle(Principale.this, null); cree(); return true; } });
    w.setWebChromeClient(new WebChromeClient() {
      @Override public void onPermissionRequest(PermissionRequest r) { main.post(() -> {
        List<String> l = Arrays.asList(r.getResources()); if (!r.getOrigin().toString().startsWith(pont.ici())) { r.deny(); return; }
        if (l.contains(VUE[0]) && !l.contains(SON[0])) { if (voit()) r.grant(VUE); else { camera = r; requestPermissions(new String[]{Manifest.permission.CAMERA}, 4); } return; }
        if (!l.contains(SON[0])) { r.deny(); return; }
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) r.grant(SON); else { micro = r; requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, 1); } }); }
      @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> k, FileChooserParams p) { return choisit(k, p); }
      @Override public Bitmap getDefaultVideoPoster() { return Bitmap.createBitmap(1, 1, Bitmap.Config.ARGB_8888); } });
    CookieManager c = CookieManager.getInstance(); c.setAcceptCookie(true); c.setCookie(pont.ici(), "pont=" + pont.secret + "; Path=/; HttpOnly; SameSite=Strict", ok -> main.post(this::charge));
  }
  private void charge() { if (w != null && !isDestroyed()) w.loadUrl(pont.ici() + (pont.relie() && (attente == null || !attente.contains("\"relie\"")) ? "/" : "/_local/bienvenue.html")); }
  private void js(String x) { main.post(() -> { if (w != null && !isDestroyed()) w.evaluateJavascript(x, null); }); }
  private void dehors(Uri u) { String s = u.getScheme(); if (s == null || !Arrays.asList("https", "http", "mailto", "tel").contains(s)) return; try { startActivity(new Intent(Intent.ACTION_VIEW, u).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (ActivityNotFoundException ignore) { } }

  /** Raccourcis, partage, tuile, notification, lien de liaison : la page reçoit une petite fiche. */
  @SuppressWarnings("deprecation") private void intention(Intent i) {
    if (i == null || i.getAction() == null || (i.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return;
    JSONObject j = new JSONObject();
    try {
      switch (i.getAction()) {
        case A + "APPEL": j.put("t", "appel"); break;
        case A + "NOUVELLE": j.put("t", "nouvelle"); break;
        case A + "MISSIONS": j.put("t", "missions"); break;
        case A + "PHOTO": j.put("t", "photo"); break;
        case A + "RACCROCHE": j.put("t", "raccroche"); break;
        case A + "OUVRE": if (i.getStringExtra("disc") == null) return; j.put("t", "ouvre").put("disc", i.getStringExtra("disc")); break;
        case Intent.ACTION_VIEW: {
          Uri u = i.getData(); if (u == null || !"reina".equals(u.getScheme()) || !Pont.bonHote(u.getQueryParameter("h"))) return;
          String c = u.getQueryParameter("c"); attente = j.put("t", "relie").put("h", u.getQueryParameter("h")).put("c", c != null && c.matches("\\d{6}") ? c : "").toString(); charge(); return; }
        case Intent.ACTION_SEND: case Intent.ACTION_SEND_MULTIPLE: {
          partages.clear(); ArrayList<Uri> l = new ArrayList<>();
          if (i.getAction().equals(Intent.ACTION_SEND)) { Uri u = i.getParcelableExtra(Intent.EXTRA_STREAM); if (u != null) l.add(u); } else { ArrayList<Uri> m = i.getParcelableArrayListExtra(Intent.EXTRA_STREAM); if (m != null) l.addAll(m); }
          for (Uri u : l) if (partages.size() < 4 && "content".equals(u.getScheme())) partages.add(u);
          String t = i.getStringExtra(Intent.EXTRA_TEXT); j.put("t", "partage").put("n", partages.size()).put("texte", t == null ? "" : t.substring(0, Math.min(6000, t.length()))); break; }
        default: return;
      }
    } catch (JSONException e) { return; }
    attente = j.toString(); js("window.dispatchEvent(new Event('natif'))");
  }
  @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); intention(i); }

  private void recule() { if (w != null) w.evaluateJavascript("!!window.recule?.()", v -> { if (!"true".equals(v)) moveTaskToBack(true); }); }
  @SuppressWarnings("deprecation") @Override public void onBackPressed() { recule(); }
  @Override protected void onStart() { super.onStart(); visible = Fil.ouverte = true; Cerveau.de(this).avant(); Cerveau.de(this).ecoute = e -> js("window.cerveau?.(" + e + ")"); Avis.lus(this); js("window.dispatchEvent(new Event('revient'))"); }
  @Override protected void onStop() { super.onStop(); visible = Fil.ouverte = false; Cerveau.de(this).arriere(); }
  @Override protected void onResume() { super.onResume(); Maj.revient(this); }
  /** Prévient la page quand le téléphone perd ou retrouve le réseau : un VPN allumé fait croire à la page qu'il y en a toujours. */
  private ConnectivityManager.NetworkCallback guet;
  private void guette() {
    guet = new ConnectivityManager.NetworkCallback() { final Set<Network> la = new HashSet<>();
      @Override public synchronized void onAvailable(Network n) { la.add(n); js("window.reseau?.(true)"); }
      @Override public synchronized void onLost(Network n) { la.remove(n); if (la.isEmpty()) js("window.reseau?.(false)"); } };
    try { getSystemService(ConnectivityManager.class).registerNetworkCallback(new NetworkRequest.Builder().addCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET).addCapability(NetworkCapabilities.NET_CAPABILITY_NOT_VPN).build(), guet); } catch (RuntimeException e) { guet = null; }
  }
  @Override protected void onDestroy() { super.onDestroy(); if (guet != null) try { getSystemService(ConnectivityManager.class).unregisterNetworkCallback(guet); } catch (RuntimeException ignore) { } if (isFinishing()) Cerveau.de(this).dors(); Cerveau.de(this).ecoute = null; Veille.regle(this, null); if (w != null) { w.destroy(); w = null; } if (pont != null) pont.ferme(); fond.shutdown(); }
  @Override public void onRequestPermissionsResult(int n, String[] p, int[] r) { if (n == 1 && micro != null) { if (r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED) micro.grant(SON); else micro.deny(); micro = null; }
    if (n == 4) { boolean oui = r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED; if (camera != null) { if (oui) camera.grant(VUE); else camera.deny(); camera = null; }
      if (apres != null) { WebChromeClient.FileChooserParams p2 = apres; ValueCallback<Uri[]> k = choix; apres = null; choix = null; if (oui && k != null) choisit(k, p2); else if (k != null) k.onReceiveValue(null); } } }
  private boolean voit() { return checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED; }

  private boolean choisit(ValueCallback<Uri[]> k, WebChromeClient.FileChooserParams p) {
    if (choix != null) choix.onReceiveValue(null); choix = k; photo = null;
    if (p.isCaptureEnabled() && !voit()) { apres = p; requestPermissions(new String[]{Manifest.permission.CAMERA}, 4); return true; } // Android l'exige dès que l'application déclare la caméra
    try {
      Intent i;
      if (p.isCaptureEnabled()) {
        ContentValues c = new ContentValues(); c.put(MediaStore.MediaColumns.DISPLAY_NAME, "Reina-" + System.currentTimeMillis() + ".jpg"); c.put(MediaStore.MediaColumns.MIME_TYPE, "image/jpeg"); c.put(MediaStore.MediaColumns.RELATIVE_PATH, "Pictures/Reina"); photo = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, c);
        i = new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, photo).addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
      } else i = p.createIntent().putExtra(Intent.EXTRA_ALLOW_MULTIPLE, p.getMode() == WebChromeClient.FileChooserParams.MODE_OPEN_MULTIPLE);
      startActivityForResult(i, 2);
    } catch (RuntimeException e) { if (photo != null) getContentResolver().delete(photo, null, null); photo = null; choix = null; k.onReceiveValue(null); }
    return true;
  }
  @Override protected void onActivityResult(int n, int r, Intent d) {
    if (n != 2 || choix == null) return; Uri[] l = null;
    if (photo != null) { if (r == RESULT_OK) l = new Uri[]{photo}; else getContentResolver().delete(photo, null, null); }
    else if (r == RESULT_OK && d != null) { if (d.getClipData() != null) { l = new Uri[Math.min(12, d.getClipData().getItemCount())]; for (int i = 0; i < l.length; i++) l[i] = d.getClipData().getItemAt(i).getUri(); } else if (d.getData() != null) l = new Uri[]{d.getData()}; }
    choix.onReceiveValue(l); choix = null; photo = null;
  }
  private Vibrator vibreur() { return Build.VERSION.SDK_INT >= 31 ? getSystemService(VibratorManager.class).getDefaultVibrator() : (Vibrator) getSystemService(VIBRATOR_SERVICE); }
  private static VibrationEffect pre(int e) { return VibrationEffect.createPredefined(e); }
  private static VibrationEffect onde(long[] t, int[] f) { return VibrationEffect.createWaveform(t, f, -1); }

  /** Ce que la page peut demander au téléphone. */
  private final class Natif {
    @JavascriptInterface public void pret() { main.post(() -> { prete = true; if (w != null) w.invalidate(); }); }
    /** Le pont sait recevoir la réponse d'un service après sa connexion dans le navigateur. */
    @JavascriptInterface public boolean retour() { return true; }
    /** Le modèle installé dans le téléphone : son état, l'installation, la puce, le réveil. */
    @JavascriptInterface public String cerveau() { Cerveau c = Cerveau.de(Principale.this); c.retrouve(); return c.etat(); }
    @JavascriptInterface public boolean cerveauPret() { return Cerveau.de(Principale.this).pret(); }
    @JavascriptInterface public void cerveauFait(String q, String x) { Cerveau c = Cerveau.de(Principale.this); switch (q) { case "prends": c.prends(x); break; case "pause": c.pause(); break; case "reprends": c.reprends(); break; case "annule": c.annule(); break; case "jette": c.jette(x); break; case "puce": c.choisit(x); break; case "reveille": c.reveille(x); break; case "dors": c.dors(); break; default: } }
    @JavascriptInterface public String diagnosticMoteur() { return Cerveau.de(Principale.this).diagnostic(); }
    @JavascriptInterface public String lis(String n) { return n.matches("[a-z]{1,12}") ? Cerveau.de(Principale.this).lis(n) : ""; }
    @JavascriptInterface public void ecris(String n, String x) { if (n.matches("[a-z]{1,12}") && x.length() < 3000000) Cerveau.de(Principale.this).ecris(n, x); }
    @JavascriptInterface public boolean relie() { return pont.relie(); }
    @JavascriptInterface public String marges() { return marges; }
    @JavascriptInterface public String attend() { String a = attente; attente = null; return a == null ? "" : a; }
    @JavascriptInterface public String nom() { return Pont.nom(); }
    @JavascriptInterface public String hote() { return getSharedPreferences("lien", 0).getString("hote", ""); }
    @JavascriptInterface public void vibre(String q) {
      Vibrator v = vibreur(); if (v == null || !v.hasVibrator()) return; VibrationEffect e;
      switch (q) {
        case "clic": e = pre(VibrationEffect.EFFECT_CLICK); break; case "lourd": e = pre(VibrationEffect.EFFECT_HEAVY_CLICK); break; case "double": e = pre(VibrationEffect.EFFECT_DOUBLE_CLICK); break;
        case "ronron": e = onde(new long[]{28, 22, 28, 22, 28, 22, 28}, new int[]{34, 0, 44, 0, 44, 0, 30}); break;
        case "coeur": e = onde(new long[]{45, 90, 70}, new int[]{120, 0, 200}); break;
        case "sursaut": e = onde(new long[]{20, 40, 20, 40, 90}, new int[]{255, 0, 180, 0, 90}); break;
        default: e = pre(VibrationEffect.EFFECT_TICK);
      }
      v.vibrate(e);
    }
    @JavascriptInterface public void notifie(String titre, String texte, String disc) { if (!visible) Avis.montre(Principale.this, "mots", 3, titre, texte.substring(0, Math.min(400, texte.length())), disc == null || disc.isEmpty() ? null : disc); }
    @JavascriptInterface public void veille(String quoi) { main.post(() -> {
      boolean a = "appel".equals(quoi); if (a) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); setVolumeControlStream(AudioManager.STREAM_MUSIC);
      Veille.regle(Principale.this, quoi == null || quoi.isEmpty() ? null : quoi); }); }
    /** Le son pendant un appel : « auto », « haut », « oreille », ou vide pour tout remettre comme avant. */
    @JavascriptInterface public void son(String q) { main.post(() -> sonAppel(q == null ? "" : q)); }
    @JavascriptInterface public void agent(boolean on) { main.post(() -> Fil.regle(Principale.this, on)); }
    /** Sans cette permission, Samsung finit par endormir l'application et ses messages arrivent en retard. */
    @JavascriptInterface public boolean libre() { return getSystemService(PowerManager.class).isIgnoringBatteryOptimizations(getPackageName()); }
    @android.annotation.SuppressLint("BatteryLife") @JavascriptInterface public void demandeLibre() { main.post(() -> { try { startActivity(new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + getPackageName()))); } catch (ActivityNotFoundException ignore) { } }); }
    @JavascriptInterface public void rappels(String l) { Avis.pose(Principale.this, l); }
    @JavascriptInterface public boolean avis() { return getSystemService(NotificationManager.class).areNotificationsEnabled(); }
    @JavascriptInterface public void demandeAvis() { main.post(() -> {
      SharedPreferences p = getSharedPreferences("lien", 0); String q = Manifest.permission.POST_NOTIFICATIONS;
      if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(q) != PackageManager.PERMISSION_GRANTED && (!p.getBoolean("demande", false) || shouldShowRequestPermissionRationale(q))) { p.edit().putBoolean("demande", true).apply(); requestPermissions(new String[]{q}, 3); }
      else if (!avis()) startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName())); }); }
    @JavascriptInterface public void barres(boolean clair, String couleur) { main.post(() -> {
      WindowInsetsController k = getWindow().getInsetsController(); int m = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS; if (k != null) k.setSystemBarsAppearance(clair ? m : 0, m);
      try { if (w != null) w.setBackgroundColor(Color.parseColor(couleur)); } catch (IllegalArgumentException ignore) { } }); }
    @JavascriptInterface public void copie(String t) { main.post(() -> getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("Reina", t))); }
    @JavascriptInterface public void partage(String t) { main.post(() -> startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, t), null))); }
    @JavascriptInterface public void telecharge(String chemin, String nom) { fond.execute(() -> {
      String[] type = {""}; Uri u = null; String e = Mot.t("Enregistré dans Téléchargements, dossier Reina.");
      try { u = Pont.telecharge(Principale.this, chemin, nom.replaceAll("[/\\\\:*?\"<>|\\x00-\\x1f]", "_"), type); } catch (IOException x) { e = x.getMessage() == null ? Mot.t("Ton PC ne répond pas.") : x.getMessage(); }
      final Uri f = u; final String dit = e; js("window.telecharge?.(" + JSONObject.quote(dit) + ")");
      if (f != null && !type[0].contains("package-archive")) main.post(() -> { try { startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(f, type[0]).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)); } catch (ActivityNotFoundException ignore) { } }); }); }
    @JavascriptInterface public String version() { return Maj.version(Principale.this); }
    @JavascriptInterface public int code() { return Maj.code(Principale.this); }
    @JavascriptInterface public void installe(String somme) { fond.execute(() -> Maj.lance(Principale.this, somme, (e, x) -> js("window.majEtat?.('" + e + "'," + x + ")"))); }
    @JavascriptInterface public void associe(String hote, String code) { fond.execute(() -> { String r = Pont.associe(Principale.this, hote, code); js("window.associe?.(" + (r == null ? "null" : JSONObject.quote(r)) + ")"); }); }
    @JavascriptInterface public void oublie() { getSharedPreferences("lien", 0).edit().remove("cle").remove("avisN").commit(); new Copie(getFilesDir()).vide(); Avis.pose(Principale.this, "[]"); Fil.regle(Principale.this, false); main.post(Principale.this::charge); }
    @JavascriptInterface public void accueil() { main.post(Principale.this::charge); }
    /** Pour dire précisément ce qui coince : ok, internet, tailscale ou pc. */
    @SuppressWarnings("deprecation") @JavascriptInterface public void diagnostic() { fond.execute(() -> {
      ConnectivityManager c = getSystemService(ConnectivityManager.class); boolean net = false, vpn = false, pc = false;
      for (Network n : c.getAllNetworks()) { NetworkCapabilities k = c.getNetworkCapabilities(n); if (k == null) continue; if (k.hasTransport(NetworkCapabilities.TRANSPORT_VPN)) vpn = true; else if (k.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)) net = true; }
      try (java.net.Socket s = Pont.joint(hote(), 4000)) { pc = true; } catch (IOException ignore) { }
      js("window.diagnostic?.('" + (pc ? "ok" : !net ? "internet" : !vpn && hote().startsWith("100.") ? "tailscale" : "pc") + "')"); }); }
    @JavascriptInterface public void tailscale() { main.post(() -> { Intent i = getPackageManager().getLaunchIntentForPackage("com.tailscale.ipn"); if (i != null) startActivity(i); else dehors(Uri.parse("https://play.google.com/store/apps/details?id=com.tailscale.ipn")); }); }
  }
}
