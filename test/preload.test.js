const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { it } = require('node:test');

const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const matches = (text, pattern) => [...text.matchAll(pattern)].map((match) => match[1]).sort();

// A channel missing in preload.js only shows up at runtime, when an action in
// the app silently does nothing.
it('exposes exactly the channels that the main process handles', () => {
  const handled = matches(read('main.js'), /ipcMain\.on\('(\w+)'/g);
  const exposed = matches(read('preload.js'), /^ {2}'(\w+)',$/gm);

  assert.ok(handled.length > 0);
  assert.deepEqual(exposed, handled);
});

it('calls exactly the functions that the main process offers', () => {
  const offered = matches(read('main.js'), /ipcMain\.handle\('(\w+)'/g);
  const called = matches(read('preload.js'), /ipcRenderer\.invoke\('(\w+)'/g);

  assert.ok(offered.length > 0);
  assert.deepEqual(called, offered);
});
