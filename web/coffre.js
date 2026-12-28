// Le coffre : ses mots de passe, chiffrés avec sa session Windows. L'application remplit la page elle-même ; Muse ne reçoit jamais que « c'est rempli ».
const fs = require('fs'), path = require('path'), { randomUUID } = require('crypto'), { racine } = require('./sites');
const cache = u => { const [a, b] = String(u).split('@'); return b ? a.slice(0, 2) + '•••@' + b : a.length > 4 ? a.slice(0, 2) + '•••' + a.slice(-2) : a.slice(0, 1) + '•••'; };
class Coffre {
  constructor(d, bureau) { this.f = path.join(d, 'coffre.json'); this.bureau = bureau; try { this.l = JSON.parse(fs.readFileSync(this.f, 'utf8')); } catch { this.l = []; } this.sortis = new Set(); this.attente = new Map(); }
  garde() { fs.writeFileSync(this.f + '.tmp', JSON.stringify(this.l)); fs.renameSync(this.f + '.tmp', this.f); }
  site(u) { const x = String(u || '').trim(), h = new URL(/^https?:\/\//i.test(x) ? x : 'https://' + x).hostname; if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(h)) throw new Error('Cette adresse de site n’est pas bonne.'); return racine(h.toLowerCase()); }
  liste() { return { pret: !!this.bureau.chiffre, l: this.l.map(({ id, site, qui, auto, quand }) => ({ id, site, qui: cache(qui && this.ouvre(qui)), auto, quand })) }; }
  ouvre(x) { if (!this.bureau.dechiffre) return ''; try { return this.bureau.dechiffre(x); } catch { return ''; } }
  pour(u) { try { const s = this.site(u); return this.l.find(e => e.site === s) || null; } catch { return null; } }
  ajoute({ site, qui, mdp, auto }) { if (!this.bureau.chiffre) throw new Error('Il faut l’application Reina sur ton PC pour garder un mot de passe en sécurité.'); const s = this.site(site); qui = String(qui || '').trim().slice(0, 200); mdp = String(mdp || '').slice(0, 500); if (!qui || !mdp) throw new Error('Il faut l’identifiant et le mot de passe.');
    this.l = this.l.filter(e => e.site !== s); this.l.unshift({ id: randomUUID(), site: s, qui: this.bureau.chiffre(qui), mdp: this.bureau.chiffre(mdp), auto: !!auto, quand: Date.now() }); this.sortis.add(mdp); this.garde(); this.attente.get(s)?.(true); return this.liste(); }
  regle({ id, auto }) { const e = this.l.find(q => q.id === id); if (e) { e.auto = !!auto; this.garde(); } return this.liste(); }
  retire(id) { this.l = this.l.filter(e => e.id !== id); this.garde(); return this.liste(); }
  refuse(site) { this.attente.get(String(site))?.(false); return true; }
  // elle demande un compte qu'il n'a pas encore donné : on attend sa petite fenêtre
  demande(s, signal) { return new Promise(k => { const fin = v => { clearTimeout(t); this.attente.delete(s); signal?.removeEventListener('abort', non); k(v); }, non = () => fin(false), t = setTimeout(non, 5 * 60000); this.attente.set(s, fin); signal?.addEventListener('abort', non, { once: true }); }); }
  cles(e) { const r = { qui: this.ouvre(e.qui), mdp: this.ouvre(e.mdp) }; if (!r.mdp) throw new Error('ce compte est illisible, il faut l’enregistrer à nouveau'); this.sortis.add(r.mdp); return r; }
  // dernier filet : si une page réaffiche le mot de passe, il est rayé avant d'arriver à Muse
  masque(t) { t = String(t); if (!this.connus) { this.connus = true; for (const e of this.l) { const m = this.ouvre(e.mdp); if (m) this.sortis.add(m); } } for (const m of this.sortis) if (m.length > 3) for (const v of new Set([m, encodeURIComponent(m), m.replace(/&/g, '&amp;')])) t = t.replaceAll(v, '•••••'); return t; }
}
module.exports = { Coffre, cache };
