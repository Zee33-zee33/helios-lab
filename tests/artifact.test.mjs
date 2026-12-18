import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Script } from 'node:vm';

const html=readFileSync(new URL('../app/Helios-Lab.html',import.meta.url),'utf8');
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map((match)=>match[1]);
const available=new Set(ids);
const script=html.split('<script>\n')[1]?.split('</script>')[0];
test('offline artifact parses and has no runtime asset URLs', () => {
  assert.ok(script);
  new Script(script);
  assert.doesNotMatch(html,/<script[^>]*src=|<link[^>]*rel="stylesheet"|<!-- HELIOS_/i);
});
test('HTML IDs and controls have a matching element', () => {
  assert.equal(ids.length,available.size);
  for (const match of script.matchAll(/(?:\$\(|setText\()'([\w-]+)'\s*[,)]/g)) {
    assert.ok(available.has(match[1]),'Missing HTML ID: '+match[1]);
  }
});
test('public entry points and credits are present', () => {
  for (const id of ['solar-panel','planet-panel','life-panel','climate-earth','orbit-a','storm-speed']) {
    assert.ok(available.has(id),'Missing public control: '+id);
  }
  assert.match(html,/Created by Z\. Inshan/);
});
