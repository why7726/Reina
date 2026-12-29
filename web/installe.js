// Tout ce que Reina sait installer toute seule sur un PC neuf : le moteur (llama.cpp), un modèle adapté à la carte graphique, et la dictée (Whisper).
// Chaque gros fichier est vérifié avec son empreinte ; un téléchargement coupé reprend où il en était.
const fs = require('fs'), path = require('path'), { createHash } = require('crypto'), { spawn, execFile } = require('child_process'), os = require('os');
const HF = (r, v, f) => `https://huggingface.co/${r}/resolve/${v}/${f}`;
const MOTEUR = { v: 'b13566', u: 'https://github.com/ggml-org/llama.cpp/releases/download/b13566/llama-b13566-bin-win-vulkan-x64.zip', n: 31121490, s: 'b51f6dad6ce90a99f3edbe7c8baae4c700f1b953788d8a66cc70744712e09d05' };
const UV = { u: 'https://github.com/astral-sh/uv/releases/download/0.14.0/uv-x86_64-pc-windows-msvc.zip', n: 15809813, s: '4599e5fcab7f4eb1c1524c2ead0a95f825971b5d32015cdc22477193b4b7e27f' };
const MUSE = f => HF('meta-models/Muse-Glimmer-1.5-30B-GGUF', '916bf4e6737f6e99751310a7d4c569f21da516aa', f), G12 = f => HF('ggml-org/gemma-4-12B-it-GGUF', '501d13dba70e3c02b1b12c78fd9e6b08ad413960', f), G4 = f => HF('ggml-org/gemma-4-E4B-it-GGUF', '8903cb408c7df39cde2ed15fac397e6d7be92951', f);
const MODELES = [
  { id: 'grand', nom: 'Muse Glimmer 1.5', par: 'Meta', carte: 22, dit: 'Celui avec lequel Reina a été créée. Le plus malin des trois.', f: [
    { f: 'Muse-Glimmer-1.5-30B-INT4-Q4_K.gguf', u: MUSE('Muse-Glimmer-1.5-30B-INT4-Q4_K.gguf'), n: 15686273440, s: 'ded20b3bb3e98b9872a53e6e4c59b4b2e4c77d793c9559ac5c534d415addeb91' },
    { f: 'mmproj-Muse-Glimmer-1.5-30B-INT4.gguf', u: MUSE('mmproj-Muse-Glimmer-1.5-30B-INT4.gguf'), n: 1664293760, s: '7b7ccaf0d05732d42c6c41add16616086cffdf426c7c55b9460db82429da2827' }] },
  { id: 'moyen', nom: 'Gemma 4 12B', par: 'Google', carte: 11, dit: 'Un bon équilibre pour une carte graphique de joueur.', f: [
    { f: 'gemma-4-12B-it-Q4_0.gguf', u: G12('gemma-4-12B-it-Q4_0.gguf'), n: 7219673216, s: '3712b9bd32cae83a22f67ee7a4466d8d7a4f21646ac8a07d19bf9418e8767a70' },
    { f: 'mmproj-gemma-4-12B-it-Q8_0.gguf', u: G12('mmproj-gemma-4-12B-it-Q8_0.gguf'), n: 158987648, s: '6b1088334bda27d7f293dcf426c0efaf1f1f20b65415ea354b695dbed9a0d65d' }] },
  { id: 'petit', nom: 'Gemma 4 E4B', par: 'Google', carte: 7, dit: 'Léger et rapide, pour les petites cartes.', f: [
    { f: 'gemma-4-E4B-it-Q4_0.gguf', u: G4('gemma-4-E4B-it-Q4_0.gguf'), n: 4590807392, s: 'a555b900214b477d8880e7832e0b8925e139b0159640036b09fe472b6f2097f2' },
    { f: 'mmproj-gemma-4-E4B-it-Q8_0.gguf', u: G4('mmproj-gemma-4-E4B-it-Q8_0.gguf'), n: 559874848, s: '9257f21a0f5358204b4a612cff83fad2e56412f4f607f0049331ce60c0cf9d34' }] },
];
// sa voix pour les appels, fabriquée sur la carte graphique (Qwen3-TTS, licence Apache 2.0). Les cartes NVIDIA ont leur moteur à elles, deux fois plus rapide ; AMD et Intel prennent celui de Muse (Vulkan)
const NV = f => 'https://github.com/ggml-org/llama.cpp/releases/download/b13566/' + f, MOTEURNV = [
  { u: NV('llama-b13566-bin-win-cuda-13.5-x64.zip'), n: 239829187, s: '9ea2904067fdbc60d835e99b25f230ba0793d5aba5965e9c8ff654a7fbaf2ef7' },
  { u: NV('cudart-llama-bin-win-cuda-13.5-x64.zip'), n: 426314199, s: 'c2bf4cc202bfbaaa7a0b75f5082457c3811326947bb216059b72839d844e9cba' }];
const TTS = f => HF('super-libre/Qwen3-TTS-12Hz-0.6B-Base-GGUF', 'efeebc21542e1248b991b9716b91a5be228301df', f), VOIX = { id: 'voix-locale', nom: 'Sa voix', f: [
  { f: 'Qwen3-TTS-12Hz-0.6B-Base-Q4_K_M.gguf', u: TTS('Qwen3-TTS-12Hz-0.6B-Base-Q4_K_M.gguf'), n: 361028672, s: 'f1767a8cb39928cc3012cfebd92ee2501b071a5aeaeae11903774d81aa331480' },
  { f: 'mmproj-Qwen3-TTS-12Hz-0.6B-Base-bf16.gguf', u: TTS('mmproj-Qwen3-TTS-12Hz-0.6B-Base-bf16.gguf'), n: 760588192, s: 'c9064f17ad63b06db1ef8b94c4ef67b7985d38cb21a3f3c615b95da13eda73e9' }] };
const PAQUETS = ['faster-whisper==1.2.1', 'ctranslate2==4.9.5', 'numpy==2.5.5', 'huggingface_hub==2.8.0', 'onnxruntime==1.32.0', 'av==19.1.0', 'tokenizers==0.23.3'], NVIDIA = ['nvidia-cublas-cu12==12.9.2.10', 'nvidia-cudnn-cu12==9.29.0.40'];
const somme = m => m.f.reduce((n, x) => n + x.n, 0), attends = ms => new Promise(r => setTimeout(r, ms));
const poids = d => { let n = 0; try { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) n += poids(p); else if (e.isFile()) try { n += fs.statSync(p).size; } catch {} } } catch {} return n; };
const commande = (f, a, o = {}) => new Promise((k, non) => execFile(f, a, { windowsHide: true, maxBuffer: 1e7, ...o }, (e, s, r) => e ? non(Object.assign(e, { dit: String(r || s || e.message).slice(-400) })) : k(String(s))));
const TAR = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe');

class Installe {
  constructor({ d, local, log, tous, fini }) { Object.assign(this, { d, local, log, tous, fini }); this.t = null; this.file = []; this.f = path.join(d, 'installe.json');
    // l'application a été fermée en plein milieu : elle reprend, sauf si c'est la personne qui avait mis en pause
    try { const x = JSON.parse(fs.readFileSync(this.f, 'utf8')), [a, ...r] = x.l; this.file = r; const m = MODELES.find(q => q.id === a.id); this.t = { ...a, nom: m?.nom || '', etat: 'pause', dit: '', fait: m ? m.f.reduce((n, x) => n + this.deja(path.join(a.dossier ? path.join(a.dossier, 'Reina') : path.join(this.d, 'modeles'), m.id, x.f)), 0) : 0, total: m ? somme(m) + MOTEUR.n : 1 }; if (!x.pause) setTimeout(() => this.lance(a).catch(e => log('installation : ' + e.message)), 4000); } catch {} }
  note() { try { if (!this.t || this.t.etat === 'fini') fs.rmSync(this.f, { force: true }); else { const { quoi, id, dossier } = this.t; fs.writeFileSync(this.f, JSON.stringify({ pause: this.t.etat === 'pause' && !this.quitte, l: [{ quoi, id, dossier }, ...this.file] })); } } catch {} }
  // les fichiers de sa voix locale, une fois installés
  get voix() { const D = path.join(this.d, VOIX.id), [modele, yeux] = VOIX.f.map(x => path.join(D, x.f)), M = path.join(this.d, 'moteur', MOTEUR.v), nv = M + '-nvidia'; return { modele, yeux, exe: path.join(fs.existsSync(path.join(nv, 'pret')) ? nv : M, 'llama-server.exe') }; }
  get aVoix() { return Object.values(this.voix).every(f => fs.existsSync(f)) && fs.existsSync(path.join(path.dirname(this.voix.exe), 'pret')); }
  get python() { const p = path.join(this.d, 'oreille', 'env', 'Scripts', 'python.exe'); return fs.existsSync(path.join(this.d, 'oreille', 'pret')) ? p : ''; }
  // la carte graphique, sa mémoire et le processeur : lus sur ce PC, envoyés nulle part
  async pc() { if (this._pc) return this._pc; let c = []; try { c = JSON.parse(await commande('powershell.exe', ['-NoProfile', '-Command', "ConvertTo-Json -Compress @(Get-ItemProperty 'HKLM:\\SYSTEM\\CurrentControlSet\\Control\\Class\\{4d36e968-e325-11ce-bfc1-08002be10318}\\0*' -ErrorAction SilentlyContinue | Where-Object { $_.'HardwareInformation.qwMemorySize' } | ForEach-Object { @{ nom = $_.DriverDesc; o = [double]$_.'HardwareInformation.qwMemorySize' } })"], { timeout: 15000 })); } catch {}
    c = (Array.isArray(c) ? c : [c]).filter(x => x?.o).sort((a, b) => b.o - a.o); const g = c[0]; return this._pc = { carte: g ? String(g.nom).slice(0, 80) : '', go: g ? Math.round(g.o / 2 ** 30) : 0, nvidia: c.some(x => /nvidia/i.test(x.nom)), ram: Math.round(os.totalmem() / 2 ** 30) }; }
  libre(d) { for (let p = path.resolve(d); ; p = path.dirname(p)) { try { const s = fs.statfsSync(p); return s.bavail * s.bsize; } catch { if (path.dirname(p) === p) return 0; } } }
  async etat() { const pc = await this.pc(), m = MODELES.find(x => pc.go >= x.carte), dos = path.join(this.d, 'modeles'); return { windows: process.platform === 'win32' && process.arch === 'x64', pc, conseil: m?.id || '', dossier: dos, libre: this.libre(dos), modeles: MODELES.map(({ id, nom, par, carte, dit, f }) => ({ id, nom, par, carte, dit, taille: somme({ f }) + MOTEUR.n, ok: pc.go >= carte })), dictee: { prete: !!this.python || fs.existsSync(path.join(__dirname, 'oreille-env')), taille: pc.nvidia ? 4.5e9 : 1.1e9 }, voix: { prete: this.aVoix, taille: this.total(VOIX, pc), ok: pc.go >= 12 }, travail: this.vue() }; }
  vue() { const t = this.t; return t && { quoi: t.quoi, nom: t.nom, dit: t.dit, fait: t.fait, total: t.total, etat: t.etat, erreur: t.erreur, vite: t.vite || 0, id: t.id, dossier: t.dossier, suite: this.file.map(x => x.quoi) }; }
  montre(force) { const n = Date.now(); if (!force && n - (this.vu || 0) < 700) return; this.vu = n; this.tous({ t: 'installe', x: this.vue() }); }
  stop(quitte) { this.quitte = quitte === true; if (this.t?.etat === 'cours') { this.t.etat = 'pause'; this.t.ab.abort(); this.note(); this.montre(true); } return this.vue(); }

  total(m, pc) { return somme(m) + (m === VOIX && pc.nvidia ? MOTEURNV.reduce((n, x) => n + x.n, 0) : MOTEUR.n); }
  async lance({ quoi, id, dossier }) {
    if (process.platform !== 'win32' || process.arch !== 'x64') throw new Error('Cette installation marche seulement sur Windows.'); if (this.t?.etat === 'cours') { if (this.t.quoi === quoi) throw new Error('Une installation est déjà en cours.'); this.file = [{ quoi, id, dossier }]; this.note(); this.montre(true); return this.vue(); }
    const m = quoi === 'voix' ? VOIX : quoi === 'modele' && MODELES.find(x => x.id === id); if (quoi !== 'dictee' && !m) throw new Error('installation inconnue'); const pc = await this.pc(); let D = quoi === 'voix' ? this.d : path.join(this.d, 'modeles'); if (quoi === 'modele' && dossier) { D = path.resolve(String(dossier)); if (!path.isAbsolute(String(dossier)) || !fs.existsSync(D)) throw new Error('Ce dossier n’existe pas.'); D = path.join(D, 'Reina'); }
    const T = { quoi, nom: m ? m.nom : '', id, dossier, etat: 'cours', dit: 'prepare', fait: 0, total: m ? this.total(m, pc) : pc.nvidia ? 4.5e9 : 1.1e9, ab: new AbortController() }, la = m ? m.f.reduce((n, x) => n + this.deja(path.join(D, m.id, x.f)), 0) : 0;
    if (this.libre(m ? D : this.d) < (T.total - la) * (m ? 1.02 : 1.7) + 1e9) throw new Error(`Il manque de la place : il faut environ ${Math.ceil((T.total * (m ? 1.02 : 1.7) + 1e9) / 1e9)} Go libres sur ce disque.`);
    this.t = T; this.file = this.file.filter(x => x.quoi !== quoi); this.note(); this.montre(true); (m === VOIX ? this.laVoix(T, pc) : m ? this.modele(T, m, D) : this.dictee(T, pc)).then(() => { T.etat = 'fini'; T.fait = T.total; this.log('installé : ' + (T.nom || 'dictée')); }, e => { if (T.etat === 'pause') return; T.etat = 'rate'; T.erreur = e.simple || (e.code === 'ENOSPC' ? 'Il n’y a plus de place sur ce disque.' : 'L’installation s’est arrêtée. Vérifie ta connexion internet, puis réessaie : elle reprendra au même endroit.'); this.log('installation : ' + e.message + ' ' + (e.dit || '')); }).finally(() => { if (!this.quitte) this.note(); this.montre(true); if (T.etat === 'fini' && this.file.length) this.lance(this.file.shift()).catch(e => { this.t = { ...this.t, quoi: 'dictee', nom: '', etat: 'rate', erreur: e.message }; this.montre(true); }); });
    return this.vue(); }
  deja(p) { for (const f of [p, p + '.part']) try { return fs.statSync(f).size; } catch {} return 0; }

  // un fichier, avec reprise après une coupure et vérification à la fin
  async prend(T, { u, s }, p) {
    fs.mkdirSync(path.dirname(p), { recursive: true }); const base = T.fait, part = p + '.part'; if (fs.existsSync(p)) { T.fait = base + fs.statSync(p).size; return; }
    for (let essai = 0, faux = 0; ; essai++) { let h = createHash('sha256'), n = 0, avance = 0; try {
      if (fs.existsSync(part)) for await (const b of fs.createReadStream(part, { highWaterMark: 1 << 22, signal: T.ab.signal })) { h.update(b); n += b.length; } T.fait = base + n; this.montre();
      const mur = new AbortController(), coupe = () => mur.abort(); T.ab.signal.addEventListener('abort', coupe, { once: true }); let garde = setTimeout(coupe, 45000), sortie; try {
        const r = await fetch(u, { headers: { 'User-Agent': 'Reina', ...(n ? { Range: `bytes=${n}-` } : {}) }, signal: mur.signal }); if (r.status !== 416) { if (!r.ok) throw new Error('réponse ' + r.status); if (n && r.status !== 206) { h = createHash('sha256'); n = 0; T.fait = base; }
          sortie = fs.createWriteStream(part, { flags: n ? 'a' : 'w' }); let souci; sortie.on('error', e => { souci = e; mur.abort(); }); let t0 = Date.now(), n0 = T.fait;
          for await (const b of r.body) { if (souci) throw souci; clearTimeout(garde); garde = setTimeout(coupe, 45000); h.update(b); n += b.length; avance += b.length; T.fait = base + n; if (!sortie.write(b)) await new Promise((k, non) => { sortie.once('drain', k); mur.signal.addEventListener('abort', () => non(souci || new Error('coupé')), { once: true }); }); const q = Date.now() - t0; if (q > 3000) { T.vite = (T.fait - n0) / q * 1000; t0 = Date.now(); n0 = T.fait; } this.montre(); }
          if (souci) throw souci; }
      } finally { clearTimeout(garde); T.ab.signal.removeEventListener('abort', coupe); if (sortie) await new Promise(k => { sortie.destroyed ? k() : sortie.end(k); sortie.on('close', k); sortie.on('error', k); }); }
      if (h.digest('hex') !== s) { fs.rmSync(part, { force: true }); faux++; throw new Error('empreinte fausse'); } fs.renameSync(part, p); return;
    } catch (e) { if (T.ab.signal.aborted || e.code === 'ENOSPC') throw e; if (avance > 5e6) essai = 0; if (essai >= 6 || faux > 1) throw e; T.vite = 0; this.log('téléchargement coupé, je reprends : ' + e.message); await attends(Math.min(30000, 1500 * 2 ** essai)); if (T.ab.signal.aborted) throw e; } } }
  async ouvre(z, d) { fs.mkdirSync(d, { recursive: true }); await commande(TAR, ['-xf', z, '-C', d]); fs.rmSync(z, { force: true }); }

  async laVoix(T, pc) {
    const M = path.join(this.d, 'moteur', MOTEUR.v + '-nvidia'), pret = path.join(M, 'pret'); T.dit = 'moteur'; if (!pc.nvidia) await this.moteur(T); else if (!fs.existsSync(pret)) { const z = MOTEURNV.map((x, i) => `${M}-${i}.zip`); for (const [i, x] of MOTEURNV.entries()) await this.prend(T, x, z[i]); for (const x of z) await this.ouvre(x, M);
      let l = ''; try { l = await commande(path.join(M, 'llama-server.exe'), ['--list-devices'], { timeout: 60000, cwd: M }); } catch (e) { throw Object.assign(e, { simple: 'Il manque un composant de Windows, « Visual C++ Redistributable ». Installe-le depuis aka.ms/vs/17/release/vc_redist.x64.exe, puis réessaie.' }); } if (!/CUDA\d/.test(l)) throw Object.assign(new Error('CUDA absent'), { simple: 'Ta carte NVIDIA n’est pas reconnue. Mets à jour son pilote, puis réessaie.' }); fs.writeFileSync(pret, ''); }
    T.fait = this.total(VOIX, pc) - somme(VOIX); T.dit = 'voix'; for (const x of VOIX.f) await this.prend(T, x, path.join(this.d, VOIX.id, x.f)); this.fini('voix'); }
  async moteur(T) {
    const M = path.join(this.d, 'moteur', MOTEUR.v), exe = path.join(M, 'llama-server.exe'); T.dit = 'moteur'; if (!fs.existsSync(path.join(M, 'pret'))) { const z = M + '.zip'; await this.prend(T, MOTEUR, z); await this.ouvre(z, M); try { await commande(exe, ['--version'], { timeout: 30000, cwd: M }); } catch (e) { throw Object.assign(e, { simple: 'Il manque un composant de Windows, « Visual C++ Redistributable ». Installe-le depuis aka.ms/vs/17/release/vc_redist.x64.exe, puis réessaie.' }); } fs.writeFileSync(path.join(M, 'pret'), ''); } T.fait = MOTEUR.n; return exe; }
  async modele(T, m, D) {
    const exe = await this.moteur(T); T.dit = 'modele'; for (const x of m.f) await this.prend(T, x, path.join(D, m.id, x.f)); this.local.prendsFichier({ modele: path.join(D, m.id, m.f[0].f), exe }); this.local.renomme(m.nom); this.fini('modele'); }

  // la dictée : son propre Python, rangé dans le dossier de Reina, sans toucher à celui du PC
  async dictee(T, pc) {
    const O = path.join(this.d, 'oreille'), u = path.join(O, 'outils'), uv = path.join(u, 'uv.exe'), env = path.join(O, 'env'), py = path.join(env, 'Scripts', 'python.exe'), E = { ...process.env, UV_CACHE_DIR: path.join(O, 'cache'), UV_PYTHON_INSTALL_DIR: path.join(O, 'python'), UV_PYTHON_PREFERENCE: 'only-managed', UV_NO_CONFIG: '1', UV_NO_PROGRESS: '1', UV_LINK_MODE: 'copy', UV_PYTHON_INSTALL_REGISTRY: '0', UV_PYTHON_INSTALL_BIN: '0', HF_HOME: path.join(O, 'hf'), HF_HUB_DISABLE_TELEMETRY: '1', HF_HUB_DISABLE_SYMLINKS_WARNING: '1', PYTHONIOENCODING: 'utf-8' }; delete E.PYTHONHOME; delete E.PYTHONPATH; delete E.VIRTUAL_ENV; delete E.HF_HUB_OFFLINE;
    fs.rmSync(path.join(O, 'pret'), { force: true }); T.dit = 'outils'; if (!fs.existsSync(uv)) { await this.prend(T, UV, path.join(O, 'uv.zip')); await this.ouvre(path.join(O, 'uv.zip'), u); }
    const suit = setInterval(() => { T.fait = Math.min(T.total * .98, Math.max(T.fait, poids(O))); this.montre(); }, 2000), fais = (f, a) => commande(f, a, { env: E, signal: T.ab.signal, timeout: 36e5 }); try {
      await fais(uv, ['venv', '--allow-existing', '--python', '3.12', env]); T.dit = 'dictee'; await fais(uv, ['pip', 'install', '--python', py, '--only-binary', ':all:', ...PAQUETS, ...(pc.nvidia ? NVIDIA : [])]);
      T.dit = 'ecoute'; for (const x of ['small', ...(pc.nvidia ? ['large-v3-turbo'] : [])]) await fais(py, ['-c', 'import sys; from faster_whisper import download_model; download_model(sys.argv[1])', x]);
    } finally { clearInterval(suit); } fs.rmSync(path.join(O, 'cache'), { recursive: true, force: true }); fs.writeFileSync(path.join(O, 'pret'), ''); this.fini('dictee', pc); }
}
module.exports = { Installe, MODELES };
