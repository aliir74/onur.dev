import Link from 'next/link'
import localFont from 'next/font/local'

import { PROFILES } from '@/lib/constants'
import { cn } from '@/lib/utils'
import { APP_OPENS_ON, EMAIL, ISLANDS, RESULTS, STEPS } from './content'
import { DiffStage } from './diff-stage'
import { APP, COUNT, total } from './marks'
import styles from './diff-home.module.css'

const monaSans = localFont({
  src: '../../assets/fonts/MonaSans-latin-wdth-wght.woff2',
  weight: '200 900',
  declarations: [{ prop: 'font-stretch', value: '75% 125%' }],
  display: 'block',
  variable: '--font-mona-sans'
})

const number = (value) => value.toLocaleString('en-US')
const signedShare = 'four in five' // 642 of the 806 merged since the first signed one

/** A headline in the shape of a diff: a thin line goes, a heavy line comes. */
// million-ignore
const Diff = ({ label, removed, unchanged, added }) => (
  <h2 className={styles.diff} aria-label={label}>
    {removed && (
      <span className={styles.removed} data-text={removed} aria-hidden="true">
        <i>{removed}</i>
      </span>
    )}
    {unchanged && (
      <span className={styles.unchanged} aria-hidden="true">
        <i>{unchanged}</i>
      </span>
    )}
    <span className={styles.added} aria-hidden="true">
      <i>{added}</i>
    </span>
  </h2>
)

// million-ignore
const Next = ({ to, children }) => (
  <a href={`#${STEPS[to].id}`} data-step={to} className={styles.next}>
    {children}
  </a>
)

// million-ignore
const Panel = ({ step, className, children }) => (
  <section
    data-part="panel"
    data-on={step === 0 ? '' : undefined}
    aria-label={STEPS[step].name}
    className={cn(styles.panel, className)}
  >
    {children}
  </section>
)

// million-ignore
const Filter = ({ name, icon, children }) => (
  <button type="button" data-part="filter" data-filter={name} aria-pressed="false">
    <svg viewBox="0 0 12 12" aria-hidden="true">
      {icon}
    </svg>
    <span>{children}</span>
  </button>
)

/** The homepage: one mark per merged pull request, and every section draws something else with the same marks. */
// million-ignore
export function DiffHome() {
  const opened = APP[APP_OPENS_ON]

  return (
    <DiffStage className={cn(styles.root, monaSans.variable)}>
      <noscript>
        <style>{`[data-part="panel"] { position: relative !important; opacity: 1 !important; visibility: visible !important }`}</style>
      </noscript>

      <header className={styles.top}>
        <h1>Ali Irani</h1>
        <nav aria-label="Sections">
          {STEPS.map(({ id, name }, i) => (
            <a
              key={id}
              href={`#${id}`}
              data-part="tab"
              data-step={i}
              data-text={name}
              aria-current={i === 0 ? 'step' : undefined}
            >
              {name}
            </a>
          ))}
        </nav>
      </header>

      <div className={styles.stage} data-part="stage">
        <canvas data-part="canvas" aria-hidden="true" />

        <Panel step={0} className={styles.hello}>
          <div className={styles.copy}>
            <Diff
              label="Removed: the boring work. Added: software that does it."
              removed="the boring work"
              added={
                <>
                  software
                  <br />
                  that does it
                </>
              }
            />
            <p>
              I’m Ali, a software engineer and team lead in Vancouver. This is my face, drawn with my {number(COUNT)}{' '}
              merged pull requests: 2017 at the collar, December 2026 in the hair.
            </p>
            <p>Point at a mark, or tap it, to see what it was.</p>
            <Next to={1}>What the work did</Next>
            <p className={styles.note}>{'// occasional Persian tar player'}</p>
          </div>
          <div className={styles.face} data-part="face" />
        </Panel>

        <Panel step={1} className={styles.results}>
          <div className={styles.resultsHead}>
            <Diff label="Removed: the wait. Added: what is left of it." removed="the wait" added="what’s left of it" />
            <div>
              <p>
                Each bar is how long something used to take. What falls off is the time I took out. Here the marks only
                stand for time. Press a row to run it again.
              </p>
              <Next to={2}>Who writes the code now</Next>
            </div>
          </div>
          <ol>
            {RESULTS.map(({ what, before, after, how }) => (
              <li key={what} data-part="result">
                <button type="button">
                  <strong>{what}</strong>
                  <span className={styles.change}>
                    <i data-text={before}>
                      <u>{before}</u>
                    </i>
                    <span className="sr-only"> to </span>
                    <b>{after}</b>
                  </span>
                  <small>{how}</small>
                </button>
                <div className={styles.track} data-part="track" />
              </li>
            ))}
          </ol>
          <div className={styles.heap} data-part="heap" />
        </Panel>

        <Panel step={2} className={styles.agents}>
          <div className={styles.chart} data-part="chart" />
          <div className={styles.copy}>
            <Diff
              label="Removed: my name. Added: my name and an agent’s."
              removed="my name"
              added={
                <>
                  my name and
                  <br />
                  an agent’s
                </>
              }
            />
            <div className={styles.agentsText}>
              <div>
                <p>
                  The same marks, stacked by quarter. The first orange one was merged on 5 September 2025. Since then,{' '}
                  {signedShare} pull requests say an agent helped.
                </p>
                <Next to={3}>One app, start to finish</Next>
              </div>
              <p className={styles.note}>
                {'// M.Sc. in AI'}
                <br />
                {'// the initials are a coincidence'}
                <br />
                {'// 2017 to 2022 looks empty:'}
                <br />
                {'// that code is on Tapsi’s and'}
                <br />
                {'// Balad’s servers'}
              </p>
            </div>
          </div>
        </Panel>

        <Panel step={3} className={styles.app}>
          <div className={styles.copy}>
            <Diff label="Removed: an empty repo. Added: two apps." removed="an empty repo" added="two apps" />
            <p>
              ShotPrompt turns a screenshot and one sentence into a task for a coding agent, on a Mac or an iPhone. It
              took {APP.length} pull requests in 51 days. Run along the log to read them.
            </p>
            <Next to={4}>The rest of the public code</Next>
            <div className={styles.detail}>
              <span data-part="detail-when">{`Day ${opened.projectDay}, ${opened.date}`}</span>
              <b data-part="detail-title">{opened.title}</b>
              <a data-part="detail-link" href={opened.url} target="_blank" rel="noopener noreferrer">
                {`Pull request #${opened.number} on GitHub`}
              </a>
            </div>
            <p className={cn(styles.note, styles.wideOnly)}>{'// the strip is all my other merges'}</p>
          </div>
          <div className={styles.strip} data-part="strip" />
          <ol
            className={styles.log}
            data-part="log"
            aria-label="ShotPrompt pull requests, newest first. Use the up and down arrow keys."
          >
            {APP.map(({ number: id, projectDay, title, url }, i) => (
              <li key={id}>
                <a href={url} target="_blank" rel="noopener noreferrer" tabIndex={i === APP_OPENS_ON ? 0 : -1}>
                  <i>{projectDay}</i> {title}
                </a>
              </li>
            ))}
          </ol>
        </Panel>

        <Panel step={4} className={styles.source}>
          <div className={styles.copy}>
            <Diff
              label="Removed: take my word for it. Added: read the code."
              removed="take my word for it"
              added="read the code"
            />
            <div data-part="sea-text">
              <p>
                {total.public} of the {number(COUNT)} are public. Each island is a project, one mark per pull request.
                The pale sea is private work. The bright marks in it are smaller public repos.
              </p>
              <Next to={5}>Open one with me</Next>
              <p className={styles.note}>{'// toop picks our volleyball teams'}</p>
            </div>
          </div>
          {ISLANDS.map(({ name, note, url }) => {
            const Label = url ? 'a' : 'div'
            return (
              <Label
                key={name}
                className={styles.island}
                data-part="island"
                {...(url && { href: url, target: '_blank', rel: 'noopener noreferrer' })}
              >
                <span className={styles.pool} data-part="pool" />
                <span className={styles.islandName} data-part="sea-text">
                  {name}
                  <small>{note}</small>
                </span>
              </Label>
            )
          })}
        </Panel>

        <Panel step={5} className={styles.contact}>
          <div className={styles.copy}>
            <Diff
              label={`${number(COUNT)} merged. Added: 1 open, and it is yours.`}
              unchanged={`${number(COUNT)} merged`}
              added="1 open: yours"
            />
            <div className={styles.request}>
              <label htmlFor="pull-request-title">Title of your pull request</label>
              <input
                id="pull-request-title"
                data-part="title"
                type="text"
                maxLength={90}
                autoComplete="off"
                enterKeyHint="send"
                placeholder="Help my team use agents"
              />
              <a data-part="send" href={`mailto:${EMAIL}`}>
                Open pull request
              </a>
              <p>It’s an email to {EMAIL}. The title becomes the subject.</p>
            </div>
            <p className={styles.note}>
              {'// the moving marks are an idea I borrowed from '}
              <a href="https://www.maryamakhyani.com/" target="_blank" rel="noopener noreferrer">
                maryamakhyani.com
              </a>
            </p>
          </div>
          <div className={styles.plus} data-part="plus" />
          <div className={styles.yours} data-part="yours" aria-hidden="true">
            <span>yours</span>
          </div>
        </Panel>

        <div className={styles.tip} data-part="tip">
          <b data-part="tip-title" />
          <span data-part="tip-text" />
          <a data-part="tip-link" href="https://github.com/aliir74" target="_blank" rel="noopener noreferrer" hidden>
            Open on GitHub
          </a>
        </div>
      </div>

      <footer className={styles.foot}>
        <div className={styles.filters} role="group" aria-label="Highlight one kind of mark">
          <Filter name="grew" icon={<path d="M6 1v10M1 6h10" />}>
            {number(total.grew)} grew<span className={styles.wideOnly}> the code</span>
          </Filter>
          <Filter name="shrank" icon={<path d="M1 6h10" />}>
            {total.shrank} shrank<span className={styles.wideOnly}> it</span>
          </Filter>
          <Filter name="even" icon={<circle cx="6" cy="6" r="2.2" />}>
            {total.even} even
          </Filter>
          <Filter name="signed" icon={<rect x="1" y="1" width="10" height="10" rx="2" />}>
            {total.signed} signed by an agent
          </Filter>
          <Filter name="unsigned" icon={<rect x="1" y="1" width="10" height="10" rx="2" />}>
            {total.unsigned} not
          </Filter>
        </div>
        <nav className={styles.links} aria-label="The rest of the site">
          <Link href="/projects">Projects</Link>
          <Link href="/talks">Talks</Link>
          {[PROFILES.github, PROFILES.linkedin, PROFILES.youtube, PROFILES.telegram].map(({ title, url }) => (
            <a key={title} href={url} target="_blank" rel="noopener noreferrer">
              {title}
            </a>
          ))}
        </nav>
      </footer>
    </DiffStage>
  )
}
