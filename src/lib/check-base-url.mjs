// Pages build absolute links from BASE_URL, so a missing or malformed value fails every page with a 500.
export function checkBaseUrl(value) {
  const url = URL.canParse(value) ? new URL(value) : null
  if (url && ['http:', 'https:'].includes(url.protocol)) return
  throw new Error(
    `BASE_URL is ${value ? `not a valid http(s) URL: "${value}"` : 'missing or empty'}. ` +
      'Set it in .env.local, for example BASE_URL=http://localhost:3000'
  )
}
