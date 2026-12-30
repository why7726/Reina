// La caméra pendant l'appel : il la voit en petit, elle reçoit une image au moment où il finit sa phrase. Jamais de vidéo envoyée, jamais rien quand la caméra est éteinte.
export function camera(A, { $, bulle, tic, ic, TEL }) {
  const boite = $('#cam'), v = boite.querySelector('video'), b = $('#a-cam'); let flux = null, cote = TEL ? 'environment' : 'user', avant = null, essai = 0;
  const tient = () => flux?.getVideoTracks()[0]?.readyState === 'live', coupe = () => { flux?.getTracks().forEach(t => t.stop()); flux = null; v.srcObject = null; };
  const peint = () => { boite.hidden = !flux; b.setAttribute('aria-pressed', !!flux); };
  const refus = e => e.name === 'NotAllowedError' ? TEL ? 'La caméra est bloquée. Autorise-la pour Reina, ou mets l’application à jour.' : 'La caméra est bloquée. Autorise-la dans les réglages de ton ordinateur, partie Confidentialité.' : ['NotFoundError', 'OverconstrainedError'].includes(e.name) ? 'Aucune caméra trouvée.' : e.name === 'NotReadableError' ? 'La caméra est déjà prise par un autre logiciel.' : 'Caméra : ' + e.message;
  async function allume() {
    if (!A.R.vision) return bulle('Sa vision est coupée dans les réglages.'); if (A.etat.muse === 'pret' && !A.etat.voit) return bulle('Son cerveau actuel ne sait pas voir les images.');
    const n = ++essai; coupe(); let f; try { f = await navigator.mediaDevices.getUserMedia({ video: { facingMode: cote, width: { ideal: 1280 }, height: { ideal: 960 } } }); } catch (e) { if (n === essai) { peint(); bulle(refus(e)); } return; }
    if (n !== essai || !document.body.classList.contains('en-appel')) return f.getTracks().forEach(t => t.stop());
    flux = f; avant = null; v.srcObject = f; const p = f.getVideoTracks()[0]; p.onended = () => { if (flux === f) ferme(); }; boite.classList.toggle('miroir', (p.getSettings().facingMode || cote) === 'user'); peint(); tic(760, .08, .03, 1100); v.play().catch(() => {});
    const l = (await navigator.mediaDevices.enumerateDevices().catch(() => [])).filter(d => d.kind === 'videoinput'); $('#cam-tourne').hidden = l.length < 2 || !TEL; }
  function ferme() { essai++; coupe(); peint(); }
  // rien n'a bougé depuis la dernière image : elle l'a déjà sous les yeux, inutile de la renvoyer
  const pareil = c => { const p = document.createElement('canvas'); p.width = 24; p.height = 18; const x = p.getContext('2d'); x.drawImage(c, 0, 0, 24, 18); const d = x.getImageData(0, 0, 24, 18).data, g = []; for (let i = 0; i < d.length; i += 4) g.push(d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11); const e = avant ? g.reduce((n, q, i) => n + Math.abs(q - avant[i]), 0) / g.length : 99; return { g, e }; };
  // l'image est figée tout de suite, puis envoyée au PC seulement si la phrase est comprise
  function fige() { if (!tient() || !v.videoWidth) return null; const k = Math.min(1, 896 / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement('canvas'); c.width = v.videoWidth * k; c.height = v.videoHeight * k; c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); return c; }
  async function donne(c, texte) { if (!c) return; const { g, e } = pareil(c); if (e < 5 && !/(?<![\p{L}])(regarde\w*|voi[ts]|voyez|montre\w*|ça|ceci|celui|celle|cette?|look\w*|see|this|that|here|what)(?![\p{L}])/iu.test(texte)) return;
    try { const r = await fetch('/api/image', { method: 'POST', body: await new Promise(k => c.toBlob(k, 'image/jpeg', .84)) }), j = await r.json(); if (!r.ok) throw new Error(j.erreur); avant = g; boite.classList.remove('vu'); void boite.offsetWidth; boite.classList.add('vu'); return [j.id]; } catch (x) { bulle('Elle n’a pas pu voir : ' + x.message); } }
  b.onclick = () => flux ? (ferme(), tic(520, .06, .03, 400)) : allume(); $('#cam-tourne').onclick = () => { cote = cote === 'user' ? 'environment' : 'user'; allume(); };
  document.addEventListener('visibilitychange', () => { if (TEL && document.hidden && flux) ferme(); });
  return { ferme, fige, donne };
}
