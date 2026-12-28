// La signature des mises à jour. La clé privée reste dans telephone/cle (jamais publiée) : sans elle, personne ne peut faire passer un faux programme pour Reina, même en volant le compte GitHub.
import { generateKeyPairSync, createPrivateKey, createPublicKey, sign } from 'crypto'; import fs from 'fs'; import path from 'path';
const F = path.join(import.meta.dirname, 'telephone', 'cle', 'maj.pem');
if (!fs.existsSync(F)) fs.writeFileSync(F, generateKeyPairSync('ed25519').privateKey.export({ type: 'pkcs8', format: 'pem' }), { flag: 'wx', mode: 0o600 });
const k = createPrivateKey(fs.readFileSync(F)); export const publique = createPublicKey(k).export({ type: 'spki', format: 'der' }).toString('base64'); export const signe = b => sign(null, b, k).toString('base64');
