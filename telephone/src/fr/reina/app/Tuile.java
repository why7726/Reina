package fr.reina.app;

import android.content.Intent;
import android.os.Build;
import android.service.quicksettings.*;

/** Le bouton « Appeler Reina » du volet de réglages rapides. */
public final class Tuile extends TileService {
  @Override public void onStartListening() { Tile t = getQsTile(); if (t != null) { t.setState(Tile.STATE_INACTIVE); t.setLabel("Appeler Reina"); t.updateTile(); } }
  @SuppressWarnings("deprecation") @Override public void onClick() {
    unlockAndRun(() -> { if (Build.VERSION.SDK_INT >= 34) startActivityAndCollapse(Avis.ouvre(this, "fr.reina.app.APPEL", null)); else startActivityAndCollapse(new Intent(this, Principale.class).setAction("fr.reina.app.APPEL").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); });
  }
}
