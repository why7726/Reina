// Reina dans la page : le même corps que sur le bureau, avec un rendu « encre » de manga et une caméra qui cadre.
import * as THREE from 'three';
import { Modele } from '/corps/modele.js';
const ap = (a, b, v, dt) => a + (b - a) * (1 - Math.exp(-dt * v)), col = h => new THREE.Color(h);
const CADRES = { portrait: { y: 1.405, h: .74 }, buste: { y: 1.28, h: 1.2 }, taille: { y: 1.12, h: 1.55 }, pied: { y: .93, h: 2.06 } };

export class Reina extends Modele {
  constructor(canvas) {
    super(canvas); this.U.e = { value: 1 }; this.U.papier = { value: col('#f4f3f1') }; this.U.encre = { value: col('#050506') }; this.U.trait = { value: col('#f4f3f1') }; this.U.grain = { value: 1 }; this.U.blanc = { value: 1 }; this.U.px = { value: 1 }; this.U.apparait = { value: 0 }; this.U.temps = { value: 0 };
    this.cam = new THREE.PerspectiveCamera(19, 1, .1, 30); this.vise = { ...CADRES.portrait }; this.c = { ...this.vise }; this.dx = 0; this.dxP = 0; this.par = [0, 0]; this.souris = [0, 0];
  }
  habille(m) {
    const n = m.material.name, avant = m.parent.children.length; super.habille(m); const U = this.U, cheveux = /HAIR|Cheveux/i.test(n), peau = /SKIN/i.test(n), iris = /EyeIris/.test(n), oeil = /EyeWhite/.test(n), cils = /Eyeline|Eyelash|Brow/i.test(n), eclat = /Highlight/.test(n), bouche = /Mouth/.test(n), or = /^(Or|Rubis|Boucle)/.test(n);
    const pose = (mat, code, tri) => { const f = mat.onBeforeCompile, k = mat.customProgramCacheKey(); mat.onBeforeCompile = s => { f(s); Object.assign(s.uniforms, { eA: U.e, ePapier: U.papier, eEncre: U.encre, eTrait: U.trait, eGrain: U.grain, eBlanc: U.blanc, ePx: U.px, eApp: U.apparait, eT: U.temps });
      s.fragmentShader = `uniform float eA, eGrain, eBlanc, ePx, eApp, eT; uniform vec3 ePapier, eEncre, eTrait;
        float eTrame(float v) { vec2 q = gl_FragCoord.xy / (ePx * 3.6 * max(.35, eGrain)); q = mat2(.7071, -.7071, .7071, .7071) * q; vec2 c = fract(q) - .5; float r = sqrt(clamp(1. - v, 0., 1.)) * .74; float a = fwidth(q.x) * .9; return smoothstep(r - a, r + a, length(c)); }
        float eH(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
        float eN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(eH(i), eH(i + vec2(1, 0)), f.x), mix(eH(i + vec2(0, 1)), eH(i + vec2(1, 1)), f.x), f.y); }\n` + s.fragmentShader;
      // elle apparaît comme de l'encre qui boit le papier
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'void main() { if (eApp < 1.) { float na = eN(gl_FragCoord.xy / (ePx * 46.)) * .6 + eN(gl_FragCoord.xy / (ePx * 13.)) * .3 + eN(gl_FragCoord.xy / (ePx * 4.)) * .1; if (na > eApp * 1.15) discard; }').replace(tri, code + '\n' + tri); }; mat.customProgramCacheKey = () => k + '|encre|' + code.length + n; mat.needsUpdate = true; };
    const lum = 'float eL = dot(outgoingLight, vec3(.35, .5, .15));', T = '#include <opaque_fragment>';
    const melange = x => `if (eA > .001) { ${lum} float eV; ${x} vec3 eC = mix(eEncre, ePapier, clamp(eV, 0., 1.)); outgoingLight = mix(outgoingLight, eC, eA); }`;
    let code;
    if (cheveux) code = melange(`float eS = smoothstep(.012, .055, eL); float eO = smoothstep(.40, .56, dot(normalize(vN) * (gl_FrontFacing ? 1. : -1.), uL) * .5 + .5);
      float eF = smoothstep(.004, .020, eL); 
#ifdef USE_MAP
 float eD = dot(texture2D(map, vMapUv).rgb, vec3(.35, .5, .15)), eM = dot(texture2D(map, vMapUv, 3.5).rgb, vec3(.35, .5, .15)); eF *= mix(1., smoothstep(.70, .90, (eD + .004) / (eM + .004)), .9);
#endif
 eV = mix(eS * .9, mix(eTrame(.55), 1., eO) * mix(.12, 1., eF), eBlanc);`);
    else if (peau) code = melange('float eO = smoothstep(.30, .62, eL); eV = mix(eTrame(.72), 1., eO);');
    else if (iris) code = melange('eV = smoothstep(.02, .42, eL) * .8;');
    else if (oeil || eclat) code = melange('eV = 1.;');
    else if (cils) code = melange('eV = 0.;');
    else if (bouche) code = melange('eV = smoothstep(.05, .5, eL);');
    else if (or) code = melange('eV = .92 * smoothstep(.02, .12, eL);');
    else code = melange('float eR = smoothstep(.02, .10, outgoingLight.r - outgoingLight.b); eV = mix(smoothstep(.030, .075, eL) * .16, eTrame(.30 + eL * 1.4), eR); if (eL > .30) eV = 1.; float eB = 1. - abs(dot(normalize(vN), normalize(cameraPosition - vW))); eV = max(eV, smoothstep(.80, .86, eB) * .95 * (1. - eR));');
    pose(m.material, code, T);
    for (const o of m.parent.children.slice(avant)) if (o.material?.side === THREE.BackSide) { // contours : trait clair sur les noirs, trait noir sur les blancs
      const fort = cheveux ? 'mix(eTrait, eEncre, eBlanc)' : peau ? 'eEncre' : or ? 'eEncre' : 'eTrait'; pose(o.material, `if (eA > .001) diffuseColor.rgb = mix(diffuseColor.rgb, ${fort}, eA);`, '#include <map_fragment>'); }
  }
  dimension(w, h, qualite) { const r = Math.min(devicePixelRatio, qualite === 'haute' ? 2 : qualite === 'moyenne' ? 1.25 : 1) * (qualite === 'haute' && devicePixelRatio < 1.4 ? 1.5 : 1); this.w = w; this.h = h; this.r.setPixelRatio(r); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.U.px.value = r; this.ppm = h / this.c.h; }
  cadre(n) { this.vise = { ...(CADRES[n] || CADRES.portrait) }; }
  theme(t, R) { const U = this.U; U.papier.value.set(t.papier); U.encre.value.set(t.encre); U.trait.value.set(t.trait); this.encreBut = t.rendu === 'encre' ? 1 : 0; U.grain.value = R.grain; U.blanc.value = R.cheveuxBlancs ? 1 : 0;
    for (const c of this.chaines || []) { c.vent0 ??= c.vent; c.vent = c.vent0 * R.vent; } this.ventM = R.vent; }
  vit(dt) { // une image : corps, regard, caméra, rendu
    this.U.temps.value += dt; this.U.e.value = ap(this.U.e.value, this.encreBut ?? 1, 5, dt); if (this.montre) this.U.apparait.value = Math.min(1, this.U.apparait.value + dt / 1.5);
    this.par[0] = ap(this.par[0], this.souris[0], 2.5, dt); this.par[1] = ap(this.par[1], this.souris[1], 2.5, dt); this.anime(dt);
    const c = this.c, k = 3.2; c.y = ap(c.y, this.vise.y, k, dt); c.h = ap(c.h, this.vise.h, k, dt); this.dxP = ap(this.dxP, this.dx, 4, dt); this.ppm = this.h / c.h;
    const d = c.h / 2 / Math.tan(19 / 2 * Math.PI / 180), larg = c.h * this.cam.aspect; this.cam.position.set(-this.par[0] * .10 * c.h, c.y + this.par[1] * .05 * c.h, -d); this.cam.lookAt(0, c.y, 0);
    this.cam.setViewOffset(this.w, this.h, -this.dxP * this.h / c.h * 1, 0, this.w, this.h); this.cam.updateMatrixWorld(); this.r.render(this.sc, this.cam); return larg;
  }
}
