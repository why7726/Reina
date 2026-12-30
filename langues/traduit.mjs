// Fabrique la version anglaise : une copie traduite de chaque fichier dans web/langues/en. node traduit.mjs [--manque]
import fs from 'node:fs'; import path from 'node:path'; import { parse } from 'acorn'; import { FICHIERS, RACINE, segments, lisible } from './outil.mjs'; import { CODE, PARTOUT, NORMAL, DOSSIERS, STYLES } from './exceptions.mjs';
const D = JSON.parse(fs.readFileSync(new URL('./en.json', import.meta.url), 'utf8')), SORTIE = RACINE + '/web/langues/en', manque = [], vus = new Set(), cache = {}; let n = 0;
const sur = (t, q) => q === '`' ? t.replace(/`/g, '\\`').replace(/\$\{/g, '\\${') : q ? t.replaceAll(q, '\\' + q) : t;
fs.rmSync(SORTIE, { recursive: true, force: true });
for (const f of FICHIERS) { let s = fs.readFileSync(RACINE + '/' + f, 'utf8').replace(/\r\n/g, '\n');
  for (const [g, a, b] of CODE) if (g === f) { if (s.split(a).length !== 2) throw new Error(`${f} : repère absent ou en double : ${a.slice(0, 90)}`); s = s.replace(a, () => b); }
  if (DOSSIERS.fichiers.includes(f)) for (const [a, b] of DOSSIERS.mots) s = s.replaceAll(a, b);
  const source = s, l = segments(f, s).sort((x, y) => y[0] - x[0]);
  for (const [a, b] of l) { const brut = s.slice(a, b), t = brut.trim(); if (!t) continue; const en = D[t]; if (en === undefined) { if (lisible(t) && !NORMAL.has(t)) manque.push([f, t]); continue; } vus.add(t); n++; const d = brut.indexOf(t); const q = f.endsWith('.js') ? guillemet(source, a) : ''; s = s.slice(0, a + d) + sur(en, q) + s.slice(a + d + t.length); }
  for (const [a, b] of PARTOUT) s = s.replaceAll(a, b);
  if (f.endsWith('.js')) parse(s, { ecmaVersion: 'latest', sourceType: f.includes('/public/') ? 'module' : 'script', allowReturnOutsideFunction: true });
  const o = SORTIE + '/' + f.replace(/^web\//, '').replace(/^app\//, 'app/'); fs.mkdirSync(path.dirname(o), { recursive: true }); fs.writeFileSync(o, s); }
// quel guillemet entoure ce morceau : on relit la chaîne qui le contient
function guillemet(s, a) { if (cache.s !== s) { cache.s = s; cache.l = []; const va = n => { if (!n || typeof n.type !== 'string') return; if (n.type === 'Literal' && typeof n.value === 'string') cache.l.push([n.start, n.end, s[n.start]]); if (n.type === 'TemplateElement') cache.l.push([n.start, n.end, '`']); for (const k in n) { const v = n[k]; if (Array.isArray(v)) v.forEach(va); else if (v && typeof v === 'object') va(v); } }; va(parse(s, { ecmaVersion: 'latest', sourceType: 'module', allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true })); } return cache.l.find(([x, y]) => x <= a && a <= y)?.[2] || ''; }
for (const [f, l] of Object.entries(STYLES)) { let s = fs.readFileSync(RACINE + '/' + f, 'utf8'); for (const [a, b] of l) { if (!s.includes(a)) throw new Error(f + ' : ' + a); s = s.replaceAll(a, b); } fs.writeFileSync(SORTIE + '/' + f.replace(/^web\//, ''), s); }
for (const x of ['guide.md']) { const e = RACINE + '/langues/en-' + x; if (fs.existsSync(e)) fs.copyFileSync(e, SORTIE + '/' + x); }
console.log(`anglais : ${n} textes, ${manque.length} sans traduction, ${Object.keys(D).filter(k => !vus.has(k)).length} inutilisés`);
if (process.argv.includes('--manque')) for (const [f, t] of manque) console.log(f + ' | ' + t.slice(0, 160).replace(/\n/g, '⏎'));
if (process.argv.includes('--inutile')) for (const k of Object.keys(D)) if (!vus.has(k)) console.log('- ' + k.slice(0, 100));
