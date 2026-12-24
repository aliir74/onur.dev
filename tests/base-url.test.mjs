import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

import nextEnv from '@next/env'
import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD, PHASE_PRODUCTION_SERVER } from 'next/constants.js'

import config from '../next.config.mjs'

const quiet = { info() {}, error() {} }

// Loads .env.local the way Next.js does before it reads next.config.mjs.
async function start(phase, envFile) {
  const dir = await mkdtemp(join(tmpdir(), 'base-url-'))
  if (envFile !== undefined) await writeFile(join(dir, '.env.local'), envFile)
  delete process.env.BASE_URL
  nextEnv.loadEnvConfig(dir, true, quiet, true)
  await rm(dir, { recursive: true })
  return config(phase)
}

for (const phase of [PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_SERVER]) {
  for (const [name, envFile, message] of [
    ['no env file', undefined, /missing or empty/],
    ['an empty env file', '', /missing or empty/],
    ['an empty BASE_URL', 'BASE_URL=\n', /missing or empty/],
    ['a BASE_URL that is not a URL', 'BASE_URL=aliirani\n', /not a valid http\(s\) URL: "aliirani"/],
    ['a BASE_URL without a scheme', 'BASE_URL=localhost:3000\n', /not a valid http\(s\) URL: "localhost:3000"/]
  ]) {
    test(`${phase} refuses ${name}`, () => assert.rejects(start(phase, envFile), message))
  }

  test(`${phase} accepts a local URL`, async () => {
    const loaded = await start(phase, 'BASE_URL=http://localhost:3000\n')
    assert.equal(loaded.trailingSlash, false)
  })
}

test('a build does not check BASE_URL', async () => {
  assert.equal((await start(PHASE_PRODUCTION_BUILD, '')).trailingSlash, false)
})
