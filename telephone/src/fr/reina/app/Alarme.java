package fr.reina.app;

import android.content.*;

/** Un rappel arrive à son heure. */
public final class Alarme extends BroadcastReceiver {
  @Override public void onReceive(Context c, Intent i) { if (i.getData() != null) Avis.sonne(c, i.getData().getSchemeSpecificPart()); }
}
