#!/bin/sh
# Prépare les dossiers, puis passe la main à Reina, sans droits d'administrateur.
set -e
PUID=${PUID:-1000}; PGID=${PGID:-1000}
[ "$PUID" = 0 ] && { echo "PUID ne peut pas être 0."; exit 1; }
groupmod -o -g "$PGID" reina; usermod -o -u "$PUID" -g "$PGID" reina; usermod -g "$PGID" mains
mkdir -p /donnees /fichiers
[ "$(stat -c %u /donnees)" = "$PUID" ] || chown -R "$PUID:$PGID" /donnees
[ "$(stat -c %u /fichiers)" = "$PUID" ] || chown -R "$PUID:$PGID" /fichiers
chmod 700 /donnees; chmod 2775 /fichiers; chown -R reina: /home/reina; chown -R mains: /home/mains
rm -f /tmp/.X99-lock /donnees/fenetre/Singleton*
umask 002
moi="setpriv --reuid=$PUID --regid=$PGID --init-groups env HOME=/home/reina"
# l'écran virtuel est fermé à clé : ses commandes ne peuvent pas le regarder
export XAUTHORITY=/home/reina/.Xauthority; $moi xauth add :99 . "$(mcookie)" 2>/dev/null
$moi Xvfb :99 -auth "$XAUTHORITY" -screen 0 1280x900x24 -nolisten tcp >/dev/null 2>&1 &
# la cage de Chromium a besoin d'un droit que Docker coupe par défaut ; sans lui, la boîte Docker reste la seule barrière
cage=""; $moi unshare -U true 2>/dev/null || { cage="--no-sandbox"; echo "Navigateur : cage de Chromium indisponible ici (voir security_opt dans compose.yaml)."; }
cd /app/web
exec $moi /app/app/node_modules/electron/dist/electron boite.js $cage --disable-logging --log-level=3 2>&1
