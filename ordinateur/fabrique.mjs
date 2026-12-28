// Fabrique Reina-PC.exe, l'installateur pour les autres PC : node fabrique.mjs [version]
import { execFileSync } from 'child_process'; import fs from 'fs'; import path from 'path';
const I = import.meta.dirname, P = path.join(I, 'package.json'), x = JSON.parse(fs.readFileSync(P, 'utf8')); if (process.argv[2]) { x.version = process.argv[2] + (process.argv[2].split('.').length === 2 ? '.0' : ''); fs.writeFileSync(P, JSON.stringify(x)); }
fs.rmSync(path.join(I, 'construit'), { recursive: true, force: true }); const env = { ...process.env, CSC_IDENTITY_AUTO_DISCOVERY: 'false' }; delete env.ELECTRON_RUN_AS_NODE;
execFileSync(process.execPath, [path.join(I, 'node_modules', 'electron-builder', 'cli.js'), '--win', '--x64', '--publish', 'never'], { cwd: I, stdio: 'inherit', env });
fs.copyFileSync(path.join(I, 'construit', 'Reina-PC.exe'), path.join(I, 'Reina-PC.exe')); fs.writeFileSync(path.join(I, 'pret.json'), JSON.stringify({ nom: x.version })); fs.rmSync(path.join(I, 'construit'), { recursive: true, force: true });
console.log('Reina-PC.exe', (fs.statSync(path.join(I, 'Reina-PC.exe')).size / 1e6).toFixed(0) + ' Mo');
