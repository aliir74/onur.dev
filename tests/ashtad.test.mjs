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

  test(path + ' advertises a working square preview in the language of the letter', async () => {
    const html = await (await request(path + '?utm_source=slack')).text()
    const content = (key) => {
      const tag = html.match(new RegExp(`<meta\\s+(?:property|name)="${key}"\\s+content="([^"]+)"`))
      assert.ok(tag, `Missing metadata: ${key}`)
      return tag[1]
    }
    assert.equal(content('og:title'), html.match(/<title>(.+?)<\/title>/)[1])
    assert.equal(content('og:description'), content('description'))
    assert.equal(content('og:url'), 'https://aliirani.com' + path)
    assert.match(content('og:image:alt'), lang === 'fa' ? /اشتاد/ : /Ashtad/)
    assert.equal(content('twitter:card'), 'summary')

    const image = new URL(content('og:image'))
    assert.equal(image.origin, 'https://www.aliirani.com')
    const res = await request(image.pathname)
    assert.equal(res.status, 200)
    assert.equal(res.headers.get('content-type'), 'image/png')
    const png = Buffer.from(await res.arrayBuffer())
    assert.equal(png.toString('hex', 0, 8), '89504e470d0a1a0a')
    assert.equal(png.readUInt32BE(16), png.readUInt32BE(20))
    assert.equal(png.readUInt32BE(16), Number(content('og:image:width')))
    assert.equal(png.readUInt32BE(20), Number(content('og:image:height')))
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
