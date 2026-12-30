// Fabrique Reina.apk sans Gradle : node fabrique.mjs [--essai]. REINA_OUTILS : le dossier qui contient android-sdk et jdk17
import { execFileSync } from 'child_process'; import fs from 'fs'; import path from 'path'; import { randomBytes } from 'crypto'; import { prepare } from './moteur.mjs';
const ICI = import.meta.dirname, O = process.env.REINA_OUTILS || path.join(ICI, '..', '..', 'outils'), S = path.join(O, 'android-sdk'), BT = path.join(S, 'build-tools', '35.0.0'), J = path.join(O, 'jdk17', 'bin'), PLAT = path.join(S, 'platforms', 'android-35', 'android.jar'), essai = process.argv.includes('--essai');
const V = JSON.parse(fs.readFileSync(path.join(ICI, 'version.json'), 'utf8')), T = path.join(ICI, 'construit'), env = { ...process.env, JAVA_HOME: path.join(O, 'jdk17') };
const lance = (f, a) => execFileSync(f, a, { cwd: ICI, env, stdio: ['ignore', 'inherit', 'inherit'] }), java = (jar, ...a) => lance(path.join(J, 'java.exe'), ['-cp', path.join(BT, 'lib', jar), ...a]);
fs.rmSync(T, { recursive: true, force: true }); for (const d of ['res', 'gen', 'classes', 'dex']) fs.mkdirSync(path.join(T, d), { recursive: true });
const tous = (d, e) => fs.readdirSync(d, { recursive: true }).filter(f => f.endsWith(e)).map(f => path.join(d, f)), aapt = path.join(BT, 'aapt2.exe');
lance(aapt, ['compile', '--dir', path.join(ICI, 'res'), '-o', path.join(T, 'res.zip')]);
lance(aapt, ['link', '-I', PLAT, '--manifest', 'AndroidManifest.xml', '--java', path.join(T, 'gen'), '--min-sdk-version', '30', '--target-sdk-version', '35', '--version-code', String(V.code), '--version-name', V.nom, ...(essai ? ['--debug-mode'] : []), '-o', path.join(T, 'a.apk'), path.join(T, 'res.zip')]);
lance(path.join(J, 'javac.exe'), ['-encoding', 'UTF-8', '-source', '17', '-target', '17', '-Xlint:-options', '-classpath', PLAT, '-d', path.join(T, 'classes'), ...tous(path.join(ICI, 'src'), '.java'), ...tous(path.join(T, 'gen'), '.java')]);
java('d8.jar', 'com.android.tools.r8.D8', '--release', '--min-api', '30', '--lib', PLAT, '--output', path.join(T, 'dex'), ...tous(path.join(T, 'classes'), '.class'));
lance(path.join(J, 'jar.exe'), ['uf0', path.join(T, 'a.apk'), '-C', path.join(T, 'dex'), 'classes.dex', '-C', ICI, 'assets']);
await prepare(O, T); fs.rmSync(path.join(T, 'assets', 'moteur', 'x'), { force: true }); lance(path.join(J, 'jar.exe'), ['uf', path.join(T, 'a.apk'), '-C', T, 'lib', '-C', T, 'assets']); // le moteur des modèles locaux, compressé
lance(path.join(BT, 'zipalign.exe'), ['-f', '-p', '4', path.join(T, 'a.apk'), path.join(T, 'b.apk')]);
// la signature reste la même à chaque version, sinon Android refuse la mise à jour : garder le dossier « cle »
const K = path.join(ICI, 'cle'), ks = path.join(K, 'reina.p12'), mdp = path.join(K, 'motdepasse.txt');
if (!fs.existsSync(ks)) { fs.mkdirSync(K, { recursive: true }); fs.writeFileSync(mdp, randomBytes(24).toString('hex')); lance(path.join(J, 'keytool.exe'), ['-genkeypair', '-keystore', ks, '-storetype', 'PKCS12', '-alias', 'reina', '-keyalg', 'RSA', '-keysize', '3072', '-validity', '12000', '-dname', 'CN=Reina', '-storepass:file', mdp]); }
const fin = path.join(essai ? T : ICI, essai ? 'essai.apk' : 'Reina.apk'); java('apksigner.jar', 'com.android.apksigner.ApkSignerTool', 'sign', '--ks', ks, '--ks-key-alias', 'reina', '--ks-pass', 'file:' + mdp, '--min-sdk-version', '30', '--out', fin, path.join(T, 'b.apk')); fs.rmSync(fin + '.idsig', { force: true }); if (!essai) fs.writeFileSync(path.join(ICI, 'pret.json'), JSON.stringify(V)); // ce que les téléphones voient comme mise à jour
console.log(fin, (fs.statSync(fin).size / 1e6).toFixed(2) + ' Mo');
