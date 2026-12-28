import fs from 'node:fs'; import { FICHIERS, RACINE, segments, lisible } from './outil.mjs';
let n = 0, c = 0; const o = {}; for (const f of FICHIERS) { const s = fs.readFileSync(RACINE + '/' + f, 'utf8'); const l = [...new Set(segments(f, s).map(([a, b]) => s.slice(a, b).trim()).filter(lisible))]; o[f] = l; n += l.length; const k = l.join('').length; c += k; console.log(f, l.length, k); }
fs.writeFileSync(process.argv[2], JSON.stringify(o, null, 1)); console.log(n, c);
