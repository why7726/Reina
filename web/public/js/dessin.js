// L'illustration animée : un seul dessin, déformé et recomposé en direct (respiration, tête, cheveux, regard, clignements, bouche, humeurs).
import * as THREE from 'three';
const ap = (a, b, v, dt) => a + (b - a) * (1 - Math.exp(-dt * v)), S = Math.sin;
const HUM = { neutre: 0, contente: 0, joie: 1, taquine: 2, boudeuse: 3, fachee: 3, genee: 4, triste: 5, surprise: 6 };
const CADRES = { portrait: { z: 1.5, y: .16 }, buste: { z: 1.2, y: .08 }, taille: { z: 1.02, y: .01 }, pied: { z: .9, y: -.03 }, tel: { z: 1.05, y: .12, libre: 1 } };
const VERT = 'varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const FRAG = `precision highp float; varying vec2 u;
uniform sampler2D base, masques, atlas; uniform vec2 ecran, taille, pos, tete, regard, oeilG, oeilD; uniform vec4 vis; uniform vec2 elan, buste; uniform float zoom, t, souffle, vent, clinG, clinD, iris, epaule, bA, bE, bO, h0, h1, hm, app, incl, px, orG, orD, contraste; uniform vec3 papier, encre, fond; uniform float inverse;
float hh(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float nn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hh(i), hh(i + vec2(1, 0)), f.x), mix(hh(i + vec2(0, 1)), hh(i + vec2(1, 1)), f.x), f.y); }
// atlas de visages : 4 colonnes, 3 lignes
float cas(float n, vec2 v) { vec2 c = vec2(mod(n, 4.), floor(n / 4.)); vec2 q = (c + clamp(v, .002, .998)) / vec2(4., 3.); return texture2D(atlas, vec2(q.x, 1. - q.y)).r; }
float ell(vec2 p, vec2 c, vec2 r) { return length((p - c) / r); }
void main() {
  vec2 p = (vec2(u.x, 1. - u.y) * ecran - pos) / (taille * zoom);           // position dans le dessin, 0 à 1, y vers le bas
  float an = ecran.x > 0. ? taille.x / taille.y : 1.; vec2 q = p;
  // respiration : le buste se soulève, le bas reste fixe
  float bu = smoothstep(1.05, .45, p.y); q.y += souffle * .0045 * bu; q.x += souffle * .0022 * (p.x - .5) * smoothstep(.5, .85, p.y);
  // buste : il penche et se balance depuis la taille ; les épaules montent quand elle rit ou soupire
  q -= buste * smoothstep(1.04, .38, p.y); q.y += epaule * .011 * exp(-pow((p.y - .74) / .13, 2.));
  // cheveux : ondulation plus forte vers les pointes, lue sur la carte des masques (rouge)
  vec2 pc = clamp(q, 0., 1.); float ch = texture2D(masques, vec2(pc.x, 1. - pc.y)).r; float ph = p.y * 7. - t * 1.25; float cote = p.x - .5;
  q.x += ch * vent * (S1(ph + cote * 3.) * .0085 + S1(ph * 1.9 - t * .6 + 1.7) * .0036); q.y += ch * vent * (S1(p.x * 11. - t * 1.05) * .0062 + S1(p.x * 23. + t * .8) * .0022); q -= ch * elan * (.25 + .75 * smoothstep(.2, 1., p.y)) * vec2(.042, .018); // ils suivent la tête avec du retard
  // tête : elle s'incline et tourne un peu, comme un calque en volume
  vec2 cou = vec2(vis.x + vis.z * .52, vis.y + vis.w * .80), d = q - cou; float te = smoothstep(.09, -.10, d.y) * smoothstep(.46, .16, abs(d.x)); float a = incl * te; d.x *= an; d = mat2(cos(a), -sin(a), sin(a), cos(a)) * d; d.x /= an; q = cou + d;
  vec2 cv = vec2(vis.x + vis.z * .5, vis.y + vis.w * .42); float bosse = exp(-pow(ell(q, cv, vec2(.17, .25)), 2.) * 1.3); q -= tete * (.0065 * te + .0085 * bosse);
  // oreilles : tics, autour de leur base
  for (int i = 0; i < 2; i++) { vec2 b = i == 0 ? vec2(vis.x + vis.z * .16, vis.y - vis.w * .09) : vec2(vis.x + vis.z * .80, vis.y - vis.w * .11); float o = i == 0 ? orG : -orD; vec2 e = q - b; float m = smoothstep(.98, 1.22, ell(q, vec2(.493, .335), vec2(.136, .1325))) * smoothstep(.05, -.02, e.y) * smoothstep(.08, .05, abs(e.x)) * smoothstep(.052, .036, i == 0 ? e.x : -e.x); float s = o * m; e.x *= an; e = mat2(cos(s), -sin(s), sin(s), cos(s)) * e; e.x /= an; if (ell(b + e, vec2(.493, .335), vec2(.136, .1325)) > .985 || m < .001) q = b + e; }
  vec2 v = (q - vis.xy) / vis.zw; float dedans = step(0., q.x) * step(q.x, 1.) * step(0., q.y) * step(q.y, 1.);
  float L = texture2D(base, vec2(q.x, 1. - q.y)).r * dedans; float alpha = texture2D(masques, vec2(q.x, 1. - q.y)).g * dedans;
  if (v.x > 0. && v.x < 1. && v.y > 0. && v.y < 1.) {
    // regard : l'iris glisse dans l'œil
    vec2 w = v; float g1 = 1. - smoothstep(.55, 1., ell(v, oeilG, vec2(.062, .056))), g2 = 1. - smoothstep(.55, 1., ell(v, oeilD, vec2(.062, .056))); w -= regard * vec2(.013, .007) * max(g1, g2); w = mix(w, oeilG + (w - oeilG) * (1. - iris * .17), g1); w = mix(w, oeilD + (w - oeilD) * (1. - iris * .17), g2);
    float yG = 1. - smoothstep(.78, 1., ell(v, oeilG + vec2(-.012, -.012), vec2(.155, .115))), yD = 1. - smoothstep(.78, 1., ell(v, oeilD + vec2(.012, -.012), vec2(.155, .115)));
    float haut = 1. - smoothstep(.80, 1., ell(v, vec2(.5, .43), vec2(.31, .185))); float bou = 1. - smoothstep(.72, 1., ell(v, vec2(.545, .628), vec2(.135, .075))); float vi = max(haut, bou);
    float neutre = cas(0., w), F = neutre; float f0 = h0 < .5 ? neutre : cas(h0 + 5., w), f1 = h1 < .5 ? neutre : cas(h1 + 5., w); F = mix(neutre, mix(f0, f1, hm), vi);
    vec2 cl = vec2(clinG, clinD), c1 = smoothstep(.15, .5, cl), c2 = smoothstep(.55, .9, cl); F = mix(F, cas(2., v), max(yG * c1.x * (1. - c2.x), yD * c1.y * (1. - c2.y))); F = mix(F, cas(1., v), max(yG * c2.x, yD * c2.y));
    float s = clamp(bA + bE + bO, 0., 1.); F = mix(F, bA >= bE && bA >= bO ? cas(3., v) : bO > bE ? cas(5., v) : cas(4., v), bou * smoothstep(.15, .4, s));
    vec2 bd = min(v, 1. - v); L = mix(L, F, smoothstep(0., .05, min(bd.x, bd.y))); }
  L = clamp((L - .5) * contraste + .5, 0., 1.); vec3 c = mix(encre, papier, L); alpha = max(alpha, L * dedans);
  // elle apparaît comme de l'encre qui boit le papier
  if (app < 1.) { vec2 f = gl_FragCoord.xy / px; f += 26. * vec2(nn(f / 70. + 3.), nn(f / 70. + 9.)); float na = nn(f / 170.) * .5 + nn(f / 64. + 5.) * .26 + nn(f / 23. + 2.) * .15 + nn(f / 7.) * .09; na = clamp((na - .2) / .6, 0., 1.); float r = app * 1.1 - .05; alpha *= smoothstep(na - .045, na + .045, r); }
  gl_FragColor = vec4(c * alpha, alpha);
}`.replace(/S1\(/g, 'sin(');

// un ressort : il dépasse un peu sa cible avant de se poser, c'est ce qui rend un mouvement vivant
class Ressort { constructor(k, c) { this.k = k; this.c = c; this.x = 0; this.v = 0; } va(b, dt) { for (let n = Math.max(1, Math.ceil(dt / .012)), h = dt / n; n--;) { this.v += (this.k * (b - this.x) - this.c * this.v) * h; this.x += this.v * h; } return this.x; } }
// ses gestes : durée, puis ce qu'ils ajoutent à la pose selon l'avancement p. e monte et redescend en douceur, s est le côté (-1 ou 1)
const PI = Math.PI, pic = (p, c, l) => Math.exp(-(((p - c) / l) ** 2)), tient = (p, a = .18, b = .75) => Math.min(1, p / a) ** 2 * (3 - 2 * Math.min(1, p / a)) * (p < b ? 1 : 1 - ((p - b) / (1 - b)) ** 2 * (3 - 2 * (p - b) / (1 - b)));
const GESTES = {
  oui: [1.05, (g, p, e) => { g.ty += S(p * PI * 4) * 2.1 * e; g.by += S(p * PI * 4) * .0018 * e; }],
  non: [1.15, (g, p, e) => { g.tx += S(p * PI * 5) * 2.3 * e; g.inc += S(p * PI * 5 + .6) * .012 * e; }],
  appuie: [.55, (g, p, e, s) => { g.ty += e * 1.1; g.inc += s * .012 * e; }],
  penche: [2.1, (g, p, e, s) => { const k = tient(p); g.inc += s * .062 * k; g.bx -= s * .004 * k; g.iris += .5 * k; g.oG += s > 0 ? 0 : .12 * k; g.oD += s > 0 ? .12 * k : 0; }],
  rire: [1.6, (g, p, e) => { const r = Math.abs(S(p * PI * 7)) * e; g.ep += r * 1.1; g.ty += r * .9 - e * .8; g.by -= r * .0035; g.inc += S(p * PI * 2) * .022 * e; }],
  sursaut: [1.05, (g, p, e) => { const k = Math.exp(-p * 4) * Math.min(1, p * 14); g.by -= .016 * k; g.ty -= 2.2 * k; g.ep += 1.6 * k; g.z += .035 * k; g.iris -= 1.5 * tient(p, .05, .6); g.oG -= .22 * k; g.oD -= .22 * k; }],
  soupir: [3, (g, p, e) => { const m = pic(p, .28, .16), d = pic(p, .66, .2); g.ep += 1.5 * m - .5 * d; g.by += -.006 * m + .006 * d; g.ty += -1 * m + 1.7 * d; g.ferme += .75 * pic(p, .62, .13); g.oG += .16 * d; g.oD += .16 * d; }],
  clin: [.95, (g, p, e, s) => { const k = Math.min(1, pic(p, .42, .17) * 1.5); g[s > 0 ? 'cD' : 'cG'] += k; g.inc += s * .045 * tient(p); g.z += .022 * e; g[s > 0 ? 'oD' : 'oG'] += .2 * k; }],
  approche: [2.8, (g, p) => { const k = tient(p, .22, .7); g.z += .085 * k; g.ty += .5 * k; g.by += .004 * k; g.iris += .9 * k; }],
  ailleurs: [2.5, (g, p, e, s) => { const k = tient(p, .14, .72); g.rx += s * .95 * k; g.tx += s * 1.5 * k; g.ry += .25 * k; g.inc -= s * .02 * k; }],
  boude: [2.6, (g, p, e, s) => { const k = tient(p, .1, .8); g.tx += s * 2.1 * k; g.ty -= .9 * k; g.rx -= s * .5 * k; g.ep += .8 * k; g.oG += .2 * k; g.oD += .2 * k; }],
  oreilles: [1.1, (g, p) => { g.oG += .3 * (pic(p, .16, .06) + pic(p, .4, .06)); g.oD += .3 * (pic(p, .56, .06) + pic(p, .8, .06)); }],
  meche: [1.5, (g, p, e, s) => { g.tx += s * 2.9 * S(p * PI * 2) * e; g.inc += s * .05 * S(p * PI * 2 - .5) * e; g.ty -= .8 * e; }],
  etire: [3.2, (g, p) => { const k = tient(p, .3, .62); g.by -= .011 * k; g.ep += 1.5 * k; g.ty -= 1.9 * k; g.ferme += .95 * tient(p, .2, .7); g.inc += .035 * S(p * PI * 2) * k; g.oG += .2 * k; g.oD += .2 * k; }],
};
const REACTION = { contente: ['penche', 'oui'], joie: ['rire'], taquine: ['clin', 'approche'], boudeuse: ['boude'], fachee: ['non'], genee: ['ailleurs'], triste: ['soupir'], surprise: ['sursaut'] }, SEULE = ['penche', 'ailleurs', 'oreilles', 'meche', 'penche', 'oreilles', 'soupir', 'ailleurs', 'etire', 'approche', 'clin'], hasard = l => l[Math.random() * l.length | 0];

export class Dessin {
  constructor(canvas) {
    this.r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, premultipliedAlpha: true }); this.r.setClearColor(0, 0); this.r.outputColorSpace = THREE.LinearSRGBColorSpace; this.sc = new THREE.Scene(); this.cam = new THREE.Camera();
    const u = {}, v2 = () => new THREE.Vector2(), n = (k, v) => { u[k] = { value: v }; }; for (const k of ['ecran', 'taille', 'pos', 'tete', 'regard', 'oeilG', 'oeilD', 'elan', 'buste']) n(k, v2()); n('vis', new THREE.Vector4()); for (const k of ['papier', 'encre', 'fond']) n(k, new THREE.Vector3(1, 1, 1));
    for (const k of ['t', 'souffle', 'clinG', 'clinD', 'iris', 'epaule', 'bA', 'bE', 'bO', 'h0', 'h1', 'incl', 'app', 'orG', 'orD', 'inverse']) n(k, 0); n('zoom', 1); n('vent', 1); n('hm', 1); n('px', 1); n('contraste', 1.06); for (const k of ['base', 'masques', 'atlas']) n(k, null);
    this.u = u; this.sc.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })));
    this.t = 0; this.hum = 'neutre'; this.bouche = 0; this.souris = [0, 0]; this.tete = [0, 0]; this.reg = [0, 0]; this.clinT = 2.2; this.tic = [3, 5]; this.inclB = 0; this.saute = [0, 0]; this.sautB = [0, 0]; this.sautT = 1; this.dx = 0; this.vise = { ...CADRES.portrait }; this.c = { ...this.vise }; this.ventM = 1; this.rythme = 0; this.gestes = []; this.vie = 1; this.libre = 4; this.calin = 0; this.gust = 0; this.rafT = 5; this.r2 = Object.fromEntries(Object.entries({ tx: [105, 12], ty: [105, 12], inc: [70, 10], bx: [40, 8], by: [120, 13], ep: [190, 17], z: [60, 11], ex: [24, 2.6], ey: [30, 3.2], dx: [34, 8.6], iris: [90, 12], oG: [260, 15], oD: [260, 15] }).map(([k, v]) => [k, new Ressort(...v)]));
  }
  async charge(url) {
    const m = this.meta = await (await fetch(url + 'reina.json')).json(), l = new THREE.TextureLoader(), ch = async (f, mip) => { const t = await l.loadAsync(url + f); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = mip; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.anisotropy = 8; return t; };
    const [b, k, a] = await Promise.all([ch('base.webp', true), ch('masques.webp', false), ch('visages.webp', false)]); const u = this.u; u.base.value = b; u.masques.value = k; u.atlas.value = a; u.vis.value.set(...m.visage); u.oeilG.value.set(...m.oeilG); u.oeilD.value.set(...m.oeilD); this.ratio = m.ratio; }
  dimension(w, h, qualite) { this.w = w; this.h = h; const r = (this.allege || 1) * Math.min(2, devicePixelRatio) * (qualite === 'basse' ? .7 : qualite === 'haute' && devicePixelRatio < 1.3 ? 1.35 : 1); this.r.setPixelRatio(r); this.r.setSize(w, h, false); this.u.ecran.value.set(w, h); this.u.px.value = r; }
  cadre(n) { this.vise = { ...(CADRES[n] || CADRES.portrait) }; }
  theme(t, R) { const v = (u, h) => { const c = new THREE.Color().setStyle(h, THREE.NoColorSpace); u.value.set(c.r, c.g, c.b); }; const c = x => { const n = parseInt(x.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map(k => k / 255); }; this.u.papier.value.set(...c(t.papier)); this.u.encre.value.set(...c(t.encre)); this.u.fond.value.set(...c(t.fond)); this.u.inverse.value = t.clair ? 1 : 0; this.ventM = R.vent; this.regardeSouris = R.suitSouris; this.vie = R.animations === false || matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : R.vie ?? 1; }
  tete2ecran() { const u = this.u, m = this.meta.visage; return [u.pos.value.x + (m[0] + m[2] * .5) * u.taille.value.x * u.zoom.value, u.pos.value.y + (m[1] + m[3] * .45) * u.taille.value.y * u.zoom.value, m[3] * u.taille.value.y * u.zoom.value * .5]; }
  geste(n, s = Math.random() < .5 ? -1 : 1) { if (!this.vie || !GESTES[n]) return; if (this.gestes.length > 1) this.gestes.shift(); this.gestes.push({ n, s, t: this.t }); this.libre = this.t + GESTES[n][0] + 3.5 + Math.random() * 7; }
  reagis(h) { if (REACTION[h]) this.geste(hasard(REACTION[h])); }
  touche(quoi) { this.reveil(); if (quoi === 'oreille') { this.geste('oreilles'); this.clinT = this.t; } else if (quoi === 'corps') this.geste('sursaut'); else this.geste('penche'); }
  frotte(d, x) { this.reveil(); this.calin = Math.min(1, this.calin + d / 900); this.calinT = this.t; this.calinX = x; } // on la caresse : elle ferme les yeux et suit la main
  fixe(x, y, s = 1.4) { this.cible = [x, y, this.t + s]; }
  reveil() { if (this.dort) { this.dort = false; this.geste('sursaut'); } }
  vit(dt) {
    this.t += dt; const u = this.u, t = this.t, V = this.vie, Z = this.r2, g = { tx: 0, ty: 0, inc: 0, bx: 0, by: 0, ep: 0, z: 0, rx: 0, ry: 0, cG: 0, cD: 0, ferme: 0, iris: 0, oG: 0, oD: 0 }; u.t.value = t; if (this.montre) u.app.value = Math.min(1, u.app.value + dt / 1.6); const parle = this.bouche > .04;
    // gestes en cours, et de quoi vivre quand il ne se passe rien
    this.gestes = this.gestes.filter(q => { const [d, f] = GESTES[q.n], p = (t - q.t) / d; if (p >= 1) return false; f(g, p, S(p * PI), q.s); return true; }); for (const k in g) if (!/^c|ferme/.test(k)) g[k] *= Math.min(1.5, V);
    if (parle && t > (this.accent || 0) && this.bouche > .3) { this.accent = t + 1.1 + Math.random() * 1.8; this.geste(Math.random() < .8 ? 'appuie' : 'penche'); } if (t > this.libre && !this.pense && !parle && !this.dort && this.calin < .1) this.geste(this.ecoute ? hasard(['oui', 'penche', 'oreilles']) : hasard(SEULE));
    this.calin = t - (this.calinT || -9) > .5 ? Math.max(0, this.calin - dt * .7) : this.calin; const ca = Math.min(1, this.calin * 2.2), so = this.somme = ap(this.somme || 0, this.dort ? 1 : 0, this.dort ? .9 : 9, dt); g.ferme += ca * .95 + so; g.inc += ca * (this.calinX || 0) * .05 + so * .055; g.ty += ca * .9 + so * 2.4; g.oG += ca * .28 + so * .12; g.oD += ca * .28 + so * .12; g.by += so * .006 + ca * S(t * 9) * .0008;
    // le regard suit la souris ou ce qui l'intéresse, avec de petits sauts de vie ; la tête suit plus lentement
    if (t > this.sautT) { this.sautT = t + .7 + Math.random() * 2.6; const v = this.sautB; this.sautB = Math.random() < .5 ? [0, 0] : [(Math.random() - .5) * .6, (Math.random() - .5) * .4]; if (Math.hypot(v[0] - this.sautB[0], v[1] - this.sautB[1]) > .34 && Math.random() < .5) this.clinT = t; }
    const C = this.cible?.[2] > t ? this.cible : null, sx = C ? C[0] : this.regardeSouris === false ? 0 : this.souris[0], sy = C ? C[1] : this.regardeSouris === false ? 0 : this.souris[1], cote = S(t * .5) > -.2 ? -1 : 1, eveil = 1 - Math.max(so, ca);
    const gx = this.pense ? cote * .6 : sx + this.sautB[0], gy = this.pense ? -.75 + S(t * 1.3) * .12 : sy + this.sautB[1]; for (const [i, b0, r] of [[0, gx, g.rx], [1, gy, g.ry]]) { const b = Math.max(-1, Math.min(1, b0 + r)) * eveil; this.reg[i] = ap(this.reg[i], b, 16, dt); this.tete[i] = ap(this.tete[i], b, 3.2, dt); } u.regard.value.set(this.reg[0], this.reg[1]);
    this.rythme = ap(this.rythme, parle ? 1 : 0, 4, dt); const ry = this.rythme * V;
    const tx = Z.tx.va(this.tete[0] * 1.35 + (S(t * .43) * .3 + S(t * .97 + 2) * .12) * V + ry * S(t * 1.9) * .35 + g.tx, dt), ty = Z.ty.va(this.tete[1] * 1.05 + S(t * .61) * .22 * V + ry * S(t * 5.3) * .2 * (.4 + this.bouche) + g.ty, dt); u.tete.value.set(tx, ty);
    const hi = { taquine: .026, genee: -.026, triste: -.022, joie: .024, contente: .012 }[this.hum] || 0, inc = Z.inc.va(hi + this.tete[0] * .014 + (this.pense ? cote * .03 : 0) + (this.ecoute ? .02 : 0) + g.inc + S(t * .37) * .011 * V + ry * S(t * 2.7) * .012, dt); u.incl.value = Math.max(-.095, Math.min(.095, inc));
    // buste, épaules, souffle
    u.buste.value.set(Z.bx.va((S(t * .29) * .0042 + S(t * .71 + 1) * .0014) * V + this.tete[0] * .0035 + g.bx, dt), Z.by.va(g.by, dt)); u.epaule.value = Z.ep.va(g.ep, dt); const sf = 1.45 - .5 * so + (this.hum === 'surprise' ? .8 : 0) + ry * .3; this.sp = (this.sp || 0) + dt * sf; u.souffle.value = (S(this.sp) + .25 * S(this.sp * 2)) * (1.15 + so * .8);
    // vent : une rafale de temps en temps ; les cheveux gardent l'élan des mouvements
    if (t > this.rafT) { this.rafT = t + 9 + Math.random() * 12; this.rafD = t; } const rf = t - (this.rafD ?? -99), raf = rf < 3.4 ? S(Math.min(1, rf / 3.4) * PI) ** 2 * V * this.ventM : 0; this.gust = raf; u.vent.value = this.ventM * (.8 + .45 * S(t * .31) * S(t * .17 + 1)) + raf * .75;
    const lim = x => Math.max(-1, Math.min(1, x)); u.elan.value.set(lim(Z.ex.va(lim(-(Z.tx.v * .06 + Z.inc.v * 1.6 + Z.dx.v * .0011) * V - raf * .5), dt)), lim(Z.ey.va(lim(-(Z.ty.v * .045 + Z.by.v * 9) * V), dt)));
    // clignements : parfois double ; chaque œil peut se fermer seul
    if (t > this.clinT + .32) this.clinT = t + (Math.random() < .16 ? .12 : 1.4 + Math.random() * 3.8); const e = t - this.clinT, c = e < 0 || e > .24 ? 0 : e < .075 ? e / .075 : e < .12 ? 1 : 1 - (e - .12) / .12; this.paup = ap(this.paup || 0, g.ferme > .45 ? 1 : 0, 20, dt); const f0 = this.hum === 'joie' && u.hm.value > .5 ? 0 : Math.max(c, this.paup); u.clinG.value = Math.max(f0, Math.min(1, g.cG)); u.clinD.value = Math.max(f0, Math.min(1, g.cD)); u.iris.value = Z.iris.va(g.iris + ({ joie: .3, contente: .5, surprise: -.9, fachee: -.5, triste: .4 }[this.hum] || 0) + S(t * 2.3) * .06, dt);
    // humeur : fondu entre deux visages
    const h = HUM[this.hum] ?? 0; if (h !== this.hB) { u.h0.value = u.hm.value > .5 ? u.h1.value : u.h0.value; u.h1.value = h; u.hm.value = 0; this.hB = h; } u.hm.value = Math.min(1, u.hm.value + dt / .22);
    // bouche : la forme change au rythme du son
    const b = this.bouche; if (parle && t > (this.formeT || 0)) { this.formeT = t + .07 + Math.random() * .07; this.forme = b > .5 ? 'bA' : Math.random() < .3 ? 'bO' : b > .26 ? (Math.random() < .5 ? 'bA' : 'bE') : 'bE'; } for (const k of ['bA', 'bE', 'bO']) u[k].value = ap(u[k].value, parle && this.forme === k ? Math.min(1, b * 2.6) : 0, 34, dt);
    for (const i of [0, 1]) { if (t > this.tic[i] + .6) this.tic[i] = t + 1.6 + Math.random() * 6; const q = x => Math.exp(-(((t - x) / .06) ** 2)), base = ({ boudeuse: .18, fachee: .24, genee: .17, triste: .24, surprise: -.08 }[this.hum] || 0) + (this.ecoute ? -.05 : 0) + (this.pense ? .07 * S(t * 2.2 + i * 2.4) : 0); u[i ? 'orD' : 'orG'].value = -(Z[i ? 'oD' : 'oG'].va(Math.min(.27, base + (i ? g.oD : g.oG)), dt) + .17 * q(this.tic[i]) + .12 * q(this.tic[i] + .19) + .016 * S(t * 1.1 + i)); }
    const k = this.c, z = 3; k.z = ap(k.z, this.vise.z, z, dt); k.y = ap(k.y, this.vise.y, z, dt); if (this.dxP === undefined) Z.dx.x = this.dx; this.dxP = Z.dx.va(this.dx, dt); const H = this.h, T = H * k.z * (1 + Z.z.va(g.z, dt)), L = T * this.ratio; u.taille.value.set(L, T); u.zoom.value = 1;
    u.pos.value.set(this.w / 2 + this.dxP - L * this.meta.axe - this.tete[0] * 7, -T * k.y - this.tete[1] * 4 + (this.vise.libre ? 0 : Math.max(0, H - T * (1 - k.y)))); this.r.render(this.sc, this.cam);
  }
}
