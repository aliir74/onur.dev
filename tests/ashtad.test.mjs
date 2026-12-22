import assert from 'node:assert/strict'
import test from 'node:test'

const base = process.env.ASHTAD_TEST_URL || 'http://localhost:3000'
const request = (path) => fetch(new URL(path, base), { redirect: 'manual' })

test('legacy signature redirects permanently with its query intact', async () => {
  const query = '?utm_source=signal&ref=signature'
  const res = await request('/assistant' + query)
  assert.equal(res.status, 308)
  assert.equal(new URL(res.headers.get('location'), base).href, new URL('/ashtad' + query, base).href)
})

for (const [path, lang, dir, other, phrase] of [
  ['/ashtad', 'en', 'ltr', '/ashtad/fa', 'I read and approved every word.'],
  ['/ashtad/fa', 'fa', 'rtl', '/ashtad', 'خودم خوانده‌ام و تأیید کرده‌ام']
]) {
  test(path + ' serves the letter directly and switches languages', async () => {
    const res = await request(path + '?utm_source=telegram')
    assert.equal(res.status, 200)
    const html = (await res.text()).replace(/\s+/g, ' ')
    assert.ok(html.includes(`<html lang="${lang}" dir="${dir}">`))
    assert.ok(html.includes(`<link rel="canonical" href="https://aliirani.com${path}"`))
    assert.ok(html.includes(`<a class="lang" href="${other}"`))
    assert.ok(html.includes(phrase))
    assert.match(html, /<link rel="icon" href="\/ashtad\/nib\.svg"/)
    assert.match(html, /<link rel="apple-touch-icon" href="\/ashtad\/nib\.png"/)
    assert.match(html, /<img class="seal" src="\/ashtad\/seal\.svg"/)
    assert.ok(html.includes('/_vercel/insights/script.js'))
    assert.ok(html.includes('https://www.iranicaonline.org/articles/correspondence-i/'))
  })
}

for (const [file, type] of [
  ['letter.css', 'text/css'],
  ['vazirmatn.woff2', 'font/woff2'],
  ['nib.svg', 'image/svg+xml'],
  ['nib.png', 'image/png'],
  ['seal.svg', 'image/svg+xml']
]) {
  test('serves ' + file, async () => {
    const res = await request('/ashtad/' + file)
    assert.equal(res.status, 200)
    assert.ok(res.headers.get('content-type').startsWith(type))
  })
}
