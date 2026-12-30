package fr.reina.app;

import java.util.*;

/** Les phrases de l’application, dans la langue du téléphone : français, sinon anglais. */
final class Mot {
  private static final Map<String, String> EN = new HashMap<>();
  static String t(String fr) { return "fr".equals(Locale.getDefault().getLanguage()) ? fr : EN.getOrDefault(fr, fr); }
  static {
    EN.put("Ses messages", "Her messages");
    EN.put("En cours", "In progress");
    EN.put("Rappels", "Reminders");
    EN.put("Reina Agent : messages et accords", "Reina Agent: messages and approvals");
    EN.put("Reina Agent : la nuit, sans bruit", "Reina Agent: at night, silent");
    EN.put("Reina Agent : en veille", "Reina Agent: standing by");
    EN.put("Reina te rappelle", "Reina reminds you");
    EN.put("Reina Agent est activé", "Reina Agent is on");
    EN.put("Je te préviens dès que j’ai du nouveau.", "I’ll let you know as soon as I have something.");
    EN.put("Reina a besoin de ton accord", "Reina needs your approval");
    EN.put("Ta réponse n’est pas passée", "Your answer didn’t go through");
    EN.put("Ton PC ne répond pas. Ouvre Reina pour réessayer.", "Your PC isn’t responding. Open Reina to try again.");
    EN.put("Ton PC a refusé.", "Your PC refused.");
    EN.put("L’installation a échoué.", "The installation failed.");
    EN.put("Liaison coupée, réessaie.", "Connection lost, try again.");
    EN.put("Ton PC n’a pas la mise à jour.", "Your PC doesn’t have the update.");
    EN.put("Téléchargement abîmé, réessaie.", "Damaged download, try again.");
    EN.put("Ton téléphone bloque l’installation. Regarde « Blocage auto » dans ses réglages de sécurité.", "Your phone is blocking the installation. Look for “Auto Blocker” in its security settings.");
    EN.put("Il n’y a plus assez de place sur ton téléphone.", "There isn’t enough space left on your phone.");
    EN.put("Android a refusé l’installation.", "Android refused the installation.");
    EN.put("Cette adresse n’est ni sur ton Wi-Fi, ni sur Tailscale.", "This address isn’t on your Wi-Fi or on Tailscale.");
    EN.put("Ton PC a coupé la liaison. Réessaie.", "Your PC dropped the connection. Try again.");
    EN.put("Reina n’est pas à jour sur ton PC.", "Reina isn’t up to date on your PC.");
    EN.put("Le code n’a pas marché.", "The code didn’t work.");
    EN.put("Reina ne répond pas. Vérifie qu’elle est ouverte, et que tu es sur le même Wi-Fi ou que Tailscale est allumé.", "Reina isn’t responding. Check that she’s open, and that you’re on the same Wi-Fi or that Tailscale is on.");
    EN.put("Réponse inattendue du PC.", "Unexpected answer from the PC.");
    EN.put("Ce fichier n’est plus là.", "This file is gone.");
    EN.put("Impossible d’enregistrer.", "Couldn’t save.");
    EN.put("Téléchargement coupé, réessaie.", "Download interrupted, try again.");
    EN.put("Reina ne peut pas démarrer : ", "Reina can’t start: ");
    EN.put("Enregistré dans Téléchargements, dossier Reina.", "Saved in Downloads, Reina folder.");
    EN.put("Ton PC ne répond pas.", "Your PC isn’t responding.");
    EN.put("Reina est à jour", "Reina is up to date");
    EN.put("Touche pour me retrouver.", "Tap to find me.");
    EN.put("En appel avec Reina", "On a call with Reina");
    EN.put("Reina travaille", "Reina is working");
    EN.put("Touche pour revenir", "Tap to come back");
    EN.put("Elle te prévient quand c’est prêt", "She’ll tell you when it’s ready");
    EN.put("Raccrocher", "Hang up");
    EN.put("Oui", "Yes");
    EN.put("Non", "No");
    EN.put("Toujours", "Always");
    EN.put("J’installe un modèle", "Installing a model");
    EN.put("C’est prêt. On peut parler, même sans réseau.", "It’s ready. We can talk, even with no network.");
    EN.put("Ce modèle n’a pas démarré. Il est peut-être trop gros pour ton téléphone : essaie un plus petit.", "This model didn’t start. It may be too big for your phone: try a smaller one.");
  }
}
