import { readFile, writeFile, mkdir } from 'node:fs/promises';

const pages = ['index.html', 'cursos.html', 'curso.html', 'ranking.html', 'perfil.html', 'jogo.html', 'login.html', 'cadastro.html', 'professor.html'];
const files = [...pages, 'app.js', 'professor.js', 'curso.js', 'style.css'];
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css' };
const assets = {};

for (const file of files) {
  const type = types[file.split('.').at(-1)] + '; charset=utf-8';
  assets['/' + file] = [type, await readFile(new URL('../Front/' + file, import.meta.url), 'utf8')];
}
assets['/'] = assets['/index.html'];

const source = (await readFile(new URL('./index.js', import.meta.url), 'utf8')).replace(/^import .*\n/gm, '');
const questions = (await readFile(new URL('./questions.js', import.meta.url), 'utf8')).replace(/^export /gm, '');
const games = (await readFile(new URL('./game-formats.js', import.meta.url), 'utf8')).replace(/^export /gm, '');
const output = new URL('../dist/server/', import.meta.url);
await mkdir(output, { recursive: true });
await writeFile(new URL('index.js', output), 'const assets = ' + JSON.stringify(assets) + ';\n' + questions + '\n' + games + '\n' + source);
