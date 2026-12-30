// Ses yeux sur une page : trouver tout ce qui se clique, même déguisé, savoir où c'est, et coller les numéros sur l'image. Rien n'est écrit dans la page : les étiquettes sont dessinées sur la photo.
const { nativeImage } = require('electron');

// mis en tête du code lu dans la page (monde à part). Traverse les composants fermés à querySelectorAll et les cadres du même site.
const OUTILS = String.raw`
  const net = s => (s || '').replace(/\s+/g, ' ').trim(), st = e => (e.ownerDocument.defaultView || window).getComputedStyle(e);
  const vu = e => { const r = e.getBoundingClientRect(), c = st(e); return r.width > 3 && r.height > 3 && c.visibility !== 'hidden' && c.display !== 'none' && c.opacity !== '0' && !e.closest('[aria-hidden=true],[inert]'); };
  const SEL = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=link],[role=tab],[role=menuitem],[role=menuitemradio],[role=menuitemcheckbox],[role=option],[role=checkbox],[role=radio],[role=switch],[role=combobox],[role=treeitem],[contenteditable=true],[contenteditable=""]';
  const partout = () => { const l = [], va = (r, d) => { for (const e of r.querySelectorAll('*')) { if (l.length > 16000) return; l.push(e); if (e.shadowRoot) va(e.shadowRoot, d); if (e.tagName === 'IFRAME' && d < 3) try { const x = e.contentDocument; if (x && x.body && vu(e)) va(x, d + 1); } catch (_) {} } }; va(document, 0); return l; };
  const coche = e => e.tagName === 'INPUT' && (e.type === 'checkbox' || e.type === 'radio') || /^(checkbox|radio|switch|menuitemradio|menuitemcheckbox)$/.test(e.getAttribute('role') || '');
  // une case invisible est presque toujours peinte par son étiquette : c'est elle qu'on vise
  const zone = e => { if (vu(e)) return e; if (!coche(e)) return null; const l = [...(e.labels || [])].find(vu); if (l) return l; for (let p = e.parentElement, i = 0; p && i < 3; i++, p = p.parentElement) if (vu(p) && p.querySelectorAll('input').length === 1 && p.getBoundingClientRect().height < 140) return p; return null; };
  const rect = e => { let r = [...e.getClientRects()].find(q => q.width > 3 && q.height > 3) || e.getBoundingClientRect(), x = r.left, y = r.top; for (let v = e.ownerDocument.defaultView; v && v !== window && v.frameElement; v = v.parent) { const f = v.frameElement.getBoundingClientRect(); x += f.left + v.frameElement.clientLeft; y += f.top + v.frameElement.clientTop; } return { x, y, w: r.width, h: r.height }; };
  const sous = (x, y) => { let d = document, e = null; for (let i = 0; i < 8; i++) { const q = d.elementFromPoint(x, y); if (!q || q === e) break; e = q; if (q.shadowRoot) { d = q.shadowRoot; continue; } if (q.tagName === 'IFRAME') try { const c = q.contentDocument; if (c && c.body) { const f = q.getBoundingClientRect(); x -= f.left + q.clientLeft; y -= f.top + q.clientTop; d = c; continue; } } catch (_) {} break; } return e; };
  const dans = (a, b) => { for (let e = b; e; e = e.parentNode || e.host) if (e === a) return true; return false; };
  // un point de l'élément que rien ne recouvre, ou null
  const point = e => { const z = zone(e); if (!z) return null; const r = rect(z); for (const [fx, fy] of [[.5, .5], [.2, .5], [.8, .5], [.5, .25], [.5, .75]]) { const x = r.x + r.w * fx, y = r.y + r.h * fy; if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue; const q = sous(x, y); if (q && (dans(z, q) || dans(e, q) || [...(e.labels || [])].some(l => dans(l, q)))) return [x, y]; } return null; };
  const cache = e => !!globalThis.__s?.has(e) || e.type === 'password' || /cc-|one-time|current-password|new-password/.test(e.autocomplete || '') || /pass(word|e)|cvv|cvc|crypto|iban|card.?num|num.?carte|carte.?banc/i.test([e.name, e.id, e.placeholder, e.getAttribute('aria-label')].join(' '));
  const parId = e => net((e.getAttribute('aria-labelledby') || '').split(/\s+/).filter(Boolean).map(i => (e.getRootNode().getElementById?.(i) || {}).innerText || '').join(' '));
  const nom = e => { let n = net(e.getAttribute('aria-label') || parId(e) || (e.labels && e.labels[0] && e.labels[0].innerText) || (e.tagName === 'SELECT' ? '' : e.innerText) || e.placeholder || e.title || (e.querySelector('img[alt]') || {}).alt || (e.querySelector('svg title') || {}).textContent || e.getAttribute('data-tooltip') || (/^(submit|button|reset)$/.test(e.type) ? e.value : ''));
    if (!n && coche(e)) for (let p = e.parentElement, i = 0; p && i < 4 && !n; i++, p = p.parentElement) { if (p.querySelectorAll('input[type=radio],input[type=checkbox]').length > 1) { const s = e.nextElementSibling || e.nextSibling; n = net(s && (s.innerText || s.nodeValue)); break; } n = net(p.innerText); }
    return (n || net(e.name)).slice(0, 110); };
  // ce qui se clique sans être un vrai bouton : le curseur devient une main, ou la page a prévu un clic
  const deguises = (tous, vrais) => { const pris = new Set(vrais), l = []; for (const e of tous) { if (pris.has(e) || /^(HTML|BODY|IFRAME|OPTION|SCRIPT|STYLE|path|use|g)$/.test(e.tagName) || e.closest(SEL)) continue; const main = st(e).cursor === 'pointer', p = e.parentElement; if (!(main && !(p && st(p).cursor === 'pointer') || e.hasAttribute('onclick') || e.getAttribute('tabindex') === '0' && (main || e.hasAttribute('aria-expanded')) || e.hasAttribute('aria-expanded') || e.hasAttribute('aria-haspopup'))) continue; if (e.tagName === 'LABEL' && e.control && pris.has(e.control)) continue; if (!vu(e)) continue; const r = e.getBoundingClientRect(); if (r.width < 9 || r.height < 9 || r.width * r.height > innerWidth * innerHeight * .5) continue; if ([...e.querySelectorAll(SEL)].some(q => pris.has(q))) continue; if (l.some(q => q.contains(e))) continue; l.push(e); if (l.length > 120) break; } return l; };
`;
// ce qui doit être numéroté sur la photo, et ce qui doit y être masqué
const OU = `(() => { ${OUTILS}
  return { l: innerWidth, h: innerHeight, n: (globalThis.__r || []).map((e, i) => { if (!e.isConnected || !point(e)) return null; const r = rect(zone(e)); return [i, r.x, r.y, r.w, r.h]; }).filter(Boolean), noir: partout().filter(e => /^(INPUT|TEXTAREA)$/.test(e.tagName) && e.value && cache(e) && vu(e)).map(e => { const r = rect(e); return [r.x, r.y, r.w, r.h]; }) }; })()`;
// l'élément sous un point de l'image devient un numéro de plus, avec les mêmes contrôles que les autres
const VISE = (x, y) => `(() => { ${OUTILS}
  const X = ${x} * innerWidth, Y = ${y} * innerHeight; let e = sous(X, Y); if (!e) return null; if (e.tagName === 'IFRAME') { let h = ''; try { h = new URL(e.src, location.href).hostname; } catch (_) {} globalThis.__p = [X, Y]; return { cadre: h || 'inconnu' }; }
  const l = e.closest('label'); e = e.closest(SEL) || l && l.control || e; for (let p = e, i = 0; p && i < 6 && !p.matches(SEL); i++, p = p.parentElement) if (p.hasAttribute('onclick') || p.hasAttribute('tabindex')) { e = p; break; }
  if (/^(HTML|BODY)$/.test(e.tagName)) return null;
  globalThis.__r ||= []; globalThis.__c ||= []; let n = globalThis.__r.indexOf(e); if (n < 0) { n = globalThis.__r.push(e) - 1; globalThis.__c[n] = ''; } globalThis.__p = [X, Y]; return { n }; })()`;
const POINT = n => `(() => { ${OUTILS} const e = (globalThis.__r || [])[${n}]; if (!e || !e.isConnected) return null; return { p: point(e), coche: coche(e) ? !!(e.checked ?? (e.getAttribute('aria-checked') === 'true')) : null, radio: e.type === 'radio' }; })()`;

// chiffres dessinés à la main, 5 points sur 7
const CH = ['01110100011001110101110011000101110', '00100011000010000100001000010001110', '01110100010000100010001000100011111', '11111000100010000010000011000101110', '00010001100101010010111110001000010', '11111100001111000001000011000101110', '00110010001000011110100011000101110', '11111000010001000100010000100001000', '01110100011000101110100011000101110', '01110100011000101111000010001001100'];
const TEINTES = [[214, 30, 60], [20, 96, 214], [12, 128, 72], [150, 40, 190], [190, 90, 0]];
/** photo : nativeImage de la page ; ou : le résultat de OU. Rend un JPEG numéroté. */
function etiquette(photo, ou) {
  const L = Math.min(1180, Math.round(ou.l)), i = photo.resize({ width: L, quality: 'best' }), { width: W, height: H } = i.getSize(), b = Buffer.from(i.toBitmap()), k = W / ou.l;
  const plein = (x, y, w, h, [r, v, c]) => { x = Math.round(x); y = Math.round(y); for (let j = Math.max(0, y); j < Math.min(H, y + h); j++) for (let q = Math.max(0, x); q < Math.min(W, x + w); q++) { const o = (j * W + q) * 4; b[o] = c; b[o + 1] = v; b[o + 2] = r; b[o + 3] = 255; } };
  for (const [x, y, w, h] of ou.noir) plein(x * k, y * k, w * k, h * k, [40, 40, 40]);
  const pris = []; for (const [n, x0, y0, w0, h0] of ou.n) {
    const x = x0 * k, y = y0 * k, w = w0 * k, h = h0 * k, t = TEINTES[n % TEINTES.length], s = String(n), lw = s.length * 12 + 6, lh = 20;
    const X = Math.max(0, x - 1), Y = Math.max(0, y - 1), X2 = Math.min(W, x + w + 1), Y2 = Math.min(H, y + h + 1); plein(X, Y, X2 - X, 2, t); plein(X, Y2 - 2, X2 - X, 2, t); plein(X, Y, 2, Y2 - Y, t); plein(X2 - 2, Y, 2, Y2 - Y, t);
    const libre = ([a, c]) => a >= 0 && c >= 0 && a + lw <= W && c + lh <= H && !pris.some(([p, q, u]) => a < p + u && a + lw > p && c < q + lh && c + lh > q), essais = [[x - lw, y + h / 2 - lh / 2], [x, y - lh], [x + w, y + h / 2 - lh / 2], [x, y + h], [x + w - lw, y], [x, y]];
    const [a, c] = (essais.find(libre) || [Math.min(W - lw, Math.max(0, x)), Math.min(H - lh, Math.max(0, y))]).map(Math.round); pris.push([a, c, lw]); plein(a, c, lw, lh, t);
    [...s].forEach((d, q) => { for (let p = 0; p < 35; p++) if (CH[d][p] === '1') plein(a + 4 + q * 12 + p % 5 * 2, c + 3 + (p / 5 | 0) * 2, 2, 2, [255, 255, 255]); });
  }
  return nativeImage.createFromBitmap(b, { width: W, height: H }).toJPEG(84);
}
module.exports = { OUTILS, OU, VISE, POINT, etiquette };
