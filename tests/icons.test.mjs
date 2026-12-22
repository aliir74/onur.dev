import assert from 'node:assert/strict'
import test from 'node:test'

const base = process.env.ASHTAD_TEST_URL || 'http://localhost:3000'
const request = (path) => fetch(new URL(path, base), { redirect: 'manual' })

test('the main site and menu share the Star A icon', async () => {
  const res = await request('/')
  assert.equal(res.status, 200)
  const html = await res.text()
  assert.match(html, /<link rel="icon" href="\/icon\.svg[?"]/)
  assert.match(html, /<img [^>]*src="\/icon\.svg"/)
  assert.doesNotMatch(html, /\/ashtad\/nib\./)
  const icon = await request('/icon.svg')
  assert.equal(icon.status, 200)
  assert.match(icon.headers.get('content-type'), /^image\/svg\+xml/)
})

test('the legacy PNG URL serves the same image as the home screen icon', async () => {
  const legacy = await request('/icon')
  const touch = await request('/apple-icon.png')
  for (const res of [legacy, touch]) {
    assert.equal(res.status, 200)
    assert.match(res.headers.get('content-type'), /^image\/png/)
  }
  assert.deepEqual(await legacy.arrayBuffer(), await touch.arrayBuffer())
})

test('clients that request the default favicon get an ICO file', async () => {
  const res = await request('/favicon.ico')
  assert.equal(res.status, 200)
  assert.deepEqual([...new Uint8Array(await res.arrayBuffer(), 0, 4)], [0, 0, 1, 0])
})
