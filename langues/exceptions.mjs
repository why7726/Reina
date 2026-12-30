// Ce qui ne se traduit pas mot à mot : l'ordre change, l'heure s'écrit autrement, ou le mot sert aussi de code.
export const NORMAL = new Set(['Reina', 'Menu', 'Styles', 'Volume', 'Portrait', 'Reina Agent', 'Google', 'Notifications', 'Photo', 'Local', 'Documents']); // identiques en anglais
const S = 'web/serveur.js', A = 'web/agent.js', C = 'web/capacites.js', P = 'web/public/js/', J = "'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'";
const heure = "const ap = h => (h % 12 || 12) + (h < 12 ? ' AM' : ' PM'), hx = x => { const [h, m] = String(x).split(':'); return (h % 12 || 12) + ':' + m + (h < 12 ? ' AM' : ' PM'); };\n";
export const PARTOUT = [["' dort'", "' is asleep'"], ['“ ${', '“${'], ['} »', '}”'], ["hour: '2-digit'", "hour: 'numeric'"], ["'(vide)'", "'(empty)'"], ["'(rien)'", "'(nothing)'"], ["'(aucun)'", "'(none)'"], ["folder “Depuis le téléphone”", "folder “From the phone”"], ["folder “Depuis mon autre PC”", "folder “From my other PC”"], ["'fr-FR'", "'en-US'"], [".replace(':', ' h ')", ''], [".replace('.', ',')", ''], [' Go\'', " GB'"], [' Mo\'', " MB'"], ['${pc.go} Go`', '${pc.go} GB`'], ['aria-label="Limite ', 'aria-label="Limit '], ['aria-label="Annuler ', 'aria-label="Undo ']];
// dossiers : le même mot partout, il sert de clé
export const DOSSIERS = { fichiers: ['web/fichiers.js', 'web/fenetre.js', 'web/serveur.js', 'web/capacites.js', 'web/boite.js'], mots: [["'Bureau'", "'Desktop'"], ['Bureau: path', 'Desktop: path'], ['.Bureau', '.Desktop'], ['Téléchargements: path', 'Downloads: path'], ["'Téléchargements'", "'Downloads'"], ['Images: path', 'Pictures: path'], ["'Images'", "'Pictures'"], ['Vidéos: path', 'Videos: path'], ["'Vidéos'", "'Videos'"], ['Musique: path', 'Music: path'], ["'Musique'", "'Music'"]] };
export const CODE = [
  ['app/voix.js', 'model?language=fr', 'model?language=en'],
  [P + 'depart.js', "} sur ${go(x.total)}", "} of ${go(x.total)}"], [P + 'depart.js', "`, encore ${Math.round(s / 60)} min`", "`, about ${Math.round(s / 60)} min left`"], [P + 'depart.js', "Étape ${n + 1} sur ${PAS", "Step ${n + 1} of ${PAS"], [P + 'depart.js', '${c.go} Go.`', '${c.go} GB.`'], [P + 'depart.js', "`Dès ${q.carte} Go`", "`From ${q.carte} GB`"],
  [C, '${n} ligne${s(n)}', '${n} line${s(n)}'],
  [C, '${r.plus} ligne${s(r.plus)}', '${r.plus} line${s(r.plus)}'],
  [C, 'outil${s(r.n)}', 'tool${s(r.n)}'],
  [C, 'souci${s(r.soucis.length)}', 'issue${s(r.soucis.length)}'],
  [C, 'souvenir${s(l.length)}', "memor${l.length > 1 ? 'ies' : 'y'}"],
  [C, 'trouvé${s(l.length)}', 'found'],
  [C, 'sélectionné${s(c.length)}', 'selected'],
  [P + 'etapes.js', '`${e.k} lignes`', '`${e.k} lines`'],
  ['web/muse.js', 'le fait en une phrase courte, « Il… »', 'the fact in one short sentence, “Has a…”'],
  [C, '`${faites} sur ${fini}`', '`${faites} of ${fini}`'],
  [C, "`Ouvre ${path", "`Opening ${path"], [C, "`Ouvre ${base", "`Opening ${base"],
  [P + 'etapes.js', "cours: 'en cours', ok: 'fait', rate: 'raté', refus: 'refusé', stop: 'arrêté'", "cours: 'in progress', ok: 'done', rate: 'failed', refus: 'refused', stop: 'stopped'"], [P + 'etapes.js', "raté${rate > 1 ? 's' : ''} en route`", "failed on the way`"], [P + 'etapes.js', "} dans ${esc(parent", "} in ${esc(parent"],
  [C, "${c.nom} permet`", "${c.nom}`"], [C, "Range ${l.length} fichiers`", "Tidying up ${l.length} files`"], [C, "'Nouveau skill' : 'Skill amélioré'} : ", "'New skill' : 'Skill improved'}: "],
  ['web/public/index.html', '<html lang="fr"', '<html lang="en"'], ['web/public/index.html', '</span>Sous-titres<', '</span>Subtitles<'],
  ['web/boite.js', "const VIEUX = { Desktop: 'Bureau', Downloads: 'Téléchargements', Pictures: 'Images' }", "const VIEUX = { Desktop: 'Bur' + 'eau', Downloads: 'Téléchar' + 'gements', Pictures: 'Ima' + 'ges' }"],
  [A, "const hm = t =>", heure + "const hm = t =>"], [A, "'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'", J],
  [A, "+ ' à ' + hm(m.quand)", "+ ' at ' + hm(m.quand)"],
  [A, "n % 60 ? `Toutes les ${n > 60 ? (n / 60 | 0) + ' h ' + String(n % 60).padStart(2, '0') : n + ' minutes'}` : `Toutes les ${n / 60} heures`", "n % 60 ? `Every ${n > 60 ? (n / 60 | 0) + ' h ' + n % 60 + ' min' : n + ' minutes'}` : `Every ${n / 60} hours`"],
  [A, "`, de ${m.de} h à ${m.a} h`", "`, from ${ap(m.de)} to ${ap(m.a)}`"], [A, "return `${q} à ${m.heure.replace(':', ' h ')}`", "return `${q} at ${hx(m.heure)}`"],
  [A, "'à ' + hm(du) + ' pile'", "'at exactly ' + hm(du)"],
  [P + 'agent.js', "const $ = s => document.querySelector(s), hm", heure + "const $ = s => document.querySelector(s), hm"], [P + 'agent.js', "'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'", J], [P + 'agent.js', "month: 'long' })} à ${h}`", "month: 'long' })} at ${h}`"],
  [P + 'agent.js', "n === 60 ? 'heures' : n % 60 ? (n / 60 | 0) + ' h ' + n % 60 : n / 60 + ' heures'", "n === 60 ? 'hour' : n % 60 ? (n / 60 | 0) + ' h ' + n % 60 + ' min' : n / 60 + ' hours'"],
  [P + 'agent.js', "m?.de === i ? 'selected' : ''}>${i} h<", "m?.de === i ? 'selected' : ''}>${ap(i)}<"], [P + 'agent.js', "m?.a === i ? 'selected' : ''}>${i} h<", "m?.a === i ? 'selected' : ''}>${ap(i)}<"],
  ['web/monde.js', "'fr,en;q=0.6'", "'en;q=1'"], ['web/monde.js', "devise.toLowerCase() : 'eur'", "devise.toLowerCase() : 'usd'"], ['web/monde.js', "°C, pluie ${", "°C, rain ${"], ['web/monde.js', "[i]} à ${", "[i]} to ${"], ['web/monde.js', "7 jours : ${", "7 days: ${"], ['web/monde.js', "plus haut 24 h : ${", "24 h high: ${"], ['web/monde.js', "plus bas : ${", "low: ${"], ['web/monde.js', "`Cours relevés à ${", "`Prices at ${"],
  [P + 'agent.js', "? 'à '", "? 'at '"], [P + 'conso.js', "${nf(j.lu)} lus, ", "${nf(j.lu)} read, "],
  [P + 'cerveau.js', 'Ta clé ${L.nom}', 'Your ${L.nom} key'], [P + 'cerveau.js', "'gratuit' :", "'free' :"], [P + 'cerveau.js', "`${Math.round(L.ctx / 1000)} 000 tokens de contexte`", "`${Math.round(L.ctx / 1000)},000 tokens of context`"],
  [P + 'conso.js', "' Md'", "' B'"], [P + 'conso.js', "'auj.'", "'today'"], [P + 'conso.js', "/,?0+$/", "/\\.?0+$/"], [P + 'conso.js', ".replace(',0', '')", ".replace('.0', '')"], [P + 'conso.js', "replace(/[\\s.\\u202f\\u00a0]/g, '').replace(',', '.')", "replace(/[\\s,\\u202f\\u00a0]/g, '')"],
  [P + 'tel.js', "`il y a ${j | 0} min`", "`${j | 0} min ago`"], [P + 'tel.js', "`il y a ${j / 60 | 0} h`", "`${j / 60 | 0} h ago`"], [P + 'tel.js', "Reprendre, ${q}", "Resume, ${q}"],
  [P + 'pages.js', "n: 'Sous-titres'", "n: 'Subtitles'"],
  [P + 'reina.js', "`Encore debout${p} ? Je suis là.`", "`Still up${p}? I’m here.`"],
  ['app/voix.js', "LG = 'fr'", "LG = 'en'"],
];

// textes écrits par les feuilles de style
export const STYLES = { 'web/public/style.css': [['"Réfléchit à fond"', '"Thinking hard"'], ['"Réfléchit"', '"Thinking"'], ['"Elle le lira à la prochaine étape"', '"She’ll read it at the next step"']], 'web/public/tel.css': [['"Voir"', '"View"']] };
