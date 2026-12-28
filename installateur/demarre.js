// Reina installée : le programme d'un côté, ses affaires (mémoire, discussions, clés chiffrées, modèles) dans le dossier de la personne. Une mise à jour ne touche jamais aux secondes.
const { app } = require('electron'), path = require('path');
process.env.REINA_DONNEES ||= path.join(app.getPath('appData'), 'Reina', 'donnees');
process.env.REINA_ATELIER ||= path.join(app.getPath('documents'), 'Reina');
require(path.join(process.resourcesPath, 'reina', 'web', 'fenetre.js'));
