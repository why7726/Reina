// Voix fish.audio. Seul le texte qu'elle prononce part sur internet.
const TON = { contente: '[happy]', taquine: '[playful]', boudeuse: '[pouting]', genee: '[embarrassed]', fachee: '[angry]', triste: '[sad]', surprise: '[surprised]', neutre: '' };
const fs = require('fs'), path = require('path');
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
      const b = { text: `${TON[humeur] || ''} ${texte}`.trim(), format: 'mp3', latency: 'balanced', language: 'fr' };
      if (this.c.id) b.reference_id = this.c.id;
      const r = await fetch('https://api.fish.audio/v1/tts', { method: 'POST', headers: { Authorization: 'Bearer ' + this.cle, 'Content-Type': 'application/json', model: this.c.modele }, body: JSON.stringify(b), signal: AbortSignal.timeout(15000) });
      if (!r.ok) { this.log('fish.audio ' + r.status + ' ' + (await r.text()).slice(0, 200)); if (r.status !== 429) this.pause = Date.now() + 60000; return null; }
      const son = Buffer.from(await r.arrayBuffer()); this.compte?.(b.text.length, son.length); return son.toString('base64');
    } catch (e) { this.log('fish.audio : ' + e.message); return null; }
  }
}
module.exports = { Voix };
