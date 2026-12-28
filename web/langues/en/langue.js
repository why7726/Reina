// La langue de Reina. Le français est l'original ; l'anglais est une copie traduite par langues/traduit.mjs dans web/langues/en, lue à la place.
const fs = require('fs'), path = require('path'), Module = require('module');
const D = process.env.REINA_DONNEES || path.join(__dirname, 'donnees'), EN = path.join(__dirname, 'langues', 'en'), RACINE = path.join(__dirname, '..');
let l = 'fr'; try { l = JSON.parse(fs.readFileSync(path.join(D, 'reglages.json'), 'utf8')).langue || 'fr'; } catch { l = process.env.REINA_LANGUE || (/^fr/i.test(Intl.DateTimeFormat().resolvedOptions().locale) ? 'fr' : 'en'); } // premier démarrage : celle du système
if (l !== 'en' || !fs.existsSync(EN)) l = 'fr';
// le fichier à lire vraiment : la copie anglaise si elle existe
const fichier = f => { if (l === 'fr') return f; const r = path.relative(__dirname, f), a = path.relative(RACINE, f), t = path.join(EN, r.startsWith('..') ? a : r); return !/node_modules/.test(r) && fs.existsSync(t) ? t : f; };
if (l !== 'fr') { const js = Module._extensions['.js']; Module._extensions['.js'] = (m, f) => { const t = fichier(f); return t === f ? js(m, f) : m._compile(fs.readFileSync(t, 'utf8'), f); }; }
// le tout premier fichier est déjà chargé en français quand on arrive ici : on lance sa copie à la place
let fait = false; const entre = m => { const t = fichier(m.filename); if (fait || t === m.filename) return false; fait = true; m._compile(fs.readFileSync(t, 'utf8'), m.filename); return true; };
module.exports = { l, fichier, entre };
