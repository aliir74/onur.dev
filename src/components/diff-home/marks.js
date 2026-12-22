import snapshot from './marks.json'

/**
 * Every pull request Ali merged up to 22 December 2026, oldest month first. It is a snapshot: nothing here is fetched.
 * A private pull request carries only its month, whether it grew the code, and whether an agent signed it. The order
 * inside a month is random, so it does not give away the day either.
 *
 * marks.json holds:
 *   flags   one character per pull request: 48 + sign + 3 if an agent signed it + 6 if it is public
 *   months  [months since January 2017, how many merged that month]
 *   listed  [index, repo, number, day of the month, title or null] for the public ones that the page names
 *   face    x and y of each mark in a 340 by 440 portrait, times 10
 *   size    relative size of each mark in the portrait, times 100
 */
export const COUNT = snapshot.count
export const FACE = snapshot.face
export const FACE_SIZE = snapshot.size

export const GREW = 0
export const SHRANK = 1
export const EVEN = 2

const FIRST_YEAR = 2017
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export const sign = new Uint8Array(COUNT)
export const signed = new Uint8Array(COUNT)
export const isPublic = new Uint8Array(COUNT)
const month = new Uint16Array(COUNT)

for (let k = 0; k < COUNT; k++) {
  const code = snapshot.flags.charCodeAt(k) - 48
  sign[k] = code % 3
  signed[k] = Math.floor(code / 3) % 2
  isPublic[k] = Math.floor(code / 6)
}

let filled = 0
for (const [value, merged] of snapshot.months) {
  month.fill(value, filled, filled + merged)
  filled += merged
}

export const ALL = Array.from({ length: COUNT }, (_, k) => k)
export const quarterOf = (k) => Math.floor(month[k] / 3)
export const quarterName = (quarter) =>
  `${MONTHS[(quarter % 4) * 3]} to ${MONTHS[(quarter % 4) * 3 + 2]} ${FIRST_YEAR + Math.floor(quarter / 4)}`
export const quarterIn = (year, quarter) => (year - FIRST_YEAR) * 4 + quarter - 1
export const monthName = (k) => `${MONTHS[month[k] % 12]} ${FIRST_YEAR + Math.floor(month[k] / 12)}`

/** Title, repo and link of the public pull requests, by index. */
export const details = new Map(
  snapshot.listed.map(([k, repo, number, day, title]) => [
    k,
    {
      k,
      repo: snapshot.repos[repo],
      number,
      day,
      title,
      url: `https://github.com/${snapshot.repos[repo]}/pull/${number}`
    }
  ])
)

export const inRepos = (repos) => [...details.values()].filter((pull) => repos.includes(pull.repo))

export const total = {
  grew: sign.filter((value) => value === GREW).length,
  shrank: sign.filter((value) => value === SHRANK).length,
  even: sign.filter((value) => value === EVEN).length,
  signed: signed.filter(Boolean).length,
  unsigned: signed.filter((value) => !value).length,
  public: isPublic.filter(Boolean).length
}

/** ShotPrompt, newest pull request first, with the day of the project each one was merged on. */
const APP_STARTED = Date.UTC(2026, 9, 29)
export const APP = inRepos(['aliir74/shot-prompt'])
  .reverse()
  .map((pull) => ({
    ...pull,
    projectDay: Math.round((Date.UTC(FIRST_YEAR, month[pull.k], pull.day) - APP_STARTED) / 864e5) + 1,
    date: `${pull.day} ${monthName(pull.k)}`
  }))
