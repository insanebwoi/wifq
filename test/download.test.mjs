import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { download } from '../lib/downloads.mjs';

test('the download page only offers apps that exist', () => {
  const page = download('/download', {}).data.toString();
  assert.doesNotMatch(page, /\{\{/);
  assert.match(page, /id="ios" data-link=""/);
  for (const [k, f] of [['android', 'Wifq.apk'], ['mac', 'Wifq.dmg']]) {
    const there = existsSync(new URL(`../downloads/${f}`, import.meta.url));
    assert.equal(page.includes(`id="${k}" data-link="/download/${f}"`), there);
    assert.equal(!!download(`/download/${f}`), there);
  }
});
test('only Apple’s own address is used for iPhone', () => {
  const link = (l) => /id="ios" data-link="([^"]*)"/.exec(download('/download', { IOS_LINK: l }).data)[1];
  assert.equal(link('https://apps.apple.com/in/app/wifq/id1'), 'https://apps.apple.com/in/app/wifq/id1');
  assert.equal(link('https://evil.example/apps.apple.com/'), ''); assert.equal(link('https://apps.apple.com/"onclick="x'), '');
});
test('no other file can be asked for', () => {
  for (const p of ['/download/../server.mjs', '/download/', '/download/.env', '/constructor', '/shots/../../.env']) assert.equal(download(p), null);
});
