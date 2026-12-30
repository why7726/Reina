// Transcription locale : un petit programme Python gardé ouvert, le son ne quitte pas le PC.
const { spawn } = require('child_process'), fs = require('fs'), path = require('path');
// sous Linux, les bibliothèques NVIDIA installées avec la dictée doivent être annoncées avant de lancer Python
const nvidia = py => { if (process.platform === 'win32' || process.env.REINA_BOITE) return {}; const l = []; try { const L = path.join(path.dirname(py), '../lib'); for (const v of fs.readdirSync(L)) { const N = path.join(L, v, 'site-packages', 'nvidia'); if (fs.existsSync(N)) for (const x of fs.readdirSync(N)) { const d = path.join(N, x, 'lib'); if (fs.existsSync(d)) l.push(d); } } } catch {} return l.length ? { LD_LIBRARY_PATH: [...l, process.env.LD_LIBRARY_PATH].filter(Boolean).join(':') } : {}; };
class Oreille {
  constructor(d, log, installe) { this.d = d; this.log = log; this.installe = installe; this.att = []; }
  // la dictée est un ajout : le Python installé par Reina, ou celui posé à côté du programme
  get python() { const p = path.join(this.d, process.platform === 'win32' ? 'oreille-env/Scripts/python.exe' : 'oreille-env/bin/python'); return process.env.REINA_PYTHON || this.installe?.python || (fs.existsSync(p) ? p : ''); }
  demarre(modele = 'turbo') {
    if (this.p && this.modele === modele) return; this.arrete(); this.modele = modele; const py = this.python; if (!py) return;
    const p = this.p = spawn(py, ['-u', path.join(this.d, 'oreille.py'), modele], { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true, env: { ...process.env, PYTHONIOENCODING: 'utf-8', REINA_LANGUE: require('./langue').l, ...(process.env.REINA_BOITE ? {} : { HF_HUB_OFFLINE: '1' }), ...nvidia(py), ...(py === this.installe?.python ? { HF_HOME: path.join(path.dirname(py), '../../hf') } : {}) } }); let b = '', err = '';
    p.stdout.setEncoding('utf8'); p.stdout.on('data', x => { b += x; let i; while ((i = b.indexOf('\n')) >= 0) { const l = b.slice(0, i); b = b.slice(i + 1); let j; try { j = JSON.parse(l); } catch { continue; } if (j.pret) this.log(`oreille prête (${j.ou}, ${j.pret} s)`); else this.att.shift()?.k(j); } });
    p.stderr.on('data', x => { err = (err + x).slice(-400); }); p.stdin.on('error', () => {});
    const mort = c => { if (this.p !== p) return; this.p = null; this.log('oreille arrêtée ' + c + ' ' + err); for (const a of this.att.splice(0)) a.non(new Error('la transcription s’est arrêtée')); }; p.on('exit', mort); p.on('error', e => mort(e.message));
  }
  ecrit(pcm, modele) { // son brut 16 kHz, 16 bits, mono
    if (!this.python) throw Object.assign(new Error('Il lui manque la dictée pour t’entendre. Installe-la dans Réglages, Appel.'), { code: 'dictee' }); if (pcm.length < 6400) return { texte: '' }; this.vu = Date.now(); this.demarre(modele); return new Promise((k, non) => { const t = Date.now(); this.att.push({ k: j => { this.log(`entendu en ${Date.now() - t} ms (${(pcm.length / 32000).toFixed(1)} s de son)`); k(j); }, non }); const n = Buffer.alloc(4); n.writeUInt32LE(pcm.length); this.p.stdin.write(n); this.p.stdin.write(pcm); }); }
  arrete() { const p = this.p; this.p = null; for (const a of this.att.splice(0)) a.non(new Error('oreille arrêtée')); p?.kill(); }
}
module.exports = { Oreille };
