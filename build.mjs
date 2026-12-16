// Bundles everything into one offline file: docs/index.html
import { buildSync } from 'esbuild'; import fs from 'fs'; import crypto from 'crypto';
const js = buildSync({ entryPoints: ['src/main.js'], bundle: true, minify: true, write: false, format: 'iife', target: 'es2020', legalComments: 'none' }).outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const ff = [500, 600, 700, 800, 900].map(w => `@font-face{font-family:Overpass;font-weight:${w};font-display:block;src:url(data:font/woff2;base64,${fs.readFileSync(`node_modules/@fontsource/overpass/files/overpass-latin-${w}-normal.woff2`).toString('base64')}) format("woff2")}`).join('\n');
// Only this exact script may run, and the page may not contact any server
const hash = crypto.createHash('sha256').update(js).digest('base64');
const csp = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-${hash}'; style-src 'unsafe-inline'; font-src data:; img-src data: blob:; connect-src 'none'; base-uri 'none'; form-action 'none'">`;
const html = fs.readFileSync('src/index.html', 'utf8').replace('<!--CSP-->', csp).replace('/*CSS*/', () => ff + fs.readFileSync('src/style.css', 'utf8')).replace('/*JS*/', () => js);
fs.mkdirSync('docs', { recursive: true }); fs.writeFileSync('docs/index.html', html); fs.writeFileSync('docs/.nojekyll', ''); console.log('docs/index.html', (html.length / 1e6).toFixed(2), 'MB');
