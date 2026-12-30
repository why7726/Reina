// Sa voix fabriquée sur la carte graphique, pour les appels : un petit modèle (Qwen3-TTS) que llama-server allume quand on l'appelle et éteint après. Rien ne sort du PC.
// Le modèle s'installe depuis Réglages, Appel. Sa voix de départ (public/voix) a été inventée de toutes pièces, ce n'est la voix de personne ; un extrait posé dans donnees/voix-locale/<voix>.mp3, avec son texte à côté (.txt), la remplace.
const { spawn, execFile } = require('child_process'), fs = require('fs'), path = require('path');
const PLACE = 2600, GARDE = 90000, LG = require('./langue').l === 'en' ? 'en' : 'fr'; // mémoire libre demandée avant de s'allumer (Mo) ; temps gardé allumé après un appel (ms)
const lit = (f, a) => new Promise(k => execFile(f, a, { windowsHide: true, timeout: 12000 }, (e, x) => k(e ? NaN : Math.max(...String(x).trim().split(/\s+/).map(Number)))));
// la mémoire libre : dite par NVIDIA, sinon la taille de la carte moins ce que Windows voit d'occupé
async function libre(carte) { const n = await lit('nvidia-smi', ['--query-gpu=memory.free', '--format=csv,noheader,nounits']); if (n >= 0) return n; if (process.platform === 'darwin') return Math.round(require('os').totalmem() / 1048576 * .3); if (process.platform !== 'win32') { let m = 0; try { for (const c of fs.readdirSync('/sys/class/drm').filter(x => /^card\d+$/.test(x))) { const v = f => +fs.readFileSync(`/sys/class/drm/${c}/device/${f}`, 'utf8'); try { m = Math.max(m, Math.round((v('mem_info_vram_total') - v('mem_info_vram_used')) / 1048576)); } catch {} } } catch {} return m || (await carte()).go * 512; } const o = await lit('powershell.exe', ['-NoProfile', '-Command', '[long](Get-CimInstance Win32_PerfFormattedData_GPUPerformanceCounters_GPUAdapterMemory | Measure-Object DedicatedUsage -Maximum).Maximum']), g = (await carte()).go; return o >= 0 ? Math.max(0, Math.round(g * 1024 - o / 1048576)) : 0; }
class VoixLocale {
  constructor(o) { Object.assign(this, o); this.port = +process.env.REINA_PORT_VOIX || 8766; this.etat = 'eteint'; this.file = Promise.resolve(); }
  extrait() { try { let f = path.join(this.d, 'voix-locale', String(this.voix() || 'voix').replace(/[^\w-]/g, '')); if (!fs.existsSync(f + '.mp3')) f = path.join(__dirname, 'public', 'voix', LG); const son = f + '.mp3'; if (this.ex?.son !== son) this.ex = { son, b: fs.readFileSync(son).toString('base64'), texte: fs.readFileSync(f + '.txt', 'utf8').trim() }; return this.ex; } catch { return null; } }
  dispo() { return !!(this.installe.aVoix && this.extrait()); }
  get prete() { return this.etat === 'pret'; }
  async allume() {
    clearTimeout(this.fin); if (this.etat !== 'eteint' || !this.dispo()) return; this.etat = 'charge'; const t0 = Date.now(), l = await libre(() => this.installe.pc()); if (this.etat !== 'charge') return;
    if (l < PLACE) { this.etat = 'eteint'; return this.log(`voix locale : pas la place sur la carte (${l} Mo libres, il en faut ${PLACE}), je garde fish.audio`); }
    const { exe, modele, yeux } = this.installe.voix, p = this.p = spawn(exe, ['-m', modele, '--mmproj', yeux, '-c', '768', '-b', '128', '-ub', '128', '-np', '1', '-ngl', '99', '-fit', 'off', '--cache-ram', '0', '--tts-lang', LG, '--host', '127.0.0.1', '--port', String(this.port)], { cwd: path.dirname(exe), stdio: 'ignore', windowsHide: true });
    const mort = c => { if (this.p !== p) return; this.p = null; this.etat = 'eteint'; this.log('voix locale arrêtée ' + c); }; p.on('exit', mort); p.on('error', e => mort(e.message));
    while (this.p === p && Date.now() - t0 < 60000) { try { if ((await fetch(`http://127.0.0.1:${this.port}/health`, { signal: AbortSignal.timeout(900) })).ok) break; } catch {} await new Promise(r => setTimeout(r, 300)); } if (this.p !== p) return;
    try { for await (const _ of this.flux('Oui.', AbortSignal.timeout(150000))); } catch (e) { if (this.p === p) { this.log('voix locale : ' + e.message); this.eteint(); } return; } // un mot dans le vide : le premier est toujours lent, surtout la toute première fois sur AMD et Intel
    if (this.p === p) { this.etat = 'pret'; this.log(`voix locale prête en ${((Date.now() - t0) / 1000).toFixed(1)} s`); }
  }
  eteint() { clearTimeout(this.fin); const p = this.p; this.p = null; this.etat = 'eteint'; p?.kill(); }
  bientot() { clearTimeout(this.fin); if (this.etat !== 'eteint') { this.fin = setTimeout(() => { this.log('voix locale : appel fini, carte graphique libérée'); this.eteint(); }, GARDE); this.fin.unref?.(); } }
  async *flux(texte, signal) {
    const e = this.extrait(), r = await fetch(`http://127.0.0.1:${this.port}/tts`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal, body: JSON.stringify({ input: texte, lang: LG, speaker_ref_b64: e.b, speaker_ref_text: e.texte, stream: true, response_format: 'pcm16', seed: 7, n_predict: Math.min(500, 40 + Math.round(texte.length * 1.7)) }) });
    if (!r.ok) throw new Error('voix locale ' + r.status + ' ' + (await r.text()).slice(0, 150)); yield* r.body;
  }
  // une phrase à la fois. Le tout premier éclat (80 ms) attend la suite, sinon elle bégaie
  coule(texte, morceau, signal) {
    const x = texte.replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim(), suite = this.file.then(async () => {
      if (!x || !this.prete || signal.aborted) return false; let n = 0, garde = Buffer.alloc(0), parti = false; const t0 = Date.now();
      try { for await (const b of this.flux(x, AbortSignal.any([signal, AbortSignal.timeout(60000)]))) { garde = Buffer.concat([garde, b]); if (!parti && garde.length < 24000) continue; const pair = garde.length & ~1; if (!parti) { parti = true; this.log(`voix locale : premier son en ${Date.now() - t0} ms`); } if (pair) { morceau(garde.subarray(0, pair)); n += pair; } garde = garde.subarray(pair); }
        if (garde.length > 1) { morceau(garde.subarray(0, garde.length & ~1)); n += garde.length; } } catch (e) { if (!signal.aborted) this.log('voix locale : ' + e.message); } return n > 0; });
    this.file = suite.catch(() => {}); return suite;
  }
}
module.exports = { VoixLocale };
