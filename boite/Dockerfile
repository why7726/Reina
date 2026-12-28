# Reina dans sa propre machine. À construire depuis la racine du projet : docker build -f boite/Dockerfile -t reina .
FROM node:24-trixie-slim AS paquets
WORKDIR /app/web
COPY web/package.json web/package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund
WORKDIR /app/app
COPY app/package.json app/package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund && node node_modules/electron/install.js && test -x node_modules/electron/dist/electron

FROM node:24-trixie-slim
ENV LANG=C.UTF-8 TZ=Europe/Paris PUID=1000 PGID=1000 DISPLAY=:99 REINA_BOITE=1 REINA_DONNEES=/donnees REINA_FICHIERS=/fichiers REINA_PYTHON=/oreille/bin/python HF_HOME=/donnees/oreille
RUN apt-get update && apt-get install -y --no-install-recommends tini xvfb xauth sudo procps util-linux ca-certificates curl git ripgrep unzip zip python3 python3-venv tzdata \
      libgtk-3-0t64 libnss3 libasound2t64 libgbm1 libxss1 libxtst6 libnotify4 libsecret-1-0 fonts-liberation fonts-dejavu-core fonts-noto-color-emoji \
    && rm -rf /var/lib/apt/lists/* \
    && python3 -m venv /oreille && /oreille/bin/pip install --no-cache-dir faster-whisper==1.2.1 \
    && userdel -r node && useradd -m -u 1000 reina && useradd -m -u 7400 mains \
    && printf 'reina ALL=(mains) NOPASSWD:SETENV: ALL\nDefaults:reina !requiretty, !pam_session, umask=0002, umask_override\n' > /etc/sudoers.d/reina && chmod 440 /etc/sudoers.d/reina && visudo -c
COPY --from=paquets /app /app
COPY app/voix.js /app/app/voix.js
COPY boite/config.json /app/app/config.json
COPY web/*.js web/oreille.py web/guide.md web/version.json web/depot.json web/package.json /app/web/
COPY web/public /app/web/public
COPY web/langues /app/web/langues
COPY telephone/Reina.apk telephone/pret.json /app/telephone/
COPY boite/demarre.sh /usr/local/bin/demarre
COPY boite/reina-code /usr/local/bin/reina-code
RUN chmod 755 /usr/local/bin/demarre /usr/local/bin/reina-code
VOLUME ["/donnees", "/fichiers"]
EXPOSE 8792
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s CMD curl -fsS -H "X-Reina-Interne: $(cat /donnees/interne.cle)" http://127.0.0.1:8790/api/etat >/dev/null || exit 1
ENTRYPOINT ["tini", "-g", "--", "demarre"]
