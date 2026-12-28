package fr.reina.app;

import android.content.*;

/** Le téléphone a redémarré : Android a oublié les alarmes, on les repose. */
public final class Reveil extends BroadcastReceiver {
  @Override public void onReceive(Context c, Intent i) { if (Intent.ACTION_BOOT_COMPLETED.equals(i.getAction()) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(i.getAction())) { Avis.redemarre(c); Fil.reprend(c); } if (Intent.ACTION_MY_PACKAGE_REPLACED.equals(i.getAction()) && c.getSharedPreferences("lien", 0).getString("cle", null) != null) Avis.montre(c, "mots", 4, Mot.t("Reina est à jour"), Mot.t("Touche pour me retrouver."), null); }
}
