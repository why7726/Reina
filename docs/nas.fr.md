# Reina sur ton NAS ou ton petit serveur

Reina vit alors sur sa propre machine, allumée tout le temps. Tu lui parles depuis un navigateur ou l'application Android.

## Ce qu'il faut

- Une machine avec Docker, processeur 64 bits : NAS, mini PC, vieux PC sous Linux. Prévois 2 Go de mémoire libre et 4 Go de disque. Avec 1 Go, tout marche sauf l'Atelier (mets alors `mem_limit: 1g`).
- Un cerveau. Au choix : une clé Claude, ChatGPT, Grok, Gemini ou OpenRouter, ou un modèle qui tourne déjà chez toi (Ollama, LM Studio, vLLM, llama.cpp), sur cette machine ou une autre.
- Pour sa voix, une clé fish.audio. Sans elle, Reina écrit.

## Démarrer

1. Télécharge ce dépôt, puis change `PUID` et `PGID` dans `boite/compose.yaml` si besoin (la commande `id` te les donne).
2. Dans le dossier `boite` : `docker compose up -d --build`
3. Lis ton code : `docker logs reina`
4. Ouvre `http://ADRESSE-DE-TA-MACHINE:8790` et tape le code.
5. Dans Réglages, choisis son cerveau, puis sa voix.
6. Pour le téléphone : Menu, « Tes appareils », et scanne le code affiché.

Elle redémarre toute seule avec la machine.

## À savoir

- `donnees` contient sa mémoire, tes discussions et tes clés. Sauvegarde ce dossier, ne le partage jamais.
- Elle ne voit que `fichiers` et les dossiers que tu ajoutes sous `/partage`.
- N'ouvre pas le port 8790 sur internet. Dehors, passe par Tailscale ou un autre réseau privé.
- Dans un navigateur, le micro demande une adresse en https. Pour l'appeler, utilise l'application du téléphone.
- Les services qui se connectent par leur page web (Google, par exemple) ne marchent pas encore dans cette version.

## Commandes utiles

- Nouveau code pour un navigateur : `docker exec reina reina-code`
- Mettre à jour : télécharge la nouvelle version, puis `docker compose up -d --build`
