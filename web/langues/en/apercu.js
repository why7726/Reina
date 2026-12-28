// Ses yeux sur ce qu'elle code : la page locale s'ouvre dans une fenêtre invisible et fermée, puis elle la voit comme sur un PC et comme sur un téléphone.
const { BrowserWindow, session } = require('electron'), path = require('path'), { pathToFileURL, fileURLToPath } = require('url');
const dort = ms => new Promise(r => setTimeout(r, ms)), LOCAL = /^(localhost|.*\.local|.*\.internal|.*\.ts\.net|0\.|10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|\[)/i;
let n = 0;
async function apercu(p, signal) {
  const dossier = path.dirname(path.resolve(p)).toLowerCase() + path.sep, ses = session.fromPartition('apercu' + ++n); // rien n'est gardé
  ses.setPermissionRequestHandler((c, q, k) => k(false)); ses.setPermissionCheckHandler(() => false); ses.on('will-download', e => e.preventDefault());
  ses.webRequest.onBeforeRequest((d, k) => { let ok = false; try { const u = new URL(d.url); ok = u.protocol === 'file:' ? path.resolve(fileURLToPath(u)).toLowerCase().startsWith(dossier) : /^(data|blob|devtools):$/.test(u.protocol) || /^https?:$/.test(u.protocol) && d.method === 'GET' && !LOCAL.test(u.hostname); } catch {} k({ cancel: !ok }); });
  const w = new BrowserWindow({ width: 1280, height: 800, show: false, webPreferences: { session: ses, offscreen: true, sandbox: true, contextIsolation: true, nodeIntegration: false } }), c = w.webContents, erreurs = new Set(); const coupe = () => { if (!w.isDestroyed()) w.destroy(); }; signal?.addEventListener('abort', coupe, { once: true });
  c.setAudioMuted(true); c.setWindowOpenHandler(() => ({ action: 'deny' })); c.on('will-navigate', e => e.preventDefault()); c.on('console-message', e => { if (e.level === 'error' && erreurs.size < 8) erreurs.add(String(e.message).slice(0, 200) + (e.lineNumber ? ` (ligne ${e.lineNumber})` : '')); });
  const garde = setTimeout(coupe, 60000);
  try {
    await Promise.race([c.loadURL(pathToFileURL(path.resolve(p)).href), dort(15000)]); c.debugger.attach('1.3'); const cdp = (m, a) => c.debugger.sendCommand(m, a), js = x => c.executeJavaScriptInIsolatedWorld(778, [{ code: x }]);
    const vue = async (l, h, mobile) => { await cdp('Emulation.setDeviceMetricsOverride', { width: l, height: h, deviceScaleFactor: 1, mobile }); await dort(500); // on descend d'abord, pour que les apparitions au défilement se jouent
      await js(`(async () => { const H = Math.min(document.documentElement.scrollHeight, 9000); for (let y = 0; y < H; y += innerHeight * .7) { scrollTo({ top: y, behavior: 'instant' }); await new Promise(r => setTimeout(r, 160)); } scrollTo({ top: 0, behavior: 'instant' }); })()`); await dort(900); };
    const photo = async (l, y, h, scale) => Buffer.from((await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 84, captureBeyondViewport: true, clip: { x: 0, y, width: l, height: h, scale } })).data, 'base64'), haut = () => js('document.documentElement.scrollHeight');
    const examine = () => js(`(() => { const vu = e => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2; }, nom = e => (e.innerText || e.getAttribute('aria-label') || e.className || e.tagName).toString().replace(/\\s+/g, ' ').trim().slice(0, 40); return { deborde: document.documentElement.scrollWidth - innerWidth, qui: [...document.querySelectorAll('body *')].filter(e => { const r = e.getBoundingClientRect(); if (r.right <= innerWidth + 2 || r.width < 3) return false; for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(p).overflowX)) return false; return true; }).slice(0, 4).map(nom), cassees: [...document.images].filter(i => i.complete && !i.naturalWidth).map(i => (i.getAttribute('src') || 'sans adresse').slice(0, 80)).slice(0, 6), petits: [...document.querySelectorAll('button,a')].filter(e => vu(e) && e.getBoundingClientRect().height < 24).length }; })()`);
    await vue(1280, 800, false); const pc = await examine(), H = await haut(), photos = [await photo(1280, 0, 800, .8)]; if (H > 900) photos.push(await photo(1280, 800, Math.min(1700, H - 800), .62));
    await vue(390, 844, true); const tel = await examine(), h = await haut(); photos.push(await photo(390, 0, Math.min(1500, h), .9));
    const s = [...[...erreurs].map(e => 'Erreur : ' + e), ...pc.cassees.map(i => 'Image qui ne s’affiche pas : ' + i)]; if (pc.deborde > 2) s.push(`Sur PC, la page dépasse de ${pc.deborde} px en largeur (${pc.qui.join(', ')})`); if (tel.deborde > 2) s.push(`Sur téléphone, la page dépasse de ${tel.deborde} px en largeur (${tel.qui.join(', ')})`);
    return { photos, soucis: s, hauteur: H };
  } finally { clearTimeout(garde); signal?.removeEventListener('abort', coupe); coupe(); }
}
module.exports = { apercu };
