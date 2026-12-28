// Sort une nouvelle version de Reina : node publie.mjs petite|moyenne|grosse "Ce qui change" "Autre chose" [--sans-tel] [--sans-ordi]
// Trois numéros : petite 1.6.0 → 1.6.1, moyenne 1.6.3 → 1.7.0, grosse 1.7.2 → 2.0.0.
// Le téléphone et le PC de cours la voient alors dans Réglages, « Rechercher une mise à jour ». --sans-… : si ce programme-là n'a pas changé (les pages, elles, viennent toujours de ce PC).
import { execFileSync } from 'child_process'; import fs from 'fs'; import path from 'path';
const I = import.meta.dirname, [taille, ...quoi] = process.argv.slice(2).filter(a => !a.startsWith('--')), [a = 1, b = 0, c = 0] = JSON.parse(fs.readFileSync(path.join(I, 'web', 'version.json'), 'utf8')).nom.split('.').map(Number), nom = { petite: `${a}.${b}.${c + 1}`, moyenne: `${a}.${b + 1}.0`, grosse: `${a + 1}.0.0` }[taille], sans = k => process.argv.includes('--sans-' + k); if (!nom || !quoi.length) { console.error('node publie.mjs petite|moyenne|grosse "Ce qui change"'); process.exit(1); }
// chaque nouveauté s'écrit « français // anglais »
const lance = (...a) => execFileSync(process.execPath, a, { stdio: 'inherit' });
lance(path.join(I, 'langues', 'traduit.mjs'));
if (!sans('tel')) { const f = path.join(I, 'telephone', 'version.json'), v = JSON.parse(fs.readFileSync(f, 'utf8')); fs.writeFileSync(f, JSON.stringify({ code: v.code + 1, nom })); lance(path.join(I, 'telephone', 'fabrique.mjs')); }
if (!sans('ordi')) lance(path.join(I, 'ordinateur', 'fabrique.mjs'), nom);
fs.writeFileSync(path.join(I, 'web', 'version.json'), JSON.stringify({ nom, date: new Date().toISOString().slice(0, 10), quoi })); console.log('Reina ' + nom + ' est prête.');
