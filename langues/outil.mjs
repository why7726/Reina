// Découpe le code en morceaux de texte affichable. Sert à trouver ce qui reste à traduire et à écrire la version anglaise.
import { parse } from 'acorn'; import fs from 'node:fs'; import path from 'node:path';
export const RACINE = path.resolve(import.meta.dirname, '..');
const liste = (d, f) => fs.readdirSync(path.join(RACINE, d)).filter(f).map(n => d + '/' + n);
export const FICHIERS = [...liste('web', n => /\.js$/.test(n)), ...liste('web/public/js', n => /\.js$/.test(n)), 'web/public/index.html', 'app/voix.js'];
// chaîne ou morceau de gabarit → segments de texte hors balises, avec leur place dans le fichier
const coupe = (src, a, b, out, html) => { const s = src.slice(a, b); if (!html && !/<\/?[a-z][^>]*>|<\/?[a-z][\w-]*[\s"]|[a-z-]="[^"]*$|^[^<]*">/i.test(s)) { out.push([a, b]); return; }
  let i = 0, dans = false; // dans une balise : seuls les attributs lisibles comptent
  if (/^[^<]*>/.test(s) && !/^[^<>"=]*$/.test(s.slice(0, s.indexOf('>')))) dans = true; else if (/^[^<>]*"\s*[a-z/>]/i.test(s) && s.includes('>') ) dans = true;
  const attrs = (x, d) => { for (const m of x.matchAll(/(?:aria-label|placeholder|title|alt|data-dit|label)="([^"]*)/g)) { const p = d + m.index + m[0].length - m[1].length; if (m[1].trim()) out.push([p, p + m[1].length]); } };
  while (i < s.length) { if (dans) { const j = s.indexOf('>', i); const e = j < 0 ? s.length : j; attrs(s.slice(i, e), a + i); i = e + 1; dans = false; } else { let j = i; for (;;) { j = s.indexOf('<', j); if (j < 0 || /[a-z/!]/i.test(s[j + 1] || 'a')) break; j++; } const e = j < 0 ? s.length : j; if (s.slice(i, e).trim()) out.push([a + i, a + e]); i = e + 1; dans = true; if (j < 0) break; } } };
export function segments(f, src) { const out = [];
  if (f.endsWith('.html')) { const nu = src.replace(/<(script|style)[\s\S]*?<\/\1>/g, x => ' '.repeat(x.length)); coupe(nu, 0, nu.length, out, true); return out; }
  const arbre = parse(src, { ecmaVersion: 'latest', sourceType: f.includes('/public/') ? 'module' : 'script', allowReturnOutsideFunction: true, allowHashBang: true });
  const va = (n, p) => { if (!n || typeof n.type !== 'string') return; if (n.type === 'Literal') { if (typeof n.value === 'string' && !(p?.type === 'Property' && p.key === n && !p.computed) && p?.type !== 'ImportDeclaration' && !(p?.type === 'CallExpression' && p.callee.name === 'require')) coupe(src, n.start + 1, n.end - 1, out); return; } if (n.type === 'TemplateElement') { coupe(src, n.start, n.end, out); return; } for (const k in n) { const v = n[k]; if (Array.isArray(v)) v.forEach(x => va(x, n)); else if (v && typeof v === 'object') va(v, n); } };
  va(arbre); return out; }
// lisible : a l'air d'une phrase ou d'un mot français affiché
export const lisible = x => { const t = x.trim(); if (t.length < 2 || !/[a-zà-ÿ]{2}/i.test(t)) return false; if (/[àâçéèêëîïôûùœ’«»…]/i.test(t)) return true; if (/^[\w.$#/:@*,()[\]=>~^+|-]+$/.test(t)) return /^[A-Z][a-z]{2,}$/.test(t); return !/[{};]|^\W*$|^[a-z-]+: |\bvar\(|^[MLmlhvcsz\d\s.,-]+$/.test(t); };
