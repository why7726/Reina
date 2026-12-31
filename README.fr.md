<p align="center"><img src="docs/images/home.webp" alt="L’accueil de Reina : une catgirl dessinée à l’encre à côté d’une zone de discussion" width="860"></p>

<h1 align="center">Reina</h1>
<p align="center">La catgirl IA qui vit sur ton PC. Évite juste de l’appeler chatbot.</p>
<p align="center"><a href="../../releases/latest"><b>Télécharger pour Windows, Linux, Mac et Android</b></a> · <a href="https://projetreina.pages.dev/">Page officielle</a> · <a href="docs/nas.fr.md">L’installer sur un NAS</a> · <a href="README.md">English</a></p>

Reina est une compagne de bureau gratuite. Elle parle, se souvient de toi, va sur internet, s’occupe de tes fichiers et travaille pendant que tu dors. Elle réfléchit avec un modèle qui tourne sur ta carte graphique, ou avec Claude, ChatGPT, Gemini, Grok ou OpenRouter si tu préfères. Pas de compte, et aucun serveur à nous au milieu.

## Installer

Prends le fichier de ton système dans la [dernière version](../../releases/latest) :

| Système | Fichier | La première fois |
| --- | --- | --- |
| Windows | `Reina-Setup.exe` | Windows peut ne pas connaître l’éditeur, car l’installateur n’est pas signé. Clique sur **Informations complémentaires**, puis **Exécuter quand même**. |
| Ubuntu, Debian, Mint | `Reina.deb` | `sudo apt install ./Reina.deb`. Il faut Ubuntu 24.04, Debian 13 ou plus récent. |
| Autre Linux | `Reina.AppImage` | Rends-le exécutable (`chmod +x Reina.AppImage`) et lance-le. S’il ne s’ouvre pas, installe `fuse2`. |
| Mac à puce Apple (M1 ou plus récent) | `Reina.dmg` | Glisse Reina dans Applications et ouvre-la. macOS la bloque une fois, car elle n’est pas enregistrée chez Apple : va dans **Réglages Système, Confidentialité et sécurité**, puis **Ouvrir quand même**. |

Les versions Linux et Mac sont **toutes neuves**. Elles ont été testées sur des machines virtuelles sans carte graphique, alors dis-moi ce que ça donne chez toi.

Reina se présente et te demande ton prénom, un cerveau, une voix, et si tu veux lui parler à voix haute. Tu peux passer chaque étape.

| Ton ordinateur | Ce qu’elle installe pour toi | Téléchargement |
| --- | --- | --- |
| Carte graphique de 22 Go ou plus | Muse Glimmer 1.5 30B | 17 Go |
| 11 Go ou plus | Gemma 4 12B | 7,4 Go |
| 7 Go ou plus | Gemma 4 E4B | 5,2 Go |
| Le reste | Un modèle en ligne, avec ta propre clé | rien |

Elle marche aussi avec Ollama, LM Studio, vLLM, ou un fichier GGUF que tu as déjà. La page **Modèles** cherche sur Hugging Face depuis l’appli, te dit lesquels vont sur ton PC, puis télécharge, vérifie et lance celui que tu prends. Tu choisis où elle tourne : carte graphique (NVIDIA, AMD ou Intel), processeur, ou puce NPU Intel ou AMD. Le mode NPU est **tout neuf et très peu testé**, dis-moi ce que ça donne.

Sur Android, l’appli sait aussi faire tourner un petit modèle toute seule : PC éteint, même sans réseau, elle continue de discuter (sans internet, sans fichiers et sans voix). Les discussions rejoignent les autres quand ton PC revient. La puce graphique et le NPU Snapdragon y sont **encore en test**.

Sa voix passe par [fish.audio](https://fish.audio), qui a une offre gratuite : crée une clé et colle-la. Avec l’offre gratuite, la voix peut se faire attendre quand il y a du monde : sa réponse s’affiche tout de suite, et en appel une voix proche, plus rapide, prend la suite au besoin (**Réglages → Appel → Voix en appel**). La dictée tourne entièrement sur ton PC.

Avec une grosse carte graphique, sa voix en appel peut aussi être fabriquée sur ton PC, sans compte : **Réglages → Appel → Sa voix sur ta carte graphique**. Il faut environ 2,5 Go de mémoire graphique libre en plus de son cerveau. C’est testé sur NVIDIA ; sur AMD et Intel, c’est **encore en test**, alors dis-moi ce que ça donne.

**Les devoirs** : montre-lui l’exercice en photo ou à la caméra. Elle le fait avec toi, étape par étape, et affiche des courbes, des quiz et des figures qui bougent. Elle peut se tromper : vérifie ce qui compte.

**Ses dessins** : il faut [ComfyUI](https://www.comfy.org/download), gratuit, et un modèle d’image, le plus simple étant Z-Image Turbo. Reina ouvre ComfyUI quand tu demandes une image et le ferme ensuite. Compte une à trois minutes par image. Testé sur une RTX 3090 de 24 Go. Ni nudité, ni gore, ni vraie personne.

En appel, le bouton **Caméra** sert à lui montrer quelque chose : elle reçoit une image quand tu finis ta phrase. Il faut un cerveau qui voit les images.

## Ce qui sort de ton PC

Avec un modèle local, vos discussions restent chez toi. Sortent seulement, quand tu t’en sers : les phrases qu’elle dit à voix haute (fish.audio), ses recherches et les pages qu’elle ouvre, les demandes aux services que tu as branchés, et la recherche de nouvelles versions sur GitHub. Si tu choisis un modèle en ligne, il reçoit vos messages, les images de la caméra, ses notes sur toi et les fichiers qu’elle lit.

Tes clés et mots de passe sont chiffrés par ton système (Windows, le trousseau de macOS ou celui de Linux ; sans trousseau, ils ne sont pas gardés), et le modèle ne les voit jamais. Elle demande avant de lancer une commande ou de jeter un fichier, et elle ne paie jamais rien.

Sa mémoire, vos discussions et les modèles sont dans `%APPDATA%\Reina` sur Windows, `~/.config/Reina` sur Linux et `~/Library/Application Support/Reina` sur Mac. Une mise à jour ou une désinstallation n’y touche pas : supprime ce dossier toi-même si tu veux tout effacer.

## Un bug, une idée ?

Ouvre une [issue](../../issues), ou écris-moi en message privé. Ne montre pas tes clés ni tes discussions privées sur les captures.

Reina est sous licence [MIT](LICENSE). Le reste (code, dossiers, remerciements) est dans le [README anglais](README.md).
