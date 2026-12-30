// Voix fish.audio. Seul le texte qu'elle prononce part sur internet.
const TON = { contente: '[happy]', taquine: '[playful]', boudeuse: '[pouting]', genee: '[embarrassed]', fachee: '[angry]', triste: '[sad]', surprise: '[surprised]', neutre: '' };
const BEAU = 's3-pro-free', VITE = 's2.1-pro-free', // le premier joue mieux, mais sa file gratuite est parfois très longue
  LG = 'fr', fs = require('fs'), path = require('path');
class Voix {
  constructor(cfg, cle, log, o = {}) { this.c = { ...cfg.voix }; Object.assign(this, o); if (cle !== undefined) this.cle = cle; this.log = log; this.pause = 0; }
  // sans voix choisie, on en prend une française créée de toutes pièces (pas la copie d'une vraie personne) et on la garde
  async choisit() {
    this.usine ??= this.c.id || ''; this.c.id = this.voulue?.() || this.usine; if (this.c.id || !this.cle) return;
    const f = path.join(this.d || __dirname, 'voix-choisie.txt'); try { this.c.id = fs.readFileSync(f, 'utf8').trim(); if (this.c.id) return; } catch {}
    for (const q of ['title=female&source=voice_design', 'source=voice_design', 'licensed=true&title=female', 'licensed=true']) try {
      const r = await fetch(`https://api.fish.audio/model?language=fr&page_size=10&${q}`, { headers: { Authorization: 'Bearer ' + this.cle }, signal: AbortSignal.timeout(10000) });
      const m = r.ok && (await r.json()).items?.[0]; if (m) { this.c.id = m._id; fs.writeFileSync(f, m._id); this.log('voix choisie : ' + m.title); return; }
    } catch (e) { this.log('voix : ' + e.message); }
    this.log('aucune voix trouvée : en choisir une dans les réglages');
  }
  // deux modèles gratuits, la même voix : si le premier fait attendre, le second part aussi, et le plus rapide gagne. Jamais un modèle payant
  async *flux(corps, signal, max, l, patience) {
    const essais = [], rate = []; let fini = false, reveil; const lance = m => { const ab = new AbortController(), e = { m, ab }; essais.push(e); e.p = (async () => {
      const r = await fetch('https://api.fish.audio/v1/tts', { method: 'POST', headers: { Authorization: 'Bearer ' + this.cle, 'Content-Type': 'application/json', model: m }, body: JSON.stringify(corps), signal: AbortSignal.any([ab.signal, AbortSignal.timeout(max), ...(signal ? [signal] : [])]) });
      if (!r.ok) { const x = (await r.text()).slice(0, 200); throw Object.assign(new Error(`fish.audio ${m} ${r.status} ${x}`), { code: r.status }); } const it = r.body[Symbol.asyncIterator](), un = await it.next(); return { e, it, un }; })(); return e.p; };
    const second = new Promise(k => { reveil = k; }), t = setTimeout(() => reveil(), patience); try {
      const a = lance(l[0]).catch(x => { rate.push(x); reveil(); throw x; }), b = l[1] ? second.then(() => { if (fini) throw new Error('inutile'); return lance(l[1]); }).catch(x => { rate.push(x); throw x; }) : a;
      let g; try { g = await Promise.any([a, b]); } catch { throw rate.find(x => x.code && x.code !== 429) || rate[0]; } fini = true; if (g.e.m !== l[0]) { if (l[0] === BEAU) this.beau = false; this.log(`voix : ${l[0]} fait attendre, ${g.e.m} prend la suite`); } for (const e of essais) if (e !== g.e) e.ab.abort();
      for (let x = g.un; !x.done; x = await g.it.next()) yield x.value;
    } finally { fini = true; clearTimeout(t); reveil(); for (const e of essais) { e.p.catch(() => {}); e.ab.abort(); } }
  }
  // pendant un appel, on regarde de temps en temps si la belle voix est redevenue rapide
  async guette() {
    if (this.sonde || this.beau || !this.cle || Date.now() < this.pause || this.bloque?.() || Date.now() - (this.vu || 0) < 45000) return; this.sonde = true; await (this.choix ??= this.choisit()); const t0 = Date.now();
    try { const r = await fetch('https://api.fish.audio/v1/tts', { method: 'POST', headers: { Authorization: 'Bearer ' + this.cle, 'Content-Type': 'application/json', model: BEAU }, body: JSON.stringify({ text: 'Oui.', format: 'mp3', ...(this.c.id ? { reference_id: this.c.id } : {}) }), signal: AbortSignal.timeout(2500) }); if (r.ok) { await r.body.getReader().read(); this.beau = Date.now() - t0 < 2000; if (this.beau) this.log('voix : ' + BEAU + ' est rapide, on la prend'); } } catch {} finally { this.vu = Date.now(); this.sonde = false; }
  }
  rate(e) { this.log(e.code ? e.message : 'fish.audio : ' + e.message); if (e.code >= 400 && e.code !== 429) this.pause = Date.now() + 60000; }
  async dit(texte, humeur) {
    await (this.choix ??= this.choisit());
    if (!this.cle || Date.now() < this.pause || this.bloque?.()) return null;
    try {
      const b = { text: `${TON[humeur] || ''} ${texte}`.trim(), format: 'mp3', latency: 'balanced', language: LG };
      if (this.c.id) b.reference_id = this.c.id;
      const l = []; for await (const x of this.flux(b, null, 150000, this.seule?.() ? [BEAU] : [BEAU, VITE], 8000)) l.push(x); const son = Buffer.concat(l); this.compte?.(b.text.length, son.length); return son.toString('base64');
    } catch (e) { this.rate(e); return null; }
  }
  // en appel : le son est joué au fur et à mesure qu'il arrive, sans attendre la fin de la phrase. morceau(b) reçoit du PCM 16 bits, 24 kHz
  async coule(texte, humeur, morceau, signal, belle = this.beau) {
    await (this.choix ??= this.choisit()); if (!this.cle || Date.now() < this.pause || this.bloque?.()) return false; let n = 0; const b = { text: `${TON[humeur] || ''} ${texte}`.trim(), format: 'pcm', sample_rate: 24000, latency: 'low', language: LG, ...(this.c.id ? { reference_id: this.c.id } : {}) };
    try {
      let reste = Buffer.alloc(0); for await (const x of this.flux(b, signal, 150000, belle === 'seule' ? [BEAU] : belle ? [BEAU, VITE] : [VITE, BEAU], 2500)) { n += x.length; const t = Buffer.concat([reste, x]), pair = t.length & ~1; reste = t.subarray(pair); if (pair) morceau(t.subarray(0, pair)); }
    } catch (e) { if (!signal.aborted) this.rate(e); } finally { if (n) this.compte?.(b.text.length, n / 3 | 0); } return n > 0;
  }
  // de petits mots à elle, gardés sur le disque : ils partent aussitôt, le temps que la vraie réponse arrive
  async souffles(d) {
    await (this.choix ??= this.choisit()); if (!this.cle) return []; const z = path.join(d, 'souffles', String(this.c.id || 'voix').replace(/[^\w-]/g, '')), l = [], mots = ['[breath] Alors…', '[thinking] Hmm, attends…', 'Ah, euh…', '[casual] Oh, bah…', 'Bah, euh…', '[thinking] Euh, voyons…']; fs.mkdirSync(z, { recursive: true });
    for (let i = 0; i < mots.length; i++) { const f = path.join(z, mots[i].replace(/[^\p{L}]/gu, '') + '.mp3'); let s; try { s = fs.readFileSync(f).toString('base64'); } catch { s = await this.dit(mots[i], 'neutre'); if (s) fs.writeFileSync(f, Buffer.from(s, 'base64')); } if (s) l.push(s); } return l;
  }
}
module.exports = { Voix };
