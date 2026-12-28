// Les phrases de l’application, dans la langue de Windows : français, sinon anglais.
const EN = {
 "Ton PC principal n’a pas ce fichier.": "Your main PC doesn’t have this file.",
 "Téléchargement coupé, réessaie.": "Download interrupted, try again.",
 "Reina ne peut pas démarrer : ": "Reina can’t start: ",
 "Cette adresse n’est ni sur ton réseau, ni sur Tailscale.": "This address isn’t on your network or on Tailscale.",
 "Le code n’a pas marché.": "The code didn’t work.",
 "Windows ne peut pas protéger la clé sur ce PC.": "Windows can’t protect the key on this PC.",
 "Enregistré dans Téléchargements, dossier Reina.": "Saved in Downloads, Reina folder.",
 "La capture n’a pas marché.": "The screenshot didn’t work.",
 "Téléchargement abîmé, réessaie.": "Damaged download, try again.",
 "Windows a bloqué l’installation. Télécharge-la depuis le navigateur.": "Windows blocked the installation. Download it from the browser.",
 "Ton PC principal ne répond pas. Vérifie que Tailscale est allumé ici et que Reina est ouverte là-bas.": "Your main PC isn’t responding. Check that Tailscale is on here and that Reina is open there."
};
const fr = /^fr/i.test(Intl.DateTimeFormat().resolvedOptions().locale);
module.exports = t => fr ? t : EN[t] || t;
