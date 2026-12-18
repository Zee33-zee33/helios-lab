import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { Script } from 'node:vm';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');
const order = JSON.parse(await read('./source-order.json'));
const [template, styles, ...sources] = await Promise.all([
  read('../src/index.template.html'),
  read('../src/styles.css'),
  ...order.map((name) => read('../src/' + name))
]);
const bundle = "'use strict';\n(() => {\n" + sources.join('\n') + '\n})();\n';
new Script(bundle, { filename: 'Helios Lab browser bundle' });

function inline(document, marker, value) {
  if (document.split(marker).length !== 2) throw new Error('Expected one ' + marker);
  return document.replace(marker, () => value);
}

if (/<\/script/i.test(bundle) || /<\/style/i.test(styles)) {
  throw new Error('Source contains a closing HTML tag inside an inline asset');
}
const html = inline(inline(template, '<!-- HELIOS_STYLES -->', '<style>\n' + styles + '</style>'),
  '<!-- HELIOS_SCRIPT -->', '<script>\n' + bundle + '</script>');
const dist = new URL('../dist/', import.meta.url);
const release = new URL('../app/Helios-Lab.html', import.meta.url);
await mkdir(dist, { recursive: true });
await writeFile(new URL('index.html', dist), html);
if (process.argv.includes('--release')) {
  await mkdir(new URL('.', release), { recursive: true });
  await writeFile(release, html);
}
if (process.argv.includes('--check') && (await readFile(release, 'utf8')) !== html) {
  throw new Error('Offline artifact is stale. Run npm run release:html.');
}
console.log('Built dist/index.html (' + Buffer.byteLength(html).toLocaleString('en-US') + ' bytes)');
