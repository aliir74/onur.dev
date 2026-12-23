// Run node scripts/ashtad-preview.mjs after changing the letter's seal.
import { readFile, writeFile } from 'node:fs/promises'
import { ImageResponse } from 'next/og.js'
import { createElement } from 'react'

const folder = new URL('../public/ashtad/', import.meta.url)
const seal = await readFile(new URL('seal.svg', folder), 'utf8')
const envelope = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800">
  <defs>
    <linearGradient id="paper" x2="0" y2="1">
      <stop stop-color="#fffbf1"/><stop offset="1" stop-color="#f4e6cd"/>
    </linearGradient>
    <linearGradient id="side" x2="0" y2="1">
      <stop stop-color="#dbc6a5"/><stop offset="1" stop-color="#f5ead6"/>
    </linearGradient>
  </defs>
  <rect width="800" height="800" fill="url(#side)"/>
  <path d="M-20 772L400 354L820 772V800H-20Z" fill="url(#paper)" stroke="#ccb698" stroke-width="5"/>
  <path d="M0 116L400 486L800 116V0H0Z" fill="#72512e" opacity=".12"/>
  <path d="M-10 95L400 470L810 95V-10H-10Z" fill="url(#paper)" stroke="#c8ad87" stroke-width="5"/>
  <circle cx="400" cy="409" r="194" fill="#72512e" opacity=".13"/>
  <circle cx="400" cy="400" r="193" fill="#fff6e4"/>
</svg>`

const layer = (svg, size, rotate = 0) =>
  createElement('img', {
    src: 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64'),
    width: size,
    height: size,
    style: { position: 'absolute', top: (800 - size) / 2, left: (800 - size) / 2, transform: `rotate(${rotate}deg)` }
  })

const card = createElement('div', { style: { display: 'flex' } }, layer(envelope, 800), layer(seal, 400, -8))
const image = new ImageResponse(card, { width: 800, height: 800 })
await writeFile(new URL('preview.png', folder), new Uint8Array(await image.arrayBuffer()))
