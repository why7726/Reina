// La version à partager : rien n'y entre sans être nommé ici. node publique.mjs depot → le dossier du dépôt GitHub ; node publique.mjs installateur → Reina-Setup.exe ; la même commande lancée sous Linux fabrique Reina.deb et Reina.AppImage, et sur un Mac Reina.dmg.
// Une vérification cherche ensuite clés, chemins et noms personnels : au moindre doute, tout s'arrête.
import { execFileSync } from 'child_process'; import fs from 'fs'; import os from 'os'; import path from 'path';
const I = import.meta.dirname, quoi = process.argv[2], v = JSON.parse(fs.readFileSync(path.join(I, 'web', 'version.json'), 'utf8'));
const copie = (S, f, vers = f, garde = () => true) => fs.cpSync(path.join(I, f), path.join(S, vers), { recursive: true, filter: p => garde(path.relative(I, p).replaceAll('\\', '/')) });
const js = d => fs.readdirSync(path.join(I, d)).filter(f => /\.(m?js|json|md|ico|png|py|ps1)$/.test(f)).map(f => d + '/' + f);
const commun = S => { for (const f of [...js('web'), 'web/public', 'web/langues', 'app/voix.js']) copie(S, f); copie(S, 'boite/config.json', 'app/config.json'); };

const SYS = process.platform, CLE = path.join(I, 'telephone', 'cle');
function verifie(S) { if (!fs.existsSync(CLE)) return console.log('Fabriqué depuis le dépôt public : déjà vérifié.');
  const prives = [os.userInfo().username, ...(process.env.REINA_PRIVE || '').split(',')].filter(x => x.length > 2), cles = []; try { for (const l of fs.readFileSync(path.join(I, '.env'), 'utf8').split(/\r?\n/)) { const m = l.match(/^\s*[A-Z_]*KEY\s*=\s*"?([^"\s]{8,})/); if (m) cles.push(m[1]); } } catch {} for (const f of fs.readdirSync(CLE)) if (f.endsWith('.txt')) cles.push(fs.readFileSync(path.join(I, 'telephone', 'cle', f), 'utf8').trim());
  const mal = [], RE = [[/-----BEGIN [A-Z ]*PRIVATE KEY/, 'clé privée'], [/\b(sk-[\w-]{20,}|AIza[\w-]{30,}|gh[pousr]_\w{30,}|xai-\w{20,})/, 'clé'], [/[a-z]:[\\/]+(Users|App IA|Modeles)\b/i, 'chemin de ce PC'], [/[\w.]+@(gmail|outlook|hotmail|icloud)\.\w+/i, 'adresse']];
  for (const e of fs.readdirSync(S, { recursive: true, withFileTypes: true })) { const p = path.join(e.parentPath, e.name), r = path.relative(S, p).replaceAll('\\', '/'); if (r.startsWith('.git/') || /(^|\/)(donnees|cle|oreille-env|souvenirs\.json|\.env)(\/|$)/.test(r) && !r.includes('node_modules') && !/donnees\.js$/.test(r)) { if (!r.startsWith('.git/')) mal.push(r + ' : ne doit pas être là'); continue; } if (!e.isFile() || r.includes('node_modules/')) continue;
    const t = fs.readFileSync(p).toString('latin1'); for (const c of cles) if (t.includes(c)) mal.push(r + ' : contient une clé'); if (/\.(woff2|webp|png|exe|jpg|mp4)$/.test(r)) continue; for (const n of prives) if (new RegExp(`(?<![a-z])${n}(?![a-z])`, 'i').test(t)) mal.push(r + ' : contient « ' + n + ' »'); for (const [x, n] of RE) { const m = t.match(x); if (m) mal.push(`${r} : ${n} (${m[0].slice(0, 24)}…)`); } }
  if (mal.length) { console.error('ARRÊT, à retirer :\n' + mal.join('\n')); process.exit(1); } console.log('Vérifié : aucune clé, aucun chemin ni nom personnel.'); }

if (quoi === 'depot') {
  const S = path.join(I, 'depot'); fs.mkdirSync(S, { recursive: true }); for (const f of fs.readdirSync(S)) if (f !== '.git') fs.rmSync(path.join(S, f), { recursive: true, force: true });
  commun(S); for (const f of ['app/package.json', 'app/package-lock.json', 'boite', 'langues', 'Reina.cmd', 'publique.mjs', 'publie.mjs', 'prepare-github.mjs', 'cles-maj.mjs', 'installateur/package.json', 'installateur/demarre.js', 'installateur/cote.bmp', 'installateur/icone.png']) copie(S, f, f, r => !/node_modules|langues\/[a-d]\.txt/.test(r));
  copie(S, 'ordinateur', 'ordinateur', r => !/node_modules|construit|\.exe$|pret\.json/.test(r)); copie(S, 'telephone', 'telephone', r => !/telephone\/(cle|construit)/.test(r)); copie(S, 'publique', '.');
  if (fs.existsSync(path.join(I, 'site'))) { copie(S, 'site', 'docs', r => !r.endsWith('telephone.webp')); fs.writeFileSync(path.join(S, 'docs', '.nojekyll'), ''); } // la page officielle, servie par GitHub Pages
  verifie(S); let n = 0, t = 0; for (const e of fs.readdirSync(S, { recursive: true, withFileTypes: true })) if (e.isFile() && !e.parentPath.includes('.git' + path.sep)) { n++; t += fs.statSync(path.join(e.parentPath, e.name)).size; } console.log(`Dépôt prêt : ${n} fichiers, ${(t / 1e6).toFixed(0)} Mo, dans ${S}`);
} else if (quoi === 'installateur') {
  const D = path.join(I, 'installateur'), S = path.join(D, 'paquet'); fs.rmSync(S, { recursive: true, force: true }); commun(S);
  const icones = new Set(fs.readFileSync(path.join(I, 'web', 'serveur.js'), 'utf8').match(/const ICONES = '([^']+)'/)[1].split(' '));
  copie(S, 'web/node_modules', 'web/node_modules', r => !/node_modules\/(opencode-windows[^/]*|\.cache|\.bin)(\/|$)|\.(d\.[mc]?ts|map|ts)$/.test(r) && !(SYS !== 'win32' && /opencode-ai\/bin\/opencode\.exe$|opencode-[^/]*-(baseline|musl)/.test(r)) && !(r.includes('lucide-static/') && !/lucide-static\/(icons$|package\.json|LICENSE)/.test(r) && !icones.has(r.match(/icons\/(.+)\.svg$/)?.[1])));
  copie(S, 'app/node_modules/three', 'app/node_modules/three', r => /three($|\/(package\.json|LICENSE|build($|\/three\.(module|core)\.js)))/.test(r));
  for (const f of ['telephone/Reina.apk', 'telephone/pret.json']) copie(S, f); copie(S, fs.existsSync(path.join(I, 'publique')) ? 'publique/LICENSE' : 'LICENSE', 'LICENSE');
  verifie(S); const P = path.join(D, 'package.json'), x = JSON.parse(fs.readFileSync(P, 'utf8')); x.version = v.nom; fs.writeFileSync(P, JSON.stringify(x) + '\n');
  fs.rmSync(path.join(D, 'construit'), { recursive: true, force: true }); const env = { ...process.env, CSC_IDENTITY_AUTO_DISCOVERY: 'false' }; delete env.ELECTRON_RUN_AS_NODE;
  execFileSync(process.execPath, [path.join(I, 'ordinateur', 'node_modules', 'electron-builder', 'cli.js'), ...{ win32: ['--win', '--x64'], linux: ['--linux', '--x64'], darwin: ['--mac', '--arm64'] }[SYS], '--publish', 'never'], { cwd: D, stdio: 'inherit', env });
  for (const n of { win32: ['Reina-Setup.exe'], linux: ['Reina.deb', 'Reina.AppImage'], darwin: ['Reina.dmg'] }[SYS]) { fs.copyFileSync(path.join(D, 'construit', n), path.join(D, n)); console.log(n, (fs.statSync(path.join(D, n)).size / 1e6).toFixed(0) + ' Mo'); } fs.rmSync(S, { recursive: true, force: true });
} else console.error('node publique.mjs depot|installateur');
