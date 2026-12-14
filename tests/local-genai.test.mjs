import test from 'node:test';
import assert from 'node:assert/strict';
import { ControllerError, requestIdFor, loadConfiguration } from '../apps/dsh-plugins/local-genai/index.mjs';

const TOKEN = 'abcdefghijklmnop1234';

function fakeIo({ size = 10, file = true, text = `${TOKEN}\n`, token = '/root/token.txt', root = '/root' } = {}) {
  return {
    realpath: async p => (p === root ? root : token),
    stat: async () => ({ isFile: () => file, size }),
    readFile: async () => text,
  };
}
const base = { controllerUrl: 'http://127.0.0.1:9000', tokenFile: 'token.txt', workspaceRoot: '/root' };

test('ControllerError carries defaults and options', () => {
  const plain = new ControllerError('boom');
  assert.equal(plain.name, 'ControllerError');
  assert.equal(plain.status, null);
  assert.equal(plain.uncertain, false);
  assert.equal(plain.requestId, null);
  assert.equal(plain.receipt, null);
  const full = new ControllerError('x', { status: 503, uncertain: true, requestId: 'r', receipt: { a: 1 } });
  assert.equal(full.status, 503);
  assert.equal(full.uncertain, true);
  assert.equal(full.requestId, 'r');
  assert.deepEqual(full.receipt, { a: 1 });
});

test('requestIdFor is a deterministic v5-style uuid', () => {
  const a = requestIdFor('s', 'c', 'op');
  assert.equal(a, requestIdFor('s', 'c', 'op'));
  assert.notEqual(a, requestIdFor('s', 'c', 'other'));
  assert.match(a, /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
});

test('loadConfiguration rejects non-object config', async () => {
  await assert.rejects(() => loadConfiguration(null, fakeIo()), /requires controllerUrl/);
  await assert.rejects(() => loadConfiguration('x', fakeIo()), /requires controllerUrl/);
});

test('loadConfiguration rejects non-loopback or decorated controller URLs', async () => {
  for (const url of ['https://127.0.0.1:1/', 'http://example.com/', 'http://u:p@127.0.0.1:1/', 'http://127.0.0.1:1/?q=1', 'http://127.0.0.1:1/#h', 'http://127.0.0.1:1/path']) {
    await assert.rejects(() => loadConfiguration({ ...base, controllerUrl: url }, fakeIo()), /plain loopback HTTP origin/, url);
  }
});

test('loadConfiguration requires a string tokenFile', async () => {
  await assert.rejects(() => loadConfiguration({ ...base, tokenFile: undefined }, fakeIo()), /tokenFile must be configured/);
});

test('loadConfiguration rejects token paths outside the root', async () => {
  await assert.rejects(() => loadConfiguration(base, fakeIo({ token: '/elsewhere/token.txt' })), /inside workspaceRoot/);
  await assert.rejects(() => loadConfiguration(base, fakeIo({ token: '/root' })), /inside workspaceRoot/);
});

test('loadConfiguration rejects unbounded or non-file credentials', async () => {
  await assert.rejects(() => loadConfiguration(base, fakeIo({ size: 16385 })), /bounded regular file/);
  await assert.rejects(() => loadConfiguration(base, fakeIo({ file: false })), /bounded regular file/);
});

test('loadConfiguration rejects malformed tokens', async () => {
  await assert.rejects(() => loadConfiguration(base, fakeIo({ text: 'short' })), /invalid format/);
  await assert.rejects(() => loadConfiguration(base, fakeIo({ text: 'has space in token 12345' })), /invalid format/);
});

test('loadConfiguration returns origin and trimmed token', async () => {
  const result = await loadConfiguration(base, fakeIo());
  assert.deepEqual(result, { controllerUrl: 'http://127.0.0.1:9000', token: TOKEN });
});
