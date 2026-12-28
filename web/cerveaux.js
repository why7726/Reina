// Son cerveau : Muse sur le PC, ou un modèle en ligne avec la clé de l'utilisateur. Chaque fournisseur est ramené au même fil que Muse : du texte, des outils, un compte.
const fs = require('fs'), path = require('path');
const LISTE = {
  claude: { nom: 'Claude', par: 'Anthropic', genre: 'claude', base: 'https://api.anthropic.com', cles: 'https://platform.claude.com/settings/keys', voulu: [/^claude-opus-/], garde: /^claude-((fable|haiku)-5|opus-(5|4-[678])|sonnet-(5|4-6))/ },
  gpt: { nom: 'ChatGPT', par: 'OpenAI', genre: 'reponses', base: 'https://api.openai.com/v1', cles: 'https://platform.openai.com/api-keys', voulu: [/^gpt-[\d.]+-sol$/, /^gpt-/], garde: /^gpt-([6-9]|5\.[4-9])(?!.*(audio|realtime|image|transcribe|tts|search|codex))/ },
  grok: { nom: 'Grok', par: 'xAI', genre: 'reponses', base: 'https://api.x.ai/v1', cles: 'https://console.x.ai', voulu: [/^grok-4\.\d$/, /^grok-/], garde: /^grok-(?!.*(image|video|voice|multi-agent))/ },
  gemini: { nom: 'Gemini', par: 'Google', genre: 'chat', base: 'https://generativelanguage.googleapis.com/v1beta/openai', cles: 'https://aistudio.google.com/apikey', gratuit: 'Offre gratuite, avec des limites. Google peut alors se servir de vos échanges pour améliorer ses produits.', voulu: [/^gemini-helium$/, /^gemini-[\d.]+-flash$/, /^gemini-/], garde: /^gemini-(?!2)(?!.*(image|audio|tts|live|embedding|transcri))/ },
  openrouter: { nom: 'OpenRouter', par: 'des centaines de modèles, une seule clé', genre: 'chat', base: 'https://openrouter.ai/api/v1', cles: 'https://openrouter.ai/settings/keys', gratuit: 'Les modèles marqués « gratuit » ne coûtent rien, avec des limites par jour.', voulu: [/^openrouter\/free$/, /:free$/], garde: /./ },
};
// dollars par million de tokens : lu, relu en mémoire, écrit. Relevé le 28/12/2026 ; un modèle absent n'a simplement pas d'estimation.
const PRIX = [[/^claude-fable-5-2/, 8, .2, 40], [/^claude-fable-5-1/, 10, .25, 50], [/^claude-fable-5/, 10, 1, 50], [/^claude-opus-5-[56]/, 4, .2, 20], [/^claude-opus-/, 5, .5, 25], [/^claude-sonnet-5-[56]/, 2, .1, 10], [/^claude-sonnet-5/, 2, .2, 10], [/^claude-sonnet-4-6/, 3, .3, 15], [/^claude-haiku-5-5/, .1, .01, .5],
  [/^gpt-6\.[23]-astra/, 8, .4, 40], [/^gpt-6-astra/, 10, 1, 50], [/^gpt-6\.[12]-sol/, 2, .1, 10], [/^gpt-6-sol/, 2, .2, 10], [/^gpt-6\.1-terra/, 1, .05, 5], [/^gpt-6-luna/, .1, .01, .5], [/^grok-4\.[67]/, 2, .5, 6], [/^grok-4\.5/, 2, .3, 6], [/^grok-4\.3/, 1.25, .2, 2.5]];
const prixDe = m => PRIX.find(p => p[0].test(m)), json = t => { try { const x = JSON.parse(t || '{}'); return x && typeof x === 'object' ? x : {}; } catch { return {}; } }, image = u => { const m = String(u).match(/^data:([^;]+);base64,(.*)$/s); return m && { type: m[1], data: m[2] }; };
const sans = (o, k) => Array.isArray(o) ? o.map(x => sans(x, k)) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).filter(([n]) => !k.includes(n)).map(([n, v]) => [n, sans(v, k)])) : o;
const VIDE = { type: 'object', properties: {} };

class Cerveaux {
  constructor(d, { D, bureau, log }) { Object.assign(this, { D, bureau, log }); this.f = path.join(d, 'cerveaux.json'); this.x = { cles: {}, modeles: {} }; try { this.x = { ...this.x, ...JSON.parse(fs.readFileSync(this.f, 'utf8')) }; } catch {} this.vus = {}; this.clients = {}; this.bases = process.env.REINA_ESSAI_CERVEAU ? JSON.parse(process.env.REINA_ESSAI_CERVEAU) : {}; } // bases : seulement pour les essais, vers le modèle local
  garde() { fs.writeFileSync(this.f + '.tmp', JSON.stringify(this.x)); fs.renameSync(this.f + '.tmp', this.f); }
  cle(q) { try { return this.x.cles[q] ? this.bureau.dechiffre(this.x.cles[q]) : ''; } catch { return ''; } }
  base(q) { return this.bases[q] || LISTE[q].base; }
  // celui qui répond en ce moment, ou rien si c'est Muse
  actif() { const q = this.D.reglages.cerveau, L = Object.hasOwn(LISTE, q) && LISTE[q], m = this.x.modeles[q]; return L && m && this.x.cles[q] ? { q, modele: m, nom: L.nom, par: L.par, genre: L.genre } : null; }
  etat() { return { local: this.local().etat(), actif: this.actif()?.q || 'muse', chiffre: !!this.bureau.chiffre, l: Object.entries(LISTE).map(([q, L]) => ({ q, nom: L.nom, par: L.par, cles: L.cles, gratuit: L.gratuit, cle: !!this.x.cles[q], modele: this.x.modeles[q] || '' })) }; }
  existe(q) { if (!Object.hasOwn(LISTE, q)) throw new Error('Cerveau inconnu.'); return LISTE[q]; }
  async _json(q, u, cle) {
    const L = LISTE[q], r = await fetch(this.base(q) + u, { headers: L.genre === 'claude' ? { 'x-api-key': cle, 'anthropic-version': '2023-06-01' } : { Authorization: 'Bearer ' + cle }, signal: AbortSignal.timeout(15000), redirect: 'error' }).catch(() => { throw new Error(`${L.nom} ne répond pas. Vérifie la connexion internet.`); });
    if (!r.ok) throw this.souci(q, r.status, (await r.text().catch(() => '')).replaceAll(cle, '•••••')); return r.json(); }
  async modeles(q, cle = this.cle(q)) {
    const L = this.existe(q); if (!cle) throw new Error('Il manque la clé.'); if (this.vus[q]?.quand > Date.now() - 36e5) return this.vus[q].l;
    if (q === 'openrouter' && !this.bases[q]) await this._json(q, '/key', cle); // sa liste est publique : la clé se vérifie à part
    const j = await this._json(q, L.genre === 'claude' ? '/v1/models?limit=100' : '/models', cle), l = (j.data || []).filter(m => q !== 'openrouter' || this.bases[q] || m.supported_parameters?.includes('tools')).map(m => ({ id: String(m.id).replace(/^models\//, ''), nom: m.display_name || m.name || '', gratuit: q === 'openrouter' && +m.pricing?.prompt === 0 && +m.pricing?.completion === 0, date: m.created || Date.parse(m.created_at) / 1000 || 0 })).filter(m => this.bases[q] || L.garde.test(m.id)).map((m, i) => { const p = q === 'openrouter' ? (j.data.find(x => x.id === m.id)?.pricing) : null, t = prixDe(m.id); return { ...m, prix: p ? [+p.prompt * 1e6, +p.completion * 1e6] : t ? [t[1], t[3]] : null }; });
    l.sort((a, b) => b.gratuit - a.gratuit || b.date - a.date || b.id.localeCompare(a.id, 'en', { numeric: true })); if (!l.length) throw new Error(`${L.nom} ne propose aucun modèle utilisable avec cette clé.`); this.vus[q] = { quand: Date.now(), l }; return l; }
  async branche(q, cle) {
    const L = this.existe(q); cle = String(cle || '').trim(); if (!/^[\x21-\x7e]{10,400}$/.test(cle)) throw new Error('Cette clé a une forme bizarre. Copie-la en entier.'); if (!this.bureau.chiffre) throw new Error('Il faut l’application Reina ouverte pour ranger une clé en sécurité.');
    delete this.vus[q]; const l = await this.modeles(q, cle); this.x.cles[q] = this.bureau.chiffre(cle); delete this.clients[q];
    if (!l.some(m => m.id === this.x.modeles[q])) this.x.modeles[q] = (L.voulu.map(v => l.find(m => v.test(m.id))).find(Boolean) || l[0]).id; this.garde(); }
  async choisis(q, m) { this.existe(q); const l = await this.modeles(q); if (!l.some(x => x.id === m)) throw new Error('Ce modèle n’est pas dans la liste.'); this.x.modeles[q] = m; this.garde(); }
  oublie(q) { this.existe(q); delete this.x.cles[q]; delete this.vus[q]; delete this.clients[q]; this.garde(); }
  masque(t) { t = String(t); for (const q in this.x.cles) { const c = this.cle(q); if (c) t = t.replaceAll(c, '•••••'); } return t; }
  souci(q, code, brut = '') {
    const n = LISTE[q].nom, j = json(brut), x = Array.isArray(j) ? j[0] : j, d = this.masque(String(x?.error?.message || x?.message || brut || '')).replace(/\s+/g, ' ').slice(0, 220); this.log(`${n} : ${code} ${d}`);
    const t = code === 401 || code === 403 || code === 400 && /api.?key/i.test(d) ? `${n} refuse la clé. Vérifie-la dans Réglages, Cerveau.` : code === 402 || /credit balance|billing|insufficient.?quota/i.test(d) ? `Il n’y a plus de crédit sur ton compte ${n}.` : code === 429 ? `${n} demande de ralentir : la limite du moment est atteinte. Réessaie dans un instant.` : code === 404 ? `Ce modèle n’est plus disponible chez ${n}. Choisis-en un autre dans Réglages, Cerveau.` : code >= 500 ? `${n} a un souci de son côté. Réessaie dans un instant.` : `${n} n’a pas accepté la demande : ${d || code}`;
    return Object.assign(new Error(t), { code, brut: d }); }
  cout(m, u, vrai) { if (Number.isFinite(vrai)) return vrai; const p = prixDe(m), pose = u.pose || 0; return p ? ((u.lu - u.cache - pose) * p[1] + pose * p[1] * 1.25 + u.cache * p[2] + u.ecrit * p[3]) / 1e6 : undefined; }

  // o : messages au format de Muse, outils, effort, max, schema. Rend { content }, { tool_calls }, { usage }, puis { brut } à renvoyer tel quel.
  async *flux(o, signal) {
    const a = this.actif(); if (!a) throw new Error('Aucun cerveau en ligne n’est réglé.'); let recu = false;
    for (let essai = 0; ; essai++) try { for await (const d of this['_' + a.genre](a, { ...o, simple: essai > 0 }, signal)) { recu = true; yield d; } return; }
      catch (e) { if (signal?.aborted || recu || essai || !(e.code === 400 && /effort|reasoning|schema|format|fallback/i.test(e.brut || ''))) throw e; } } // un modèle plus simple n'accepte pas tous les réglages : on réessaie sans
  async *_sse(q, u, corps, signal) {
    const r = await fetch(this.base(q) + u, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + this.cle(q) }, body: JSON.stringify(corps), signal, redirect: 'error' }).catch(e => { if (signal?.aborted) throw e; throw new Error(`${LISTE[q].nom} ne répond pas. Vérifie la connexion internet.`); }); if (!r.ok) throw this.souci(q, r.status, await r.text());
    let b = ''; const dec = new TextDecoder(); for await (const c of r.body) { b += dec.decode(c, { stream: true }); let i; while ((i = b.indexOf('\n')) >= 0) { const x = b.slice(0, i).trim(); b = b.slice(i + 1); if (!x.startsWith('data:')) continue; const j = x.slice(5).trim(); if (j === '[DONE]') return; yield JSON.parse(j); } } }

  // ------------------------------------------------------------ Claude, avec la bibliothèque officielle
  _msgClaude(l) {
    const r = []; let sys = '';
    for (const m of l) {
      if (m.role === 'system') { sys = m.content; continue; }
      if (m.role === 'tool') { const b = { type: 'tool_result', tool_use_id: m.tool_call_id, content: m.content || '(rien)' }, a = r.at(-1); if (a?.outils) a.content.push(b); else r.push({ role: 'user', content: [b], outils: true }); continue; }
      if (m.role === 'assistant') { const c = m.brut?.genre === 'claude' ? m.brut.c : [...(m.content?.trim() ? [{ type: 'text', text: m.content.trimEnd() }] : []), ...(m.tool_calls || []).map(q => ({ type: 'tool_use', id: q.id, name: q.function.name, input: json(q.function.arguments) }))]; if (c.length) r.push({ role: 'assistant', content: c }); continue; }
      r.push({ role: 'user', content: typeof m.content === 'string' ? m.content || '…' : m.content.map(p => { if (p.type === 'text') return { type: 'text', text: p.text || '…' }; const i = image(p.image_url?.url); return i && { type: 'image', source: { type: 'base64', media_type: i.type, data: i.data } }; }).filter(Boolean) }); }
    return { sys, l: r.map(({ role, content }) => ({ role, content })) }; }
  async *_claude(a, o, signal) {
    const S = require('@anthropic-ai/sdk'), Anthropic = S.Anthropic || S.default || S, c = this.clients[a.q] ||= new Anthropic({ apiKey: this.cle(a.q), authToken: null, baseURL: this.base(a.q) }), { sys, l } = this._msgClaude(o.messages);
    const repli = !o.simple && !this.bases[a.q] && /^claude-(fable-5|opus-5|sonnet-5-[5-9])/.test(a.modele), effort = o.effort === 'xhigh' && /4-6/.test(a.modele) ? 'high' : o.effort;
    const corps = { model: a.modele, max_tokens: o.max, thinking: { type: 'adaptive' }, cache_control: { type: 'ephemeral' }, system: [{ type: 'text', text: sys, cache_control: { type: 'ephemeral' } }], messages: l,
      output_config: { effort, ...(o.schema ? { format: { type: 'json_schema', schema: sans(o.schema, ['maxItems', 'minItems', 'maxLength', 'minLength', 'maximum', 'minimum']) } } : {}) },
      ...(o.outils?.length ? { tools: o.outils.map(t => ({ name: t.function.name, description: t.function.description, input_schema: t.function.parameters || VIDE, eager_input_streaming: true })) } : {}),
      ...(repli ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' } : {}) };
    try {
      const s = c.beta.messages.stream(corps, { signal }), n = new Map();
      try { for await (const e of s) {
        if (e.type === 'content_block_start' && e.content_block.type === 'tool_use') { n.set(e.index, n.size); yield { tool_calls: [{ index: n.get(e.index), id: e.content_block.id, function: { name: e.content_block.name, arguments: '' } }] }; }
        else if (e.type === 'content_block_delta' && e.delta.type === 'text_delta') yield { content: e.delta.text };
        else if (e.type === 'content_block_delta' && e.delta.type === 'input_json_delta') yield { tool_calls: [{ index: n.get(e.index) ?? 0, function: { arguments: e.delta.partial_json } }] }; }
      } catch (e) { if (signal?.aborted || e instanceof Anthropic.APIError || !n.size) throw e; return; } // les arguments d'un outil sont illisibles : la boucle le lui dira
      const m = await s.finalMessage(), u = m.usage, z = { lu: u.input_tokens + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0), cache: u.cache_read_input_tokens || 0, pose: u.cache_creation_input_tokens || 0, ecrit: u.output_tokens };
      yield { usage: { ...z, cout: this.cout(m.model || a.modele, z) } }; if (m.stop_reason === 'refusal') throw new Error('Claude a refusé de répondre à cette demande.');
      if (m.stop_reason !== 'max_tokens' && !m.content.some(b => b.type === 'fallback')) yield { brut: { genre: 'claude', c: m.content } };
    } catch (e) { if (signal?.aborted || e instanceof Anthropic.APIUserAbortError) throw e; if (e instanceof Anthropic.APIConnectionError) throw new Error('Claude ne répond pas. Vérifie la connexion internet.'); if (e instanceof Anthropic.APIError) throw this.souci(a.q, e.status || 500, JSON.stringify(e.error || { message: e.message })); throw e; } }

  // ------------------------------------------------------------ ChatGPT et Grok
  async *_reponses(a, o, signal) {
    const input = [];
    for (const m of o.messages) {
      if (m.role === 'tool') { input.push({ type: 'function_call_output', call_id: m.tool_call_id, output: m.content || '(rien)' }); continue; }
      if (m.role === 'assistant') { if (m.brut?.genre === 'reponses') input.push(...m.brut.c); else { if (m.content?.trim()) input.push({ role: 'assistant', content: m.content }); for (const q of m.tool_calls || []) input.push({ type: 'function_call', call_id: q.id, name: q.function.name, arguments: q.function.arguments }); } continue; }
      input.push({ role: m.role, content: typeof m.content === 'string' ? m.content : m.content.map(p => p.type === 'text' ? { type: 'input_text', text: p.text } : { type: 'input_image', image_url: p.image_url.url }) }); }
    const corps = { model: a.modele, input, stream: true, store: false, include: ['reasoning.encrypted_content'], max_output_tokens: o.max, prompt_cache_key: 'reina', ...(o.simple ? {} : { reasoning: { effort: o.effort } }),
      ...(o.outils?.length ? { tools: o.outils.map(t => ({ type: 'function', name: t.function.name, description: t.function.description, parameters: t.function.parameters || VIDE, strict: false })) } : {}),
      ...(o.schema ? { text: { format: { type: 'json_schema', name: 'notes', strict: !o.simple, schema: sans(o.schema, ['maxItems', 'minItems']) } } } : {}) };
    const n = new Map(), eu = new Set(); let fin;
    for await (const e of this._sse(a.q, '/responses', corps, signal)) {
      const cle = e.output_index ?? e.item_id ?? e.item?.id;
      if (e.type === 'response.output_text.delta' || e.type === 'response.refusal.delta') yield { content: e.delta };
      else if (e.type === 'response.output_item.added' && e.item.type === 'function_call') { n.set(cle, n.size); yield { tool_calls: [{ index: n.get(cle), id: e.item.call_id, function: { name: e.item.name, arguments: '' } }] }; }
      else if (e.type === 'response.function_call_arguments.delta') { eu.add(cle); yield { tool_calls: [{ index: n.get(cle) ?? 0, function: { arguments: e.delta } }] }; }
      else if (e.type === 'response.output_item.done' && e.item.type === 'function_call' && !eu.has(cle)) { const neuf = !n.has(cle); if (neuf) n.set(cle, n.size); yield { tool_calls: [{ index: n.get(cle), ...(neuf ? { id: e.item.call_id } : {}), function: { ...(neuf ? { name: e.item.name } : {}), arguments: e.item.arguments || '' } }] }; }
      else if (e.type === 'response.completed' || e.type === 'response.incomplete') fin = e.response;
      else if (e.type === 'response.failed' || e.type === 'error') throw this.souci(a.q, 500, JSON.stringify(e.response?.error || e)); }
    if (!fin) throw new Error(`${a.nom} s’est arrêté en plein milieu. Réessaie.`);
    const u = fin.usage || {}, z = { lu: u.input_tokens || 0, cache: u.input_tokens_details?.cached_tokens || 0, ecrit: u.output_tokens || 0 }; yield { usage: { ...z, cout: this.cout(a.modele, z) } };
    if (fin.output?.length && fin.status !== 'incomplete') yield { brut: { genre: 'reponses', c: fin.output } }; }

  // ------------------------------------------------------------ Gemini et OpenRouter
  async *_chat(a, o, signal) {
    const or = a.q === 'openrouter', effort = !or && o.effort === 'xhigh' ? 'high' : o.effort, messages = o.messages.map(({ brut, reasoning_content, ...m }) => ({ ...m, ...(brut?.genre === 'chat' && or ? { reasoning_details: brut.c } : {}) })), l = [], dits = []; let u;
    const corps = { model: a.modele, messages, stream: true, stream_options: { include_usage: true }, max_tokens: o.max, ...(o.simple ? {} : or ? { reasoning: { effort } } : { reasoning_effort: effort }), ...(o.outils?.length ? { tools: o.outils } : {}),
      ...(o.schema && !o.simple ? { response_format: { type: 'json_schema', json_schema: { name: 'notes', strict: true, schema: sans(o.schema, ['maxItems', 'minItems']) } } } : {}) };
    for await (const j of this._sse(a.q, '/chat/completions', corps, signal)) {
      if (j.error) throw this.souci(a.q, +j.error.code || 500, JSON.stringify(j)); if (j.usage) u = j.usage; const d = j.choices?.[0]?.delta; if (!d) continue;
      if (Array.isArray(d.reasoning_details)) dits.push(...d.reasoning_details); if (d.content) yield { content: d.content };
      if (d.tool_calls) yield { tool_calls: d.tool_calls.map(c => { if (c.id && !l.includes(c.id)) l.push(c.id); return { ...c, index: c.id ? l.indexOf(c.id) : Math.max(0, l.length - 1) }; }) }; } // certains numérotent tous leurs outils 0 : on se fie à l'identifiant
    if (u) { const z = { lu: u.prompt_tokens || 0, cache: u.prompt_tokens_details?.cached_tokens || 0, ecrit: Math.max(u.completion_tokens || 0, (u.total_tokens || 0) - (u.prompt_tokens || 0)) }; yield { usage: { ...z, cout: this.cout(a.modele, z, u.cost) } }; }
    if (dits.length) yield { brut: { genre: 'chat', c: dits } }; }
}
module.exports = { Cerveaux, LISTE };
