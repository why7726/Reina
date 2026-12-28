// Sa voix (file de phrases, lèvres), et l'oreille : micro, détection de parole, transcription locale.
let ctx; export const contexte = () => { ctx ??= new AudioContext(); if (ctx.state === 'suspended') ctx.resume(); return ctx; };
// en appel sur un téléphone, le son doit être rouvert une fois le micro ouvert, sinon Android le joue tout bas
export const rouvre = () => { const v = ctx; ctx = null; v?.close().catch(() => {}); return contexte(); };
const niv = (an, b) => { an.getFloatTimeDomainData(b); let s = 0; for (const v of b) s += v * v; return Math.sqrt(s / b.length); };

export class Voix {
  constructor() { this.file = []; this.vol = 1; this.debit = 1; this.b = new Float32Array(1024); this.debut = () => {}; this.finie = () => {}; this.niveau = 0; }
  prepare() { const c = contexte(); if (this.g?.context !== c) { this.g = c.createGain(); this.an = c.createAnalyser(); this.an.fftSize = 1024; this.g.connect(this.an); if (this.fort) { const k = c.createDynamicsCompressor(), g = c.createGain(); g.gain.value = 1.7; this.an.connect(k); k.connect(g); g.connect(c.destination); } else this.an.connect(c.destination); } this.g.gain.value = this.vol * (this.bas ? .12 : 1); return c; }
  // il parle en même temps qu'elle : elle baisse d'un ton, et ne se tait que s'il a vraiment dit quelque chose
  baisse(oui) { this.bas = oui; if (this.g) this.g.gain.setTargetAtTime(this.vol * (oui ? .12 : 1), this.g.context.currentTime, .05); }
  async ajoute(p) { const c = this.prepare(), g = this.gen; if (p.flux) { p.bouts = []; this.fl = p; } if (p.son) try { p.tampon = c.decodeAudioData(Uint8Array.from(atob(p.son), x => x.charCodeAt(0)).buffer); } catch {} if (g !== this.gen) return; this.file.push(p); if (!this.joue) this.suivante(); }
  gen = 0;
  // une phrase qui arrive en morceaux : chaque bout est posé juste après le précédent
  bout(m) { const p = this.fl; if (!p || p.n !== m.n) return; if (m.fin) p.fini = true; else { const o = Uint8Array.from(atob(m.x), x => x.charCodeAt(0)), e = new Int16Array(o.buffer), t = contexte().createBuffer(1, e.length, 24000), d = t.getChannelData(0); for (let i = 0; i < e.length; i++) d[i] = e[i] / 32768; p.bouts.push(t); } if (p.va) this.pose(p); }
  pose(p) { const g = this.gen, c = contexte(); while (p.bouts.length) { const t = p.bouts.shift(), s = c.createBufferSource(); s.buffer = t; s.playbackRate.value = this.debit; s.connect(this.g); p.quand = Math.max(p.quand || 0, c.currentTime + (p.quand > c.currentTime ? 0 : .09)); s.start(p.quand); p.quand += t.duration / this.debit; p.reste = (p.reste || 0) + 1; this.ss.add(s); s.onended = () => { this.ss.delete(s); p.reste--; if (g === this.gen) this.clot(p); }; } this.clot(p); }
  clot(p) { if (p.fini && !p.bouts.length && !p.reste && !p.clos) { p.clos = true; this.suivante(); } }
  ss = new Set();
  async suivante() { const g = this.gen, p = this.file.shift(); if (!p) { this.joue = false; if (!this.close) this.vide?.(); if (this.close) { this.close = false; this.finie(); } return; } this.joue = true; let t; try { t = await p.tampon; } catch {} if (g !== this.gen) return;
    if (!p.souffle) this.debut(p); if (p.flux) { p.va = true; return this.pose(p); } if (!t) { this.min = setTimeout(() => g === this.gen && this.suivante(), Math.min(4000, 500 + p.texte.length * 45)); return; }
    const s = this.s = contexte().createBufferSource(); s.buffer = t; s.playbackRate.value = this.debit; s.connect(this.g); s.onended = () => g === this.gen && this.suivante(); s.start(); }
  termine() { if (this.joue || this.file.length) this.close = true; else this.finie(); }
  tais() { this.gen++; this.bas = false; clearTimeout(this.min); this.file = []; this.close = false; this.fl = null; for (const s of this.ss) try { s.stop(); } catch {} this.ss.clear(); try { this.s?.stop(); } catch {} this.joue = false; }
  get parle() { return !!this.joue; }
  leve(dt) { const n = this.an && this.joue ? Math.min(1, niv(this.an, this.b) * 5.5) : 0; this.niveau += (n - this.niveau) * (1 - Math.exp(-dt * (n > this.niveau ? 30 : 14))); return this.niveau; }
}

export class Oreille { // tranches de 30 ms ; une phrase commence quand la voix dépasse le bruit ambiant et finit après un silence
  constructor(o) { Object.assign(this, o); this.bruit = .004; this.niveau = 0; this.muet = false; this.raz(); }
  raz() { this.avant = []; this.dit = []; this.oui = 0; this.non = 0; this.en = false; this.tot = null; }
  async ouvre(id) {
    if (this.flux) return; if (!navigator.mediaDevices) throw new Error('Ton navigateur coupe le micro sur une adresse sans https. Utilise l’application du téléphone pour me parler.'); this.flux = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, ...(id ? { deviceId: { ideal: id } } : {}) } });
    const c = this.neuf ? rouvre() : contexte(); if (this.mod !== c) { await c.audioWorklet.addModule('/js/prise.js'); this.mod = c; } if (!this.flux) return;
    this.src = c.createMediaStreamSource(this.flux); this.n = new AudioWorkletNode(c, 'prise', { numberOfOutputs: 0 }); this.n.port.onmessage = e => this.tranche(e.data); this.src.connect(this.n); }
  ferme() { this.flux?.getTracks().forEach(t => t.stop()); this.src?.disconnect(); this.n?.disconnect(); if (this.n) this.n.port.onmessage = null; this.flux = this.src = this.n = null; this.niveau = 0; this.raz(); }
  tranche(d) {
    let s = 0; for (const v of d) s += v * v; const n = Math.sqrt(s / d.length) / 32768; this.niveau += (Math.min(1, n * 9) - this.niveau) * .35; if (this.muet) return this.raz();
    if (this.manuel) { this.dit.push(d); return; }
    const elle = this.elleParle(), seuil = Math.max(this.bruit * (3.6 - 1.8 * this.sensibilite()), .013 - .009 * this.sensibilite()) * (elle ? 2.6 : 1); if (elle && !this.coupe()) return this.raz(); const voix = n > seuil; if (!this.en) this.bruit += (Math.min(n, .03) - this.bruit) * (n < this.bruit ? .1 : .006);
    if (!this.en) { this.avant.push(d); if (this.avant.length > 14) this.avant.shift(); this.oui = voix ? this.oui + 1 : Math.max(0, this.oui - 1); if (this.oui > (elle ? 10 : 4)) { this.en = true; this.non = 0; this.dit = this.avant; this.avant = []; this.commence(); } return; }
    this.dit.push(d); this.non = voix ? 0 : this.non + 1; if (voix) this.tot = null; else if (this.non === 10 && this.dit.length < 600) { this.tot = Oreille.ecrit([...this.dit]); this.tot.catch(() => {}); } // elle commence à comprendre dès la première pause
    if (this.non * 30 > this.silence() || this.dit.length > 1300) { const l = this.dit, t = this.tot; this.raz(); this.phrase(l, t); } }
  prend() { const l = this.dit; this.raz(); return l; }
  static async ecrit(l) { const n = l.reduce((a, x) => a + x.length, 0), b = new Int16Array(n); let i = 0; for (const x of l) { b.set(x, i); i += x.length; } const r = await fetch('/api/entend', { method: 'POST', body: b.buffer }); const j = await r.json(); if (!r.ok) throw new Error(j.erreur); return (j.texte || '').trim(); }
}

let sons = true; export const metSons = v => { sons = v; };
export function tic(f = 880, d = .06, v = .035, vers = f) { if (!sons || !ctx || ctx.state !== 'running') return; const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime; o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(vers, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + d); }
