/* The app version is defined once (shared/version.js); shared/boot.js adds it to every address, so the html pages hold no version numbers. Read-only, no network. */
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {existsSync, readFileSync} from 'node:fs';
const version = /window\.FK_V\s*=\s*'([^']+)'/.exec(readFileSync('shared/version.js', 'utf8'))?.[1];
function boot(page) {
  const writes = [], maps = [];
  const document = {currentScript: {getAttribute: name => name === 'data-page' ? page : null}, write: html => writes.push(html), createElement: () => ({}), head: {appendChild: node => maps.push(node)}};
  const window = {FK_V: version};
  vm.runInNewContext(readFileSync('shared/boot.js', 'utf8'), {window, document});
  window.FKBoot.scripts();
  return {writes, maps};
}
test('shared/version.js defines a plain dotted version', () => {
  assert.match(version ?? '', /^\d+\.\d+\.\d+$/);
});
test('html pages hold no version numbers and start the boot script', () => {
  for (const [file, page] of [['app.html', 'app'], ['index.html', 'editor']]) {
    const source = readFileSync(file, 'utf8');
    assert.doesNotMatch(source, /\?v=\d/, file + ' must not contain a literal ?v=<number>; build it from window.FK_V');
    assert.ok(source.includes('<script src="shared/version.js"></script>'), file + ' must load shared/version.js');
    assert.ok(source.includes('<script src="shared/boot.js" data-page="' + page + '"></script>'), file + ' must load shared/boot.js for page ' + page);
    assert.ok(source.includes('<script>FKBoot.scripts()</script>'), file + ' must call FKBoot.scripts()');
  }
});
test('every file the boot script loads exists and carries the one app version', () => {
  for (const page of ['app', 'editor']) {
    const {writes, maps} = boot(page), urls = [...writes.join('').matchAll(/(?:href|src)="([^"]+)"/g)].map(match => match[1]);
    assert.ok(urls.length > 0, page + ': nothing is loaded');
    for (const url of urls) {
      if (/^https?:/.test(url)) continue;
      const [path, query] = url.split('?');
      assert.ok(existsSync(path), page + ': missing ' + path);
      assert.equal(query, 'v=' + version, page + ': ' + url);
    }
    for (const node of maps) {
      for (const value of Object.values(JSON.parse(node.textContent).imports)) {
        const [path, query] = value.replace(/^\.\//, '').split('?');
        assert.ok(existsSync(path), page + ': missing module ' + path);
        assert.equal(query, 'v=' + version, page + ': ' + value);
      }
    }
  }
});
