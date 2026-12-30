// Prépare llama.cpp pour Android : prend les versions officielles, vérifie leur empreinte, enlève les symboles de débogage.
// « snapdragon » : puce NPU Hexagon et carte graphique Adreno. « generique » : le processeur de tous les autres téléphones, avec la variante qui va le mieux.
import { execFileSync } from 'child_process'; import { createHash } from 'crypto'; import fs from 'fs'; import path from 'path';
export const VERSION = 'b13566';
const U = `https://github.com/ggml-org/llama.cpp/releases/download/${VERSION}/`, JEUX = {
  snapdragon: { f: `llama-${VERSION}-bin-android-arm64-snapdragon.tar.gz`, s: '17a67c8356bd4e5079b491d7c945f4078ec8d28d3adc149fd028744e82e978ac' },
  generique: { f: `llama-${VERSION}-bin-android-arm64.tar.gz`, s: 'ffe040a8561a61fdb3dc049698e3e97a9e443e7e35cf5a2650166073eebcbfa2' } };
const UTILE = /^(libllama-server-impl|libllama-common|libllama|libmtmd|libggml|libggml-base|libggml-cpu|libggml-cpu-android_[\w.]+|libggml-rpc|libggml-opencl|libggml-hexagon|libggml-htp-v\d+|libadreno-opencl-kernels)\.so$/;
// ne garde que ce qui est chargé en mémoire, avec des en-têtes de section propres : le chargeur d'Android les exige
export function degraisse(b) {
  if (b.readUInt32BE(0) !== 0x7f454c46 || b[4] !== 2) return b; const so = Number(b.readBigUInt64LE(40)), n = b.readUInt16LE(60), x = b.readUInt16LE(62), T = i => b.subarray(so + i * 64, so + i * 64 + 64), nom = T(x), no = Number(nom.readBigUInt64LE(24)), lis = i => { let a = no + T(i).readUInt32LE(0), z = a; while (b[z]) z++; return b.toString('latin1', a, z); };
  const garde = []; for (let i = 0; i < n; i++) if (i === 0 || Number(T(i).readBigUInt64LE(8)) & 2) { if (i !== garde.length) throw new Error('sections mélangées'); garde.push(i); }
  let fin = 0; for (const i of garde) if (i && T(i).readUInt32LE(4) !== 8) fin = Math.max(fin, Number(T(i).readBigUInt64LE(24)) + Number(T(i).readBigUInt64LE(32))); const po = Number(b.readBigUInt64LE(32)), pn = b.readUInt16LE(56); for (let i = 0; i < pn; i++) fin = Math.max(fin, Number(b.readBigUInt64LE(po + i * 56 + 8)) + Number(b.readBigUInt64LE(po + i * 56 + 32)));
  const noms = [Buffer.from([0])]; let l = 1; const tetes = garde.map(i => { const t = Buffer.from(T(i)); if (!i) return t; const m = Buffer.from(lis(i) + '\0', 'latin1'); t.writeUInt32LE(l, 0); l += m.length; noms.push(m); return t; }), m = Buffer.from('.shstrtab\0'), t = Buffer.alloc(64); t.writeUInt32LE(l, 0); noms.push(m); const table = Buffer.concat(noms);
  t.writeUInt32LE(3, 4); t.writeBigUInt64LE(BigInt(fin), 24); t.writeBigUInt64LE(BigInt(table.length), 32); t.writeBigUInt64LE(1n, 48); tetes.push(t); const bourre = Buffer.alloc((8 - (fin + table.length) % 8) % 8), r = Buffer.concat([b.subarray(0, fin), table, bourre, ...tetes]); r.writeBigUInt64LE(BigInt(fin + table.length + bourre.length), 40); r.writeUInt16LE(tetes.length, 60); r.writeUInt16LE(tetes.length - 1, 62); return r; }

/** Range tout dans T/lib (ce qu'Android installe à part) et T/assets/moteur (déballé au premier usage). */
export async function prepare(O, T) {
  const D = path.join(O, 'llama-android'), B = path.join(D, 'pret-' + VERSION); fs.mkdirSync(D, { recursive: true });
  if (!fs.existsSync(path.join(B, 'fini'))) { fs.rmSync(B, { recursive: true, force: true });
    for (const [k, j] of Object.entries(JEUX)) { const z = path.join(D, j.f); if (!fs.existsSync(z)) { console.log('je prends', j.f); const r = await fetch(U + j.f); if (!r.ok) throw new Error('téléchargement : ' + r.status); fs.writeFileSync(z, Buffer.from(await r.arrayBuffer())); } if (createHash('sha256').update(fs.readFileSync(z)).digest('hex') !== j.s) throw new Error('empreinte inattendue : ' + j.f);
      const X = path.join(D, 'x-' + k); fs.rmSync(X, { recursive: true, force: true }); fs.mkdirSync(X); execFileSync(path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe'), ['-xf', z, '-C', X]); const lib = path.join(B, k === 'snapdragon' ? 'lib/arm64-v8a' : 'assets/moteur'), exe = path.join(B, 'lib/arm64-v8a'); fs.mkdirSync(lib, { recursive: true }); fs.mkdirSync(exe, { recursive: true });
      for (const f of fs.readdirSync(X, { recursive: true })) { const n = path.basename(f), p = path.join(X, f); if (UTILE.test(n)) fs.writeFileSync(path.join(lib, n), degraisse(fs.readFileSync(p))); else if (n === 'llama-server') fs.writeFileSync(path.join(exe, k === 'snapdragon' ? 'libreina_puces.so' : 'libreina_cpu.so'), degraisse(fs.readFileSync(p))); else if (/^LICENSE/.test(n)) { fs.mkdirSync(path.join(B, 'assets/licences'), { recursive: true }); fs.copyFileSync(p, path.join(B, 'assets/licences', /adreno/i.test(n) ? 'adreno-opencl-kernels.txt' : 'llama.cpp.txt')); } }
      fs.rmSync(X, { recursive: true, force: true }); }
    fs.writeFileSync(path.join(B, 'assets/moteur/liste.txt'), fs.readdirSync(path.join(B, 'assets/moteur')).filter(f => f.endsWith('.so')).join('\n')); // un dossier 32 bits vide : les vieux téléphones acceptent quand même l'application, sans modèle local
    fs.mkdirSync(path.join(B, 'lib/armeabi-v7a'), { recursive: true }); fs.writeFileSync(path.join(B, 'lib/armeabi-v7a/librien.so'), 'rien'); fs.writeFileSync(path.join(B, 'fini'), ''); }
  fs.cpSync(path.join(B, 'lib'), path.join(T, 'lib'), { recursive: true }); fs.cpSync(path.join(B, 'assets'), path.join(T, 'assets'), { recursive: true }); }
