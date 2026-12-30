// Le modèle local : un fichier GGUF que Reina lance avec llama-server, ou un serveur déjà ouvert (Ollama, LM Studio, vLLM, llama.cpp…) sur ce PC ou un autre de la maison. N'importe quel modèle, sous son vrai nom.
const fs = require('fs'), path = require('path');
const VIDE = /^(ggml[ _-]?)?(model|modele|unsloth|consolidated|default|main|test)?$/i;
const propre = f => String(f || '').split(/[\\/]/).pop().replace(/\.gguf$/i, '').replace(/-\d{5}-of-\d{5}$/i, '').replace(/[-_. :]((UD|i1|imat)[-_.])?(IQ\d|Q\d|INT\d|FP?\d{1,2}|BF16|MXFP\d|TQ\d)([-_.]?\w+)*$/i, '').replace(/[-_](gguf|qat)$/i, '').replace(/:latest$/i, '').replace(/[-_:]+/g, ' ').trim();
const taille = n => n > 1e9 ? (n / 1e9).toFixed(1).replace('.', ',') + ' Go' : Math.round(n / 1e6) + ' Mo';
// le nom écrit dans le fichier GGUF, utile quand il s'appelle juste « model.gguf »
function nomGguf(f) {
  let h; try { h = fs.openSync(f, 'r'); const b = Buffer.alloc(262144), n = fs.readSync(h, b, 0, b.length, 0); if (n < 32 || b.toString('latin1', 0, 4) !== 'GGUF') return ''; const nb = Number(b.readBigUInt64LE(16)); let p = 24; const T = { 0: 1, 1: 1, 2: 2, 3: 2, 4: 4, 5: 4, 6: 4, 7: 1, 10: 8, 11: 8, 12: 8 };
    const texte = () => { const l = Number(b.readBigUInt64LE(p)); p += 8; if (p + l > n) throw 0; const s = b.toString('utf8', p, p + l); p += l; return s; };
    for (let i = 0; i < nb; i++) { const cle = texte(), t = b.readUInt32LE(p); p += 4; if (t === 8) { const v = texte(); if (cle === 'general.name') return v.trim().slice(0, 80); } else if (t === 9) return ''; else p += T[t]; } } catch {} finally { if (h !== undefined) fs.closeSync(h); } return ''; }
const estGguf = f => { let h; try { h = fs.openSync(f, 'r'); const b = Buffer.alloc(4); fs.readSync(h, b, 0, 4, 0); return b.toString('latin1') === 'GGUF'; } catch { return false; } finally { if (h !== undefined) fs.closeSync(h); } };

class Local {
  constructor(d, cfg, bureau, log) { Object.assign(this, { bureau, log, usine: cfg }); this.f = path.join(d, 'local.json'); this.x = {}; try { this.x = JSON.parse(fs.readFileSync(this.f, 'utf8')); } catch {} }
  garde() { fs.writeFileSync(this.f + '.tmp', JSON.stringify(this.x, null, 1)); fs.renameSync(this.f + '.tmp', this.f); }
  get port() { return +process.env.REINA_PORT_MODELE || this.usine.port || 8765; }
  get genre() { if (process.env.REINA_BOITE) return 'serveur'; return this.x.genre || (this.usine.modele ? 'fichier' : 'serveur'); }
  get modele() { const m = this.x.modele || this.usine.modele; return m ? path.normalize(m) : ''; }
  // où il tourne : tout seul, la carte graphique, la puce NPU ou le processeur
  get ou() { return ['carte', 'npu', 'cpu'].includes(this.x.ou) ? this.x.ou : 'auto'; }
  get exe() { return this.x.exe || this.usine.serveur || ''; }
  get base() { return this.genre === 'serveur' ? this.x.url || '' : `http://127.0.0.1:${this.port}`; }
  get id() { return this.genre === 'serveur' ? this.x.id || '' : ''; }
  get dUsine() { return this.genre === 'fichier' && path.resolve(this.modele) === path.resolve(this.usine.modele || '/'); } // les réglages fins ne valent que pour lui
  regle() { return this.genre === 'serveur' ? !!(this.x.url && this.x.id) : !!(this.modele && this.exe); }
  get nom() { if (this.x.nom) return this.x.nom; if (this.genre === 'serveur') return propre(this.x.id) || 'Modèle local'; if (!this.modele) return 'Modèle local'; const n = propre(this.modele); if (!VIDE.test(n)) return this.dUsine ? n.replace(/ \d+B$/i, '') : n; return this._n?.f === this.modele ? this._n.x : (this._n = { f: this.modele, x: nomGguf(this.modele) || 'Modèle local' }).x; }
  cle() { try { return this.x.cle ? this.bureau.dechiffre(this.x.cle) : ''; } catch { return ''; } }
  tetes() { const c = this.genre === 'serveur' && this.cle(); return { 'Content-Type': 'application/json', ...(c ? { Authorization: 'Bearer ' + c } : {}) }; }
  // l'œil du modèle est un fichier à part, posé à côté : celui dont le nom lui ressemble le plus
  yeux() { try { const d = path.dirname(this.modele), m = propre(this.modele).toLowerCase().split(' '), l = fs.readdirSync(d).filter(f => /mmproj.*\.gguf$/i.test(f)); if (!l.length) return ''; const note = f => m.filter(x => f.toLowerCase().includes(x)).length; l.sort((a, b) => note(b) - note(a)); return path.join(d, l[0]); } catch { return ''; } }
  etat() { return { nom: this.nom, choisi: this.x.nom || '', genre: this.genre, pret: this.regle(), modele: this.modele, exe: this.exe, url: this.x.url || '', id: this.x.id || '', cle: !!this.x.cle, ici: this.genre === 'fichier', boite: !!process.env.REINA_BOITE, ctx: this.ctx || 0, outils: this.outils !== false, voit: !!this.voit }; }

  // ------------------------------------------------------------ les fichiers
  fichiers(dossier) {
    const vus = new Map(), fin = Date.now() + 4000, va = (d, n) => { if (Date.now() > fin || vus.size > 200) return; let l; try { l = fs.readdirSync(d, { withFileTypes: true }); } catch { return; } for (const e of l) { const p = path.join(d, e.name); if (e.isDirectory()) { if (n && !/^(\.|\$|node_modules|windows|program)/i.test(e.name)) va(p, n - 1); } else if (/\.gguf$/i.test(e.name) && !/^(mmproj|dflash|draft|mtp)|mmproj|[-_]tts[-_]|tokenizer|embed|whisper|(0000[2-9]|000[1-9]\d)-of-/i.test(e.name)) try { vus.set(p, { chemin: p, nom: propre(e.name), taille: taille(l.filter(x => x.name.replace(/\d{5}-of/, '') === e.name.replace(/\d{5}-of/, '')).reduce((n, x) => n + fs.statSync(path.join(d, x.name)).size, 0)) }); } catch {} } };
    const l = dossier ? [dossier] : [...(this.x.rangements || []), this.modele && path.dirname(path.dirname(this.modele)), path.join(require('os').homedir(), '.lmstudio', 'models')].filter(Boolean); for (const d of l) if (path.parse(d).root !== d || dossier) va(d, 3);
    if (!dossier) for (const p of [this.usine.modele, ...(this.x.passes || [])]) try { if (p && !vus.has(p)) vus.set(p, { chemin: p, nom: p === this.usine.modele && this.usine.nom || propre(path.basename(p)), taille: taille(fs.statSync(p).size) }); } catch {} return [...vus.values()]; }
  prendsFichier({ modele, exe }) {
    modele = String(modele || this.modele).trim().replace(/^"|"$/g, ''); exe = String(exe || this.exe).trim().replace(/^"|"$/g, ''); if (!path.isAbsolute(modele) || !estGguf(modele)) throw new Error('Ce fichier n’est pas un modèle GGUF.'); if (!path.isAbsolute(exe) || !/^llama-server(\.exe)?$/i.test(path.basename(exe)) || !fs.existsSync(exe)) throw new Error('Indique où se trouve llama-server (llama.cpp).');
    if (this.modele && path.resolve(this.modele) !== path.resolve(modele)) this.x.passes = [...new Set([this.modele, ...(this.x.passes || [])])].slice(0, 20); this.x = { ...this.x, genre: 'fichier', modele, exe: this.usine.modele && this.usine.serveur && path.resolve(modele) === path.resolve(this.usine.modele) ? this.usine.serveur : exe, nom: modele === this.modele ? this.x.nom : '' }; this.oublie(); this.garde(); }

  // ------------------------------------------------------------ les serveurs
  adresse(u) { u = String(u || '').trim().replace(/\/+$/, '').replace(/\/(v1|api)$/, ''); if (!/^https?:\/\//i.test(u)) u = 'http://' + u; let x; try { x = new URL(u); } catch { throw new Error('Cette adresse est bizarre. Exemple : http://192.168.1.20:11434'); } if (x.username || x.search || x.hash) throw new Error('Donne juste l’adresse et le port.'); return x.origin + x.pathname.replace(/\/$/, ''); }
  async _json(u, o = {}) { const r = await fetch(u, { headers: this.tetes(), signal: AbortSignal.timeout(o.delai || 5000), redirect: 'error', ...(o.corps ? { method: 'POST', body: JSON.stringify(o.corps) } : {}), ...(o.tetes ? { headers: o.tetes } : {}) }); if (!r.ok) throw Object.assign(new Error('réponse ' + r.status), { code: r.status }); return r.json(); }
  async liste(url, cle) { const tetes = { 'Content-Type': 'application/json', ...(cle ? { Authorization: 'Bearer ' + cle } : {}) }; let j; try { j = await this._json(url + '/v1/models', { tetes }); } catch (e) { throw new Error(e.code === 401 || e.code === 403 ? 'Ce serveur demande une clé.' : e.code === 503 ? 'Ce serveur est encore en train de charger son modèle. Réessaie dans une minute.' : e.code ? 'Il y a bien quelque chose à cette adresse, mais pas un serveur de modèles.' : 'Rien ne répond à cette adresse.'); } const l = (j.data || []).map(m => String(m.id)).filter(i => !/embed|rerank|whisper|tts/i.test(i)).map(id => ({ id, nom: propre(id) })); if (!l.length) throw new Error('Ce serveur n’a aucun modèle installé.'); return l; }
  // les logiciels les plus courants, sur ce PC (ou sur la machine qui héberge la boîte)
  async cherche() { const hotes = process.env.REINA_BOITE ? ['host.docker.internal', 'ollama', 'llama'] : ['127.0.0.1'], P = [[11434, 'Ollama'], [1234, 'LM Studio'], [8080, 'llama.cpp'], [8000, 'vLLM'], [5001, 'KoboldCpp'], [52625, 'FastFlowLM'], [13305, 'Lemonade']]; const l = await Promise.all(hotes.flatMap(h => P.map(async ([p, quoi]) => { const url = `http://${h}:${p}`; try { return { url, quoi, modeles: await Promise.race([this.liste(url), new Promise((k, n) => setTimeout(() => n(new Error('lent')), 2500))]) }; } catch { return null; } }))); return l.filter(Boolean); }
  async prendsServeur({ url, id, cle }) {
    url = this.adresse(url); cle = String(cle || '').trim() || (url === this.x.url ? this.cle() : ''); const l = await this.liste(url, cle); id = l.some(m => m.id === id) ? id : l[0].id; if (cle && !this.bureau.chiffre) throw new Error('Il faut l’application Reina ouverte pour ranger une clé en sécurité.');
    this.x = { ...this.x, genre: 'serveur', url, id, cle: cle ? this.bureau.chiffre(cle) : '', nom: id === this.x.id ? this.x.nom : '' }; this.oublie(); this.garde(); return l; }
  renomme(n) { this.x.nom = String(n || '').replace(/[\x00-\x1f<>]/g, '').trim().slice(0, 60); this.garde(); }
  oublie() { delete this.ctx; delete this.outils; delete this.voit; delete this.simple; }
  // ce que le modèle sait faire : chaque logiciel le dit à sa façon, on garde ce qu'on trouve
  async sonde() {
    const b = this.base; this.oublie(); try { const j = await this._json(b + '/props'); this.voit = !!j.modalities?.vision; this.ctx = j.default_generation_settings?.n_ctx || 0; return; } catch {}
    if (this.genre !== 'serveur') return; try { const j = await this._json(b + '/api/show', { corps: { model: this.id } }), c = j.capabilities; if (Array.isArray(c)) { this.voit = c.includes('vision'); this.outils = c.includes('tools'); this.ollama = true; return; } } catch {}
    try { const m = (await this._json(b + '/api/v0/models')).data?.find(m => m.id === this.id); if (m) { this.voit = m.type === 'vlm'; this.ctx = m.loaded_context_length || 0; return; } } catch {}
    try { const m = (await this._json(b + '/v1/models')).data?.find(m => m.id === this.id); this.ctx = m?.max_model_len || 0; } catch {} }
  // Ollama ne dit sa vraie longueur de mémoire qu'une fois le modèle chargé
  async apres() { if (!this.ollama || this.ctx) return; try { const m = (await this._json(this.base + '/api/ps')).models?.find(m => m.name === this.id || m.model === this.id); if (m?.context_length) this.ctx = m.context_length; } catch {} }
}
module.exports = { Local, propre, nomGguf };
