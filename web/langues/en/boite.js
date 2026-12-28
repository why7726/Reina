// Reina dans sa propre machine (Docker, NAS, petit serveur) : le même cerveau et les mêmes outils, sans fenêtre. On lui parle depuis un navigateur ou le téléphone.
if (require('./langue').entre(module)) return;
const { app, nativeImage } = require('electron'), fs = require('fs'), fsp = fs.promises, path = require('path'), { randomBytes, createCipheriv, createDecipheriv } = require('crypto');
const D = process.env.REINA_DONNEES, F = process.env.REINA_FICHIERS || '/fichiers', P = '/partage';
app.setPath('userData', path.join(D, 'fenetre')); app.commandLine.appendSwitch('disable-dev-shm-usage'); app.commandLine.appendSwitch('disable-gpu'); app.disableHardwareAcceleration();
// les clés et mots de passe sont chiffrés ; la clé qui les ouvre reste dans /donnees, que ses commandes ne peuvent pas lire
const fc = path.join(D, 'cle.bin'); if (!fs.existsSync(fc)) fs.writeFileSync(fc, randomBytes(32), { mode: 0o600 }); const cle = fs.readFileSync(fc); if (cle.length !== 32) throw new Error('cle.bin est abîmée');
const chiffre = t => { const n = randomBytes(12), c = createCipheriv('aes-256-gcm', cle, n), x = Buffer.concat([c.update(String(t), 'utf8'), c.final()]); return Buffer.concat([n, c.getAuthTag(), x]).toString('base64'); };
const dechiffre = t => { const b = Buffer.from(t, 'base64'), d = createDecipheriv('aes-256-gcm', cle, b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28)); return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8'); };
const VIEUX = { Desktop: 'Bur' + 'eau', Downloads: 'Téléchar' + 'gements', Pictures: 'Ima' + 'ges' }, dos = k => { const v = [k, VIEUX[k], Object.keys(VIEUX).find(x => VIEUX[x] === k)].find(n => n && fs.existsSync(path.join(F, n))); return path.join(F, v || k); }; // changer de langue garde les mêmes dossiers
const perso = ['Desktop', 'Documents', 'Downloads', 'Pictures']; for (const k of perso) fs.mkdirSync(dos(k), { recursive: true });
const dossiers = () => { const r = Object.fromEntries(perso.map(k => [k, dos(k)])); try { for (const e of fs.readdirSync(P, { withFileTypes: true })) if (e.isDirectory() && !r[e.name]) r[e.name] = path.join(P, e.name); } catch {} return r; };

app.on('window-all-closed', () => {}); // une page fermée ne l'éteint pas
app.whenReady().then(async () => {
  const s = require('./serveur'); Object.defineProperty(s.bureau, 'dossiers', { get: dossiers });
  Object.assign(s.bureau, { chiffre, dechiffre, notifie: () => {}, agent: () => {}, inactif: () => 0, relance: () => { s.ferme(); setTimeout(() => app.exit(0), 300); }, // Docker la rallume aussitôt
   
    corbeille: async p => { const z = path.join(F, 'Trash', new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-') + ' ' + path.basename(p)); await fsp.mkdir(path.dirname(z), { recursive: true }); try { await fsp.rename(p, z); } catch (e) { if (e.code !== 'EXDEV') throw e; await fsp.cp(p, z, { recursive: true, errorOnExist: true }); await fsp.rm(p, { recursive: true }); } },
    image: async p => { const i = nativeImage.createFromPath(p); if (i.isEmpty()) throw new Error('unreadable image'); const { width: l, height: h } = i.getSize(), k = Math.min(1, 1536 / Math.max(l, h)); return (k < 1 ? i.resize({ width: Math.round(l * k), quality: 'good' }) : i).toJPEG(88); },
    pc: new (require('./navigateur').Navigateur)(x => console.log(x), s.surPc), apercu: require('./apercu').apercu });
  await s.pret; s.agent.regle(true);
}).catch(e => { console.error(e); app.exit(1); });
