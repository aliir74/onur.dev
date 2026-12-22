import { APP, inRepos } from './marks'

export const EMAIL = 'hi@aliirani.com'

/** The sections, in order. The id is also the address: /#results. */
export const STEPS = [
  { id: 'hello', name: 'Hello' },
  { id: 'results', name: 'Results' },
  { id: 'agents', name: 'Agents' },
  { id: 'one-app', name: 'One app' },
  { id: 'open-source', name: 'Open source' },
  { id: 'contact', name: 'Contact' }
]

/** `left` is the share of the time that is still there. */
export const RESULTS = [
  {
    what: 'Page load at OVOU',
    before: '10+ s',
    after: 'under 2 s',
    how: 'An N+1 query, found by tracing',
    left: 1 / 5
  },
  {
    what: 'Response time at OVOU',
    before: '5×',
    after: '1×',
    how: 'Django on Kubernetes, with Redis',
    left: 1 / 5
  },
  {
    what: 'Search index build at Balad',
    before: '1 hour',
    after: '20 min',
    how: 'Rewrote how documents are built',
    left: 1 / 3
  },
  {
    what: 'Client response job at Balad',
    before: '1 min',
    after: '5 s',
    how: 'Decoupled two services',
    left: 1 / 12
  }
]

/** Pull requests of ShotPrompt that stay readable when the lens is elsewhere, and the one it opens on. */
export const MILESTONES = new Set([1, 8, 10, 20, 40, 46])
export const APP_OPENS_ON = APP.findIndex((pull) => pull.number === 40)

const OTHER_PEOPLE = [
  'ianyh/Amethyst',
  'isaacrowntree/clickup-cli',
  'stablyai/agent-slack',
  'codingjoe/django-health-check'
]

/** Biggest first: the first four get the large places. */
export const ISLANDS = [
  { name: 'shot-prompt', note: 'Screenshots into agent prompts' },
  { name: 'toop', note: 'Fair volleyball teams, in Telegram' },
  { name: 'news-summarizer', note: 'Persian news, summarized' },
  { name: 'cortex', note: 'My Claude Code skills, as a plugin' },
  { name: 'seda', note: 'Meeting transcripts on the Mac' },
  { name: 'talks', note: 'Slides from my talks' },
  { name: 'twitter-blocker', note: 'Blocks hate speech in replies' },
  { name: 'x-shield', note: 'Goes private when a post blows up' },
  { name: 'persian-vod-tv', note: 'Persian streaming on Samsung TVs' },
  { name: 'CutPilot', note: 'Long videos into short clips' },
  { name: 'culprit', note: 'Which agent is using my CPU' },
  {
    name: 'other people’s projects',
    note: 'Amethyst, clickup-cli, agent-slack, django-health-check',
    repos: OTHER_PEOPLE
  }
].map((island) => {
  const repos = island.repos ?? [`aliir74/${island.name}`]
  return {
    ...island,
    url: island.repos ? null : `https://github.com/${repos[0]}`,
    marks: inRepos(repos).map((pull) => pull.k)
  }
})
