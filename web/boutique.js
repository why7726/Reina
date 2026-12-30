// La recherche de modèles : la liste publique de Hugging Face, triée pour ce PC. Seuls les mots cherchés sortent d'ici ; aucun compte, aucune clé.
const HF = 'https://huggingface.co', PARTS = /-(\d{5})-of-(\d{5})\.gguf$/i;
const QUANT = /(?:^|[-_./])((?:UD-)?(?:IQ\d(?:_\w+?)?|Q\d(?:_(?:K_(?:XXL|XL|S|M|L)|K|0|1))?|BF16|F16|F32|MXFP\d+\w*|TQ\d\w*))(?=[-_.]|$)/i;
const HORS = /embed|rerank|whisper|[-_]tts|tts[-_]|speech|image-gen|text-to|diffusion|ocr|guard|reward|classif|[-_]draft|speculat|[-_.]base[-_.]|imatrix/i, GENRES = new Set(['text-generation', 'image-text-to-text', 'any-to-any', 'conversational', undefined, null]);
const VISAGES = [/^mmproj[^/]*q8_0/i, /^mmproj[^/]*(bf16|f16)/i, /mmproj/i];
const demande = async (u, ms = 15000) => { let r; try { r = await fetch(HF + u, { headers: { 'User-Agent': 'Reina' }, signal: AbortSignal.timeout(ms) }); } catch { throw new Error('Hugging Face ne répond pas. Vérifie ta connexion internet.'); }
  if (r.status === 401 || r.status === 403) throw new Error('Ce modèle demande un compte Hugging Face. Choisis-en un autre.'); if (r.status === 404) throw new Error('Ce modèle n’existe plus.'); if (r.status === 429) throw new Error('Trop de recherches d’un coup. Réessaie dans quelques minutes.'); if (!r.ok) throw new Error('Hugging Face a un souci de son côté. Réessaie dans un instant.'); return r.json(); };
const bonRepo = r => { r = String(r || '').trim(); if (!/^[\w.-]{1,96}\/[\w.-]{1,96}$/.test(r) || r.includes('..')) throw new Error('Ce modèle a un nom bizarre.'); return r; };
const nomDe = id => id.split('/')[1].replace(/[-_.]?gguf$/i, '').replace(/^[a-z][\w-]*_(?=[A-Z])/, '').replace(/[-_]+/g, ' ').trim();

// ce que ce PC peut porter, en octets : la carte graphique d'abord, sinon la mémoire normale. « serre » : ça marche en débordant, donc plus lentement
const place = (pc, ou) => { const G = 2 ** 30, carte = Math.max(0, pc.go - 2.5) * G, ram = Math.max(0, pc.ram - 8) * G; if (ou === 'npu') return { bien: Math.min(5.5 * G, ram * .5), max: Math.min(8 * G, ram) }; if (ou === 'cpu' || pc.go < 4) return { bien: Math.min(4 * G, ram * .5), max: ram }; return { bien: carte, max: carte + ram }; };
const verdict = (n, p) => n <= p.bien ? 'bien' : n <= p.max ? 'serre' : 'non';

class Boutique {
  constructor() { this.vus = new Map(); }
  async garde(k, f) { const v = this.vus.get(k); if (v && Date.now() - v.quand < 6e5) return v.x; const x = await f(); if (this.vus.size > 60) this.vus.delete(this.vus.keys().next().value); this.vus.set(k, { quand: Date.now(), x }); return x; }
  async cherche(q, pc, ou) {
    q = String(q || '').replace(/[\x00-\x1f]/g, '').trim().replace(/^https?:\/\/huggingface\.co\//i, '').slice(0, 80); if (q.length < 2) return [];
    const l = await this.garde('q:' + q.toLowerCase(), () => demande('/api/models?' + new URLSearchParams([['search', q], ['filter', 'gguf'], ['sort', 'downloads'], ['direction', '-1'], ['limit', '60'], ...['downloads', 'likes', 'gguf', 'pipeline_tag', 'lastModified', 'gated'].map(x => ['expand[]', x])]))), p = place(pc, ou);
    return l.filter(m => m.gated === false && GENRES.has(m.pipeline_tag) && !HORS.test(m.id) && !/bert|clip|t5|whisper|flux|wan|sd3/i.test(m.gguf?.architecture || '') && m.gguf?.total > 5e7).slice(0, 30).map(m => { const n = m.gguf.total * .6; return { repo: m.id, nom: nomDe(m.id), par: m.id.split('/')[0], milliards: Math.round(m.gguf.total / 1e8) / 10, telecharge: m.downloads || 0, aime: m.likes || 0, voit: m.pipeline_tag === 'image-text-to-text' || m.pipeline_tag === 'any-to-any', quand: m.lastModified, verdict: verdict(n, p) }; }); }
  // tous les fichiers d'un modèle, regroupés par version, avec celui qui va le mieux à ce PC
  async detail(repo, pc, ou) {
    repo = bonRepo(repo); const { v, l } = await this.garde('r:' + repo, async () => { const m = await demande('/api/models/' + repo); if (m.gated) throw new Error('Ce modèle demande un compte Hugging Face. Choisis-en un autre.'); if (!/^[0-9a-f]{40}$/.test(m.sha)) throw new Error('Ce modèle est illisible.'); return { v: m.sha, l: await demande(`/api/models/${repo}/tree/${m.sha}?recursive=true`), licence: m.cardData?.license }; });
    const bons = l.filter(f => f.type === 'file' && /\.gguf$/i.test(f.path) && /^[0-9a-f]{64}$/.test(f.lfs?.oid || '') && !f.path.includes('..')), G = new Map(), p = place(pc, ou);
    const yeux = VISAGES.map(r => bons.find(f => r.test(f.path.split('/').pop()))).find(Boolean);
    for (const f of bons) { const b = f.path.split('/').pop(); if (/mmproj|imatrix|^(mtp|dflash|draft|eagle)[-_]/i.test(b) || /^(mtp|draft)\//i.test(f.path)) continue; const k = f.path.replace(PARTS, '.gguf'), g = G.get(k) || { k, q: (b.replace(PARTS, '.gguf').match(new RegExp(QUANT.source, 'gi')) || []).pop()?.replace(/^[-_./]/, '').toUpperCase() || 'GGUF', f: [], sur: +(b.match(PARTS)?.[2] || 1) }; g.f.push(f); G.set(k, g); }
    const x = [...G.values()].filter(g => g.f.length === g.sur).map(g => { g.f.sort((a, b) => a.path.localeCompare(b.path)); const n = g.f.reduce((s, f) => s + f.size, 0); return { k: g.k, q: g.q, n, f: g.f, verdict: verdict(n + (ou === 'npu' ? 0 : yeux?.size || 0), p) }; }).sort((a, b) => a.n - b.n);
    if (!x.length) throw new Error('Ce modèle n’a aucun fichier que je sais lancer.');
    // Q4 est le meilleur équilibre ; plus gros s'il y a vraiment la place, plus petit sinon, mais jamais les versions trop écrasées si on peut l'éviter
    const note = g => { const q = +(g.q.match(/\d/)?.[0] || 0), base = /BF?16|F16|F32/.test(g.q) ? 1 : { 4: 10, 5: 9, 6: 8, 8: 6, 3: 5, 2: -4, 1: -8 }[q] ?? 1; return base + (/K_M|K_XL/.test(g.q) ? .5 : 0) + (ou === 'npu' && /Q4_0/.test(g.q) ? 1 : 0) + { bien: 20, serre: 8, non: -20 }[g.verdict]; };
    const mieux = [...x].sort((a, b) => note(b) - note(a))[0]; return { repo, v, nom: nomDe(repo), yeux, versions: x, conseil: mieux.verdict === 'non' ? '' : mieux.k }; }
  vue(d) { return { repo: d.repo, nom: d.nom, voit: !!d.yeux, conseil: d.conseil, versions: d.versions.map(g => ({ k: g.k, q: g.q, taille: g.n + (d.yeux?.size || 0), verdict: g.verdict })) }; }
  // la fiche que l'installateur sait télécharger, vérifiée par empreinte
  async fiche(repo, k, pc, ou) { const d = await this.detail(repo, pc, ou), g = d.versions.find(x => x.k === String(k)) || d.versions.find(x => x.k === d.conseil); if (!g) throw new Error('Cette version n’existe pas.'); const u = f => `${HF}/${repo}/resolve/${d.v}/${f.path.split('/').map(encodeURIComponent).join('/')}`, F = f => ({ f: f.path.split('/').pop(), u: u(f), n: f.size, s: f.lfs.oid });
    return { id: (repo.replace('/', '__') + '__' + g.q).replace(/[^\w.-]/g, '_').slice(0, 120), nom: d.nom, f: [...g.f.map(F), ...(d.yeux ? [{ ...F(d.yeux), f: 'mmproj-' + F(d.yeux).f.replace(/^mmproj[-_]?/i, '') }] : [])] }; }
}
module.exports = { Boutique, verdict, place };
