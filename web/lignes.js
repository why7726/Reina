// Dessiner en ligne, avec la clé de l'utilisateur : Google, Black Forest Labs, OpenAI ou OpenRouter. Seule la description part, jamais la discussion.
const fs = require('fs'), path = require('path'), { randomUUID } = require('crypto');
const SERVICES = {
  gemini: { nom: 'Nano Banana', par: 'Google', base: 'https://generativelanguage.googleapis.com/v1beta', cles: 'https://aistudio.google.com/apikey', cerveau: 'Gemini', voulu: [/^gemini-nano-banana-[\d.]+$/, /flash-image$/], tete: c => ({ 'x-goog-api-key': c }) },
  flux: { nom: 'Flux', par: 'Black Forest Labs', base: 'https://api.bfl.ai/v1', cles: 'https://dashboard.bfl.ai', voulu: [/^flux-3\.1-image$/], tete: c => ({ 'x-key': c }) },
  gpt: { nom: 'GPT Image', par: 'OpenAI', base: 'https://api.openai.com/v1', cles: 'https://platform.openai.com/api-keys', cerveau: 'ChatGPT', voulu: [/^gpt-image-[\d.]+-flare$/, /^gpt-image/], tete: c => ({ Authorization: 'Bearer ' + c }) },
  openrouter: { nom: 'OpenRouter', par: 'Des dizaines de modèles d’image, une seule clé', base: 'https://openrouter.ai/api/v1', cles: 'https://openrouter.ai/settings/keys', cerveau: 'OpenRouter', voulu: [/^google\/gemini-nano-banana-3$/, /^google\/gemini-nano-banana-/, /flux/], tete: c => ({ Authorization: 'Bearer ' + c }) },
};
const FLUX = [['flux-3.1-image', 'FLUX 3.1'], ['flux-3-image', 'FLUX 3'], ['flux-3-image-klein', 'FLUX 3 Klein'], ['flux-2-max', 'FLUX.2 Max'], ['flux-2-pro', 'FLUX.2 Pro'], ['flux-2-flex', 'FLUX.2 Flex'], ['flux-2-klein-9b', 'FLUX.2 Klein 9B'], ['flux-2-klein-4b', 'FLUX.2 Klein 4B']];
const RATIO = { carre: '1:1', portrait: '2:3', paysage: '3:2', story: '9:16', fond: '16:9' }, TAILLE = { carre: [1024, 1024], portrait: [832, 1248], paysage: [1248, 832], story: [768, 1344], fond: [1344, 768] };
const dort = ms => new Promise(r => setTimeout(r, ms)), json = t => { try { const j = JSON.parse(t); return Array.isArray(j) ? j[0] : j; } catch { return {}; } };
const trouve = (o, f) => { if (!o || typeof o !== 'object') return; if (f(o)) return o; for (const v of Object.values(o)) { const r = trouve(v, f); if (r) return r; } };

class Lignes {
  constructor(images, cerveaux) { Object.assign(this, { im: images, cv: cerveaux, vus: {} }); this.bases = process.env.REINA_ESSAI_IMAGES ? JSON.parse(process.env.REINA_ESSAI_IMAGES) : {}; } // bases : seulement pour les essais
  base(q) { return this.bases[q] || SERVICES[q].base; }
  existe(q) { if (!Object.hasOwn(SERVICES, q)) throw new Error('Service inconnu.'); return SERVICES[q]; }
  modele(q) { return this.im.c.enLigne?.[q] || null; }
  // celui qui dessine en ce moment, ou rien si c'est le PC
  actif() { const q = this.im.c.par, L = Object.hasOwn(SERVICES, q || '') && SERVICES[q], m = L && this.modele(q); return m && this.cv.x.cles[q] ? { q, modele: m.id, nom: m.nom || m.id, service: L.nom } : null; }
  jour() { const d = new Date().toLocaleDateString('sv'); return this.im.c.jour?.d === d ? this.im.c.jour : this.im.c.jour = { d, n: 0 }; }
  limite() { return this.im.c.limite ?? 20; }
  etat() { return { par: this.actif()?.q || 'pc', chiffre: !!this.im.bureau.chiffre, limite: this.limite(), faits: this.jour().n, services: Object.entries(SERVICES).map(([q, L]) => ({ q, nom: L.nom, par: L.par, cles: L.cles, cerveau: L.cerveau || '', cle: !!this.cv.x.cles[q], modele: this.modele(q) })) }; }

  async _va(q, u, o = {}, cle = this.cv.cle(q)) {
    const L = SERVICES[q]; let r; try { r = await fetch(/^https?:/.test(u) ? u : this.base(q) + u, { method: o.corps ? 'POST' : 'GET', redirect: 'error', headers: { ...L.tete(cle), ...(o.corps ? { 'Content-Type': 'application/json' } : {}), ...o.tetes }, body: o.corps && JSON.stringify(o.corps), signal: AbortSignal.any([AbortSignal.timeout(o.max || 20000), ...(o.signal ? [o.signal] : [])]) }); }
    catch (e) { if (o.signal?.aborted) throw new Error('arrêté'); throw new Error(e.name === 'TimeoutError' && o.corps ? `${L.nom} met trop de temps à répondre.` : `${L.nom} ne répond pas. Vérifie la connexion internet.`); }
    if (!r.ok) throw this.souci(q, r.status, (await r.text().catch(() => '')).replaceAll(cle, '•••••')); return r.json(); }
  souci(q, code, brut) {
    const n = SERVICES[q].nom, j = json(brut), x = j?.error?.message || j?.message || j?.detail || brut || '', d = this.cv.masque(typeof x === 'string' ? x : JSON.stringify(x)).replace(/\s+/g, ' ').slice(0, 220); this.im.log(`${n} : ${code} ${d}`);
    return new Error(/verif(y|ied)/i.test(d) && /organi/i.test(d) ? `${n} demande de vérifier ton compte sur leur site avant de dessiner.` : code === 401 || code === 403 || /api.?key/i.test(d) ? `${n} refuse la clé. Vérifie-la dans Réglages, Ses dessins.` : code === 402 || /credit|billing|insufficient.?quota|free_tier|limit: 0/i.test(d) ? `${n} demande un compte avec du crédit pour dessiner.` : code === 429 ? `${n} demande de ralentir. Réessaie dans un instant.` : /moderat|safety|policy|prohibited/i.test(d) ? `${n} a refusé cette image, à cause de ses règles.` : code === 404 ? `Ce modèle n’est plus disponible chez ${n}. Choisis-en un autre dans Réglages, Ses dessins.` : code >= 500 ? `${n} a un souci de son côté. Réessaie dans un instant.` : `${n} n’a pas accepté la demande : ${d || code}`); }

  async modeles(q, cle = this.cv.cle(q)) {
    this.existe(q); if (!cle) throw new Error('Il manque la clé.'); if (this.vus[q]?.quand > Date.now() - 36e5) return this.vus[q].l; let l;
    if (q === 'flux') { await this._va(q, '/credits', {}, cle); l = FLUX.map(([id, nom]) => ({ id, nom })); }
    else if (q === 'gemini') l = ((await this._va(q, '/models?pageSize=1000', {}, cle)).models || []).map(m => ({ id: String(m.name).replace(/^models\//, ''), nom: m.displayName || '', voie: (m.supportedGenerationMethods || []).includes('generateContent') ? 'contenu' : 'interaction' })).filter(m => /^gemini-.*(image|nano-banana)/.test(m.id) && !/live|embed/.test(m.id));
    else if (q === 'gpt') l = ((await this._va(q, '/models', {}, cle)).data || []).map(m => ({ id: String(m.id), nom: '' })).filter(m => /^gpt-image/.test(m.id) && !/\d{4}-\d\d-\d\d$/.test(m.id));
    else { await this._va(q, '/key', {}, cle); l = ((await this._va(q, '/images/models', {}, cle)).data || []).filter(m => !/vector|remove-background|panorama|edit|upscale/.test(m.id) && m.architecture?.input_modalities?.includes('text')).map(m => ({ id: m.id, nom: m.name || '', ratio: m.supported_parameters?.aspect_ratio?.values || null, taille: m.supported_parameters?.resolution?.values?.includes('1K') || false, jpg: m.supported_parameters?.output_format?.values?.includes('jpeg') || false })); }
    if (q !== 'flux') l.sort((a, b) => q === 'openrouter' ? a.nom.localeCompare(b.nom, 'en') : b.id.localeCompare(a.id, 'en', { numeric: true })); if (!l.length) throw new Error(`${SERVICES[q].nom} ne propose aucun modèle d’image avec cette clé.`); this.vus[q] = { quand: Date.now(), l }; return l; }
  _prend(q, m) { this.im.c.enLigne = { ...this.im.c.enLigne, [q]: m }; this.im.garde(); }
  async branche(q, cle) {
    const L = this.existe(q); cle = String(cle || '').trim(); if (!/^[\x21-\x7e]{10,400}$/.test(cle)) throw new Error('Cette clé a une forme bizarre. Copie-la en entier.'); if (!this.im.bureau.chiffre) throw new Error('Il faut l’application Reina ouverte pour ranger une clé en sécurité.');
    delete this.vus[q]; const l = await this.modeles(q, cle); if (L.cerveau) await this.cv.branche(q, cle); else { this.cv.x.cles[q] = this.im.bureau.chiffre(cle); this.cv.garde(); }
    const m = l.find(x => x.id === this.modele(q)?.id) || L.voulu.map(v => l.find(x => v.test(x.id))).find(Boolean) || l[0]; this._prend(q, m); }
  // choisir qui dessine, et avec quel modèle
  async choisis(q, id) { if (q === 'pc') { this.im.c.par = 'pc'; return this.im.garde(); } const L = this.existe(q), l = await this.modeles(q), m = l.find(x => x.id === (id || this.modele(q)?.id)) || (id ? null : L.voulu.map(v => l.find(x => v.test(x.id))).find(Boolean) || l[0]); if (!m) throw new Error('Ce modèle n’est pas dans la liste.'); this._prend(q, m); }
  oublie(q) { this.existe(q); delete this.vus[q]; if (this.im.c.par === q) this.im.c.par = 'pc'; this.im.garde(); if (!SERVICES[q].cerveau) { delete this.cv.x.cles[q]; this.cv.garde(); } }

  async dessine(prompt, format, signal) {
    const a = this.actif(), q = a.q, m = this.modele(q), F = RATIO[format] ? format : 'carre', t0 = Date.now(), o = { signal, max: 300000 }; let b64, url;
    if (q === 'gemini') {
      const j = m.voie === 'contenu' ? await this._va(q, `/models/${m.id}:generateContent`, { ...o, corps: { contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: RATIO[F] } } } })
        : await this._va(q, '/interactions', { ...o, tetes: { 'Api-Revision': '2026-05-20' }, corps: { model: m.id, input: [{ type: 'text', text: prompt }], response_format: { type: 'image', mime_type: 'image/jpeg', aspect_ratio: RATIO[F] }, store: false } });
      b64 = m.voie === 'contenu' ? (j.candidates?.[0]?.content?.parts || []).filter(p => p.inlineData?.data && !p.thought).at(-1)?.inlineData.data : trouve(j.steps || j.output_image || j, x => x.type === 'image' && typeof x.data === 'string')?.data; }
    else if (q === 'gpt') b64 = (await this._va(q, '/images/generations', { ...o, corps: { model: m.id, prompt, size: { carre: '1024x1024', paysage: '1536x1024', fond: '1536x1024' }[F] || '1024x1536', quality: 'medium', output_format: 'jpeg', moderation: 'auto' } })).data?.[0]?.b64_json;
    else if (q === 'openrouter') { const d = (await this._va(q, '/images', { ...o, corps: { model: m.id, prompt, ...(m.ratio?.includes(RATIO[F]) ? { aspect_ratio: RATIO[F] } : {}), ...(m.taille ? { resolution: '1K' } : {}), ...(m.jpg ? { output_format: 'jpeg' } : {}) } })).data?.[0]; b64 = d?.b64_json; url = d?.url; }
    else {
      const trois = /^flux-3/.test(m.id), s = await this._va(q, '/' + m.id, { ...o, corps: { prompt, safety_tolerance: 1, ...(trois ? { aspect_ratio: RATIO[F], resolution: '1k' } : { width: TAILLE[F][0], height: TAILLE[F][1], output_format: 'jpeg' }) } }), suite = new URL(s.polling_url);
      if (!this.bases.flux && !(suite.protocol === 'https:' && /(^|\.)bfl\.(ai|ml)$/.test(suite.hostname))) throw new Error('Flux a donné une adresse inattendue.'); // la clé ne part que chez eux
      for (;;) { if (signal?.aborted) throw new Error('arrêté'); if (Date.now() - t0 > 300000) throw new Error('Flux met trop de temps à répondre.'); await dort(1000); const r = await this._va(q, suite.href, { signal }); if (r.status === 'Ready') { url = r.result?.sample; break; } if (/moderated/i.test(r.status)) throw new Error('Flux a refusé cette image, à cause de ses règles.'); if (/error|failed|not found|no card/i.test(r.status)) throw new Error('Flux n’a pas réussi cette image. Réessaie.'); } }
    let b = b64 && Buffer.from(b64, 'base64'); if (!b && url && (/^https:/.test(url) || this.bases[q])) { const r = await fetch(url, { signal: AbortSignal.timeout(60000) }).catch(() => null); if (r?.ok) b = Buffer.from(await r.arrayBuffer()); }
    if (!b?.length) throw new Error(`${a.service} n’a rendu aucune image. Sa sécurité l’a peut-être bloquée : essaie avec d’autres mots.`); if (b.length > 4e7) throw new Error('image trop lourde'); const n = b.toString('latin1', 0, 4) === 'RIFF' ? '.webp' : b[0] === 0x89 ? '.png' : '.jpg';
    this.jour().n++; this.im.garde(); const d = path.join(this.im.d, 'comfy'), f = path.join(d, randomUUID() + n); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(f, b); try { return { jpg: await this.im.bureau.image(f), modele: a.nom, s: Math.round((Date.now() - t0) / 1000) }; } catch { throw new Error(`Je ne sais pas lire l’image rendue par ${a.nom}. Choisis un autre modèle.`); } finally { fs.rmSync(f, { force: true }); } }
}
module.exports = { Lignes, SERVICES };
