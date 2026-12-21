import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const page=readFileSync(new URL('../app/Helios-Lab.html',import.meta.url),'utf8');
const style=readFileSync(new URL('../src/styles.css',import.meta.url),'utf8');
test('primary landmark and keyboard skip link have a unique focusable target',()=>{
 assert.equal([...page.matchAll(/<main(?:\s|>)/g)].length,1);
 assert.equal([...page.matchAll(/id="main-content"/g)].length,1);
 assert.match(page,/href="#main-content">Skip to content/);
 assert.match(page,/id="main-content" tabindex="-1"/);
});
test('no-script notice and accessible focus and motion preferences are available',()=>{
 assert.match(page,/<noscript>/);
 assert.match(style,/focus-visible/);
 assert.match(style,/prefers-reduced-motion:reduce/);
});
