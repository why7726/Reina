// Voix fish.audio. Seul le texte qu'elle prononce part sur internet.
const TON = { contente: '[happy]', taquine: '[playful]', boudeuse: '[pouting]', genee: '[embarrassed]', fachee: '[angry]', triste: '[sad]', surprise: '[surprised]', neutre: '' };
const LG = 'fr', fs = require('fs'), path = require('path');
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
  async dit(texte, humeur) {
    await (this.choix ??= this.choisit());
    if (!this.cle || Date.now() < this.pause || this.bloque?.()) return null;
    try {
      const b = { text: `${TON[humeur] || ''} ${texte}`.trim(), format: 'mp3', latency: 'balanced', language: LG };
      if (this.c.id) b.reference_id = this.c.id;
      const r = await fetch('https://api.fish.audio/v1/tts', { method: 'POST', headers: { Authorization: 'Bearer ' + this.cle, 'Content-Type': 'application/json', model: this.c.modele }, body: JSON.stringify(b), signal: AbortSignal.timeout(15000) });
      if (!r.ok) { this.log('fish.audio ' + r.status + ' ' + (await r.text()).slice(0, 200)); if (r.status !== 429) this.pause = Date.now() + 60000; return null; }
      const son = Buffer.from(await r.arrayBuffer()); this.compte?.(b.text.length, son.length); return son.toString('base64');
    } catch (e) { this.log('fish.audio : ' + e.message); return null; }
  }
  // en appel : le son est joué au fur et à mesure qu'il arrive, sans attendre la fin de la phrase. morceau(b) reçoit du PCM 16 bits, 24 kHz
  async coule(texte, humeur, morceau, signal) {
    await (this.choix ??= this.choisit()); if (!this.cle || Date.now() < this.pause || this.bloque?.()) return false; let n = 0; const b = { text: `${TON[humeur] || ''} ${texte}`.trim(), format: 'pcm', sample_rate: 24000, latency: 'low', language: LG, ...(this.c.id ? { reference_id: this.c.id } : {}) };
    try {
      const r = await fetch('https://api.fish.audio/v1/tts', { method: 'POST', headers: { Authorization: 'Bearer ' + this.cle, 'Content-Type': 'application/json', model: this.c.modele }, body: JSON.stringify(b), signal: AbortSignal.any([signal, AbortSignal.timeout(30000)]) });
      if (!r.ok) { this.log('fish.audio ' + r.status + ' ' + (await r.text()).slice(0, 200)); if (r.status !== 429) this.pause = Date.now() + 60000; return false; }
      let reste = Buffer.alloc(0); for await (const x of r.body) { n += x.length; const t = Buffer.concat([reste, x]), pair = t.length & ~1; reste = t.subarray(pair); if (pair) morceau(t.subarray(0, pair)); }
    } catch (e) { if (!signal.aborted) this.log('fish.audio : ' + e.message); } finally { if (n) this.compte?.(b.text.length, n / 3 | 0); } return n > 0;
  }
  // de petits mots à elle, gardés sur le disque : ils partent aussitôt, le temps que la vraie réponse arrive
  async souffles(d) {
    await (this.choix ??= this.choisit()); if (!this.cle) return []; const z = path.join(d, 'souffles', String(this.c.id || 'voix').replace(/[^\w-]/g, '')), l = [], mots = ['[breath] Alors…', '[thinking] Hmm, attends…', 'Ah, euh…', '[casual] Oh, bah…', 'Bah, euh…', '[thinking] Euh, voyons…']; fs.mkdirSync(z, { recursive: true });
    for (let i = 0; i < mots.length; i++) { const f = path.join(z, mots[i].replace(/[^\p{L}]/gu, '') + '.mp3'); let s; try { s = fs.readFileSync(f).toString('base64'); } catch { s = await this.dit(mots[i], 'neutre'); if (s) fs.writeFileSync(f, Buffer.from(s, 'base64')); } if (s) l.push(s); } return l;
  }
}
module.exports = { Voix };
