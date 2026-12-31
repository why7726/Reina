// Discussions, réglages et rappels : de simples fichiers dans web/donnees, rien ailleurs. (Sa mémoire : memoire.js)
const fs = require('fs'), path = require('path'), { randomUUID } = require('crypto');
const DEFAUT = { langue: require('./langue').l, prenom: '', caractere: 'reina', consigne: '', longueur: 'normal', folie: 1, reflexion: 'auto', memoire: true, skills: true, fichiers: 'oui', commandes: true, voix: false, voixId: '', majWeb: true, dessins: true, volume: .9, debit: 1, oreille: 'turbo', silence: 800, sensibilite: .5, coupeParole: true, voixAppel: 'auto', sousTitres: true, micro: '', theme: 'encre', cadre: 'portrait', rendu: 'dessin', grain: 1, cheveuxBlancs: true, vent: 1, vie: 1, etoiles: true, densite: 1, trainee: true, suitSouris: true, animations: true, intro: true, sons: true, qualite: 'haute', entree: true, contexte: 32768, cerveau: 'muse', limiteArgent: 0, repos: 30, museAuto: true, internet: true, navigateur: true, minis: true, vision: true, voitEcran: true, spontanee: 'peu', modeJeu: true, reste: true, agent: false, agentGarde: 'libre', agentNuit: true, agentIdees: false, agentDemarrage: true, limiteTokens: 0, limiteVoix: 0, limitePeriode: 'jour', limiteAvant: 80, limiteStop: false, dossier: '', atelierDemande: false, cote: 'gauche' };
class Donnees {
  constructor(d) { this.d = d; this.dd = path.join(d, 'discussions'); fs.mkdirSync(this.dd, { recursive: true }); this.reglages = { ...DEFAUT, ...this._l('reglages.json', {}) }; this.rappels = this._l('rappels.json', []); this.di = path.join(d, 'images'); fs.mkdirSync(this.di, { recursive: true }); this._range(); }
  _range() { try { const v = new Set(fs.readdirSync(this.dd).flatMap(f => (this._l(path.join('discussions', f), {}).messages || []).flatMap(m => [...(m.images || []), ...(m.etapes || []).flatMap(e => e.im || [])]))); for (const f of fs.readdirSync(this.di)) if (!v.has(f.slice(0, -4)) && Date.now() - fs.statSync(path.join(this.di, f)).mtimeMs > 864e5) fs.rmSync(path.join(this.di, f)); } catch {} } // images qui ne servent plus à aucune discussion
  image(b) { if (b.length < 100 || b[0] !== 0xff || b[1] !== 0xd8) throw new Error('image illisible'); const id = randomUUID(); fs.writeFileSync(this.cheminImage(id), b); return id; }
  cheminImage(id) { if (!/^[0-9a-f-]{36}$/.test(id)) throw new Error('identifiant invalide'); return path.join(this.di, id + '.jpg'); }
  aImage(id) { try { return fs.existsSync(this.cheminImage(id)); } catch { return false; } }
  rappel({ texte, quand, repete }) { texte = String(texte || '').trim().slice(0, 200); quand = +quand; if (!texte) throw new Error('rappel vide'); if (!Number.isFinite(quand) || quand > Date.now() + 2 * 366 * 864e5) throw new Error('date invalide'); if (this.rappels.length > 200) throw new Error('trop de rappels'); const r = { id: randomUUID().slice(0, 8), texte, quand, repete: ['jour', 'semaine'].includes(repete) ? repete : '' }; this.rappels.push(r); this.trie(); return r; }
  trie() { this.rappels.sort((a, b) => a.quand - b.quand); this._e('rappels.json', this.rappels); }
  sansRappel(id) { this.rappels = this.rappels.filter(r => r.id !== id); this.trie(); return this.rappels; }
  sonne(r) { if (!r.repete) return this.sansRappel(r.id); const d = new Date(r.quand); do d.setDate(d.getDate() + (r.repete === 'jour' ? 1 : 7)); while (d <= Date.now()); r.quand = +d; this.trie(); }
  _l(f, x) { try { return JSON.parse(fs.readFileSync(path.join(this.d, f), 'utf8')); } catch { return x; } }
  _e(f, x) { const p = path.join(this.d, f); fs.writeFileSync(p + '.tmp', JSON.stringify(x, null, 1)); fs.renameSync(p + '.tmp', p); }
  regle(b) { for (const k in b) if (k in DEFAUT && typeof b[k] === typeof DEFAUT[k]) this.reglages[k] = typeof b[k] === 'string' ? b[k].slice(0, 2000) : b[k]; this._e('reglages.json', this.reglages); return this.reglages; }
  _p(id) { if (!/^[\w-]{8,40}$/.test(id)) throw new Error('identifiant invalide'); return path.join('discussions', id + '.json'); }
  liste() { return fs.readdirSync(this.dd).filter(f => f.endsWith('.json')).map(f => this._l(path.join('discussions', f), null)).filter(Boolean).map(({ id, titre, quand, messages }) => ({ id, titre, quand, nb: messages.length, appel: messages.some(m => m.appel) })).sort((a, b) => b.quand - a.quand); }
  lit(id) { return this._l(this._p(id), null); }
  cree(t) { return { id: randomUUID(), titre: t.replace(/\s+/g, ' ').slice(0, 48) || 'Nouvelle discussion', quand: Date.now(), messages: [] }; }
  garde(d) { d.quand = Date.now(); this._e(this._p(d.id), d); }
  renomme(id, t) { const d = this.lit(id); if (d && t) { d.titre = String(t).slice(0, 80); this._e(this._p(id), d); } return d; }
  efface(id) { for (const i of this.lit(id)?.messages.flatMap(m => [...(m.images || []), ...(m.etapes || []).map(e => e.carte?.im).filter(Boolean)]) || []) fs.rmSync(this.cheminImage(i), { force: true }); fs.rmSync(path.join(this.d, this._p(id)), { force: true }); return true; }
  toutes() { return fs.readdirSync(this.dd).filter(f => f.endsWith('.json')).map(f => this._l(path.join('discussions', f), null)).filter(Boolean); }
}
module.exports = { Donnees, DEFAUT };
