'use strict'

const assert = require('node:assert')
const test = require('node:test')
const api = require('../src/js/12-comments-overview.js')

test('merge keeps every comment on the page it records (no re-homing)', () => {
  const existing = [{ id: 'a1', page: 'P:/a.html', text: 'x' }]
  const incoming = [
    { id: 'b1', page: 'P:/b.html', text: 'y' },
    { id: 'a1', page: 'P:/c.html', text: 'dup id, different page' },
  ]
  const merged = api.merge(existing, incoming)
  assert.strictEqual(merged.length, 3)
  assert.strictEqual(merged[1].page, 'P:/b.html')
  assert.notStrictEqual(merged[2].id, 'a1')
  assert.strictEqual(merged[2].page, 'P:/c.html')
  assert.strictEqual(existing.length, 1, 'input not mutated')
})

test('merge drops comments that carry nothing', () => {
  assert.strictEqual(api.merge([], [{ id: 'x' }, null, { id: 'y', text: 'ok' }]).length, 1)
})

test('pagePath strips only the project prefix', () => {
  assert.strictEqual(api.pagePath({ page: 'P:/x.html' }, 'P'), '/x.html')
  assert.strictEqual(api.pagePath({ page: '/x.html' }, ''), '/x.html')
  assert.strictEqual(api.pagePath({ page: 'P:/p:q.html' }, 'P'), '/p:q.html')
})

test('read tolerates missing or malformed storage', () => {
  global.window = { localStorage: { getItem: () => '{not json' } }
  assert.deepStrictEqual(api.read('P').comments, [])
  global.window = { localStorage: { getItem: () => '{"comments":[{"id":"x","page":"P:/x.html"}]}' } }
  assert.strictEqual(api.read('P').comments.length, 1)
})

test('export payload carries the whole site scope', () => {
  const payload = api.exportPayload('P', [{ id: 'x', page: 'P:/x.html' }])
  assert.strictEqual(payload.scope, 'site')
  assert.strictEqual(payload.comments.length, 1)
})
