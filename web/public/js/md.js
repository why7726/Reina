// Markdown simple et sûr : tout est échappé d'abord, puis on n'ajoute que des balises connues.
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ligne = s => { const g = []; s = esc(s).replace(/`([^`\n]+)`/g, (_, c) => `\u0001${g.push(`<code>${c}</code>`) - 1}\u0001`).replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, t, u) => `\u0001${g.push(`<a href="${u}" target="_blank" rel="noopener noreferrer">${t}</a>`) - 1}\u0001`).replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[\s(«])[*_]([^*_\n]+)[*_](?=[\s).,;:!?»]|$)/g, '$1<em>$2</em>').replace(/~~([^~\n]+)~~/g, '<s>$1</s>'); return s.replace(/\u0001(\d+)\u0001/g, (_, i) => g[i]); };
export function md(t) {
  const L = t.replace(/\u0001/g, '').split('\n'), o = []; let i = 0, p = []; const vide = () => { if (p.length) o.push(`<p>${p.map(ligne).join('<br>')}</p>`); p = []; };
  while (i < L.length) { const l = L[i]; let m;
    if ((m = l.match(/^\s*```(\S*)/))) { vide(); const c = []; i++; while (i < L.length && !/^\s*```/.test(L[i])) c.push(L[i++]); i++; o.push(`<pre><button class="rond copie" aria-label="Copier le code"><svg class="ic"><use href="/icones.svg#copy"/></svg></button><code>${esc(c.join('\n'))}</code></pre>`); continue; }
    if ((m = l.match(/^(#{1,4})\s+(.*)/))) { vide(); const n = Math.min(4, m[1].length + 1); o.push(`<h${n}>${ligne(m[2])}</h${n}>`); i++; continue; }
    if (/^\s*([-*•]|\d+[.)])\s+/.test(l)) { vide(); const num = /^\s*\d/.test(l), c = []; while (i < L.length && /^\s*([-*•]|\d+[.)])\s+/.test(L[i])) c.push(`<li>${ligne(L[i++].replace(/^\s*([-*•]|\d+[.)])\s+/, ''))}</li>`); o.push(num ? `<ol>${c.join('')}</ol>` : `<ul>${c.join('')}</ul>`); continue; }
    if (/^>\s?/.test(l)) { vide(); const c = []; while (i < L.length && /^>\s?/.test(L[i])) c.push(ligne(L[i++].replace(/^>\s?/, ''))); o.push(`<blockquote>${c.join('<br>')}</blockquote>`); continue; }
    if (!l.trim()) vide(); else p.push(l); i++; } vide(); return o.join(''); }
