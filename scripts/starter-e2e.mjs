#!/usr/bin/env node
// The starter template (or another template under templates/, or a project
// ejected from one) and the packages it is built on, end to end on workerd:
// builds @backgold/content, @backgold/astro and @backgold/template-kit, packs
// them (the kit for a template on it, and @backgold/cli for a template that
// names it), installs them with npm into a copy of the template
// outside the repository (its package.json pointed at the tarballs, so
// nothing resolves through the pnpm workspace or from npm's copies of the
// packages), checks that npm put workerd's binary for this platform there
// (installing once more when it did not), builds it, and runs it on
// `wrangler dev` against a fixture Content API served from
// CONTENT_API_EXAMPLES in the vendored contract (vendor/backgold-contract):
// first an organization that kept the legacy blog address (`/blog`), then one
// at `/news` with a page there, the news list's intro. Exits non-zero at the
// first failed check.
//
//   node scripts/starter-e2e.mjs          run, then delete the temp copy
//   node scripts/starter-e2e.mjs --template party
//                                         the same checks on templates/party
//                                         (default: templates/astro-starter);
//                                         combines with every flag below
//   node scripts/starter-e2e.mjs --template ../party-site
//                                         a path (one with a /): the same
//                                         checks on that directory, a project
//                                         `backgold eject` made, as the
//                                         template its template.json names
//                                         (its key)
//   node scripts/starter-e2e.mjs --keep   leave it (and print where it is)
//   node scripts/starter-e2e.mjs --serve  skip the checks: keep the fixture api
//                                         and the configured site running until
//                                         Ctrl-C, to look at it in a browser
//   node scripts/starter-e2e.mjs --serve --news
//                                         the same, the organization at /news
//                                         with its list's intro (newsBaseData);
//                                         --template candidate serves at /news
//                                         without it
//   node scripts/starter-e2e.mjs --serve --live live
//                                         the same, with the fixture's YouTube
//                                         stream (GET /live) live (or
//                                         `upcoming`; `off`, the default);
//                                         change it while serving with
//                                         POST <fixture>/__live?state=<state>,
//                                         then the Worker's revalidate
//   node scripts/starter-e2e.mjs --serve --template party
//                                         /events/candidate-forum is a
//                                         convention (the fixture answers
//                                         its convention read); change its
//                                         phase while serving with
//                                         POST <fixture>/__convention?phase=<phase>
//                                         (or ?shape=thin|full); with
//                                         CONVENTION_JSON=<file>, it answers
//                                         that saved convention read, and
//                                         with CONVENTION_EVENT_JSON=<file>,
//                                         the event's own read takes that
//                                         file's fields (title, starts_at,
//                                         venue, image_url, ...), and with
//                                         CONVENTION_PAGES_JSON=<file> (an
//                                         array of { slug, title,
//                                         description }), the organization
//                                         has those pages, each linked at the
//                                         end of the header menu, and with
//                                         CONVENTION_ORG_URL=<url>, GET /site
//                                         answers that `org_url`. Make
//                                         the site a convention site with
//                                         POST <fixture>/__site-event?slug=candidate-forum
//                                         (?slug= unbinds it), then the
//                                         content version's bump and revalidate;
//                                         while it is bound, publish its
//                                         `/`, `/program` and `/register` as
//                                         pages made of convention sections
//                                         with POST <fixture>/__convention-pages?pages=on
//                                         (`only`: the home with no Faq;
//                                         `off` takes them down), then bump
//                                         and revalidate
//   node scripts/starter-e2e.mjs --serve
//                                         /bills lists the contract's two
//                                         published bills and
//                                         /bills/88-hb-41 and /bills/88-sb-12
//                                         are their pages; take them down
//                                         with POST <fixture>/__bills?published=none
//                                         (`off`: an organization without
//                                         Bills; `all` puts them back;
//                                         `page=1` makes a page of the list
//                                         one bill; `follow=every` lets a
//                                         visitor follow SB 12 too, the bill
//                                         with no module, and `published`
//                                         only the one the contract's example
//                                         does; `check=on` makes a follow ask
//                                         for the bot check, whose stand-in
//                                         page POST <fixture>/__challenge?mode=
//                                         sets to `pass`, `click` or `error`),
//                                         then the content version's bump and
//                                         revalidate
//   node scripts/starter-e2e.mjs --lighthouse
//                                         also score home and an entry page with
//                                         Lighthouse (performance, accessibility,
//                                         SEO >= 95); needs Chrome at $CHROME_BIN
//
// --template party needs Chrome at $CHROME_BIN too: the party template's look
// (the header button's contrast, the accent, the faces, light and dark) is
// read in a headless Chrome, driven over the DevTools protocol. So does
// --template petition-drive: its two starter pages (dark first, the menus, no
// money, light after the switch) are read the same way.
// --template candidate, for its own layouts' look (its block, near the end).
//   node scripts/starter-e2e.mjs --template candidate
//                                         the candidate template's checks, its
//                                         starter pages at /candidate-<slug>
// --template nonprofit serves its starter pages at /nonprofit-<slug> and
// checks its own layouts and its middleware in the HTML (its block, near
// the end); with --serve, at their own addresses.
// --template business does the same at /business-<slug> (its block, after
// the nonprofit's); BUSINESS_BRAND swaps the brand under --serve.
// --template academy also runs the template first-party, as BackGold serves
// it (its block, near the end): the Worker reads the fixture through a
// service binding to a stand-in api Worker, a visitor signs in through the
// portal's return leg, and the classroom, a course, a lesson's player and
// the locked lessons' doors are read signed out and signed in, in Chrome at
// 1440 and 375, light and dark.
// The starter and every template on the kit also run first-party once for
// Follow this bill (checkBillFollow): the card is drawn only where the
// site's own host answers BackGold's follow route. --template party drives
// it in Chrome too, and so does the starter's run when $CHROME_BIN names a
// Chrome (the starter's script runs nowhere else), the bot check against
// the fixture's stand-in for BackGold's check page; with --shots <dir>, the
// bill's page is saved there at 1280 and 375, light and dark.
// Every template on the kit runs first-party once more against an api that
// renders BackGold's modules (checkModulesAndDoors): forms, polls and
// sign-ups in the page itself, the doors in every state (/run, /privacy,
// /sms-terms, a donor's and a volunteer's link), a shift's card, and what is
// stored of them, a new module version included. Everywhere else the fixture
// sends no module, as an api older than them, so each section is its frame.
//   node scripts/starter-e2e.mjs --template academy --shots <dir>
//                                         also writes a full-page PNG of each
//                                         page it reads in Chrome to <dir>
//
// Needs node >= 22.12, pnpm and npm. No dependencies beyond node's own.

import { spawn, spawnSync } from 'node:child_process'
import { createHash, createHmac } from 'node:crypto'
import { accessSync, constants as fsConstants, cpSync, existsSync, mkdirSync, mkdtempSync, openSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { createServer, request as httpRequest } from 'node:http'
import { createRequire } from 'node:module'
import { createServer as createNetServer } from 'node:net'
import { tmpdir } from 'node:os'
import { runInNewContext } from 'node:vm'
import { delimiter, dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const TEMPLATE_FLAG = process.argv.indexOf('--template')
const TEMPLATE_ARG = TEMPLATE_FLAG === -1 ? 'astro-starter' : process.argv[TEMPLATE_FLAG + 1]
// A value with a slash is a directory (an ejected copy of a template); its
// template.json's key picks the template's own checks.
const TEMPLATE_PATH = TEMPLATE_ARG?.includes('/') ? resolve(TEMPLATE_ARG) : null
if (!TEMPLATE_ARG || (!TEMPLATE_PATH && !/^[a-z0-9][a-z0-9-]*$/.test(TEMPLATE_ARG))) {
  process.stderr.write('--template takes the name of a directory under templates/ (--template party) or a path to an ejected copy of one (--template ./party-site)\n')
  process.exit(2)
}
if (TEMPLATE_PATH && !existsSync(join(TEMPLATE_PATH, 'template.json'))) {
  process.stderr.write(`--template ${TEMPLATE_ARG}: ${TEMPLATE_PATH} has no template.json, so it is not a copy of a template\n`)
  process.exit(2)
}
const TEMPLATE = TEMPLATE_PATH ?? join(ROOT, 'templates', TEMPLATE_ARG)
const TEMPLATE_NAME = TEMPLATE_PATH ? JSON.parse(readFileSync(join(TEMPLATE_PATH, 'template.json'), 'utf8')).key : TEMPLATE_ARG
// The party template draws what its boards need from the Content API (live
// counts, event types, news search, seats, the roster's levels); only it is
// checked for those drawings.
const PARTY = TEMPLATE_NAME === 'party'
/** The templates whose fixture has /membership-offers (checkMembershipOffers): the starter's one component, and the kit's three layouts. */
const MEMBERSHIP_PAGE = PARTY || TEMPLATE_NAME === 'astro-starter'
// A template on the kit (@backgold/template-kit: a src/template.ts) draws
// what the kit draws (BackGold's modules framed in the site's look, the light
// and dark switch, the kit's lists, entries and 404) and is checked for it;
// the public starter is not on the kit.
const ON_KIT = existsSync(join(TEMPLATE, 'src/template.ts'))
// A template whose package.json names @backgold/cli (the public starter) gets it
// packed and installed from the tarball like the other @backgold packages.
const NAMES_CLI = Boolean(JSON.parse(readFileSync(join(TEMPLATE, 'package.json'), 'utf8')).devDependencies?.['@backgold/cli'])
// The face a kit template's module frames are asked for: its config's
// `frameFont`, else the kit's Public Sans.
const FRAME_FONT = (ON_KIT && /\bframeFont:\s*'([a-z-]+)'/.exec(readFileSync(join(TEMPLATE, 'src/template.ts'), 'utf8'))?.[1]) || 'public-sans'
// The corners those frames are asked for: its config's `frameRadius`, else the kit's 12.
const FRAME_RADIUS = (ON_KIT && /\bframeRadius:\s*(\d+)/.exec(readFileSync(join(TEMPLATE, 'src/template.ts'), 'utf8'))?.[1]) || '12'
// What a kit template's frame address carries after its layout: the look,
// light and dark, the corners and the face (the skin is asked for only on
// an https site, which the e2e is not).
const FRAME_TAIL = `&amp;look=[0-9a-f.]+&amp;look_dark=[0-9a-f.]+&amp;radius=${FRAME_RADIUS}&amp;font=${FRAME_FONT}`
/**
 * Whether an <iframe> tag's src is this embed address: on the kit, the
 * address with the frame's layout (`layout`, a regex source) and FRAME_TAIL
 * appended (and `extra` after them); off it, the address as sent.
 */
function carriesFrame(tag, iframe, layout, extra = '') {
  const src = iframe.replace(/&/g, '&amp;')
  if (!ON_KIT) return tag.includes(`src="${src}"`)
  return new RegExp(`src="${src.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}\\?layout=${layout}${FRAME_TAIL}${extra}"`).test(tag)
}
// ── petition-drive (begin) ──
const PETITION_DRIVE = TEMPLATE_NAME === 'petition-drive'
// ── petition-drive (end) ──
// ── unlabeled (begin) ──
const UNLABELED = TEMPLATE_NAME === 'unlabeled'
// ── unlabeled (end) ──
// The templates whose Petition (none) draws the petition's text beside the
// sheet when the Content API sends it, and so ask the frame for text=collapsed.
const DRAWS_PETITION_TEXT = TEMPLATE_NAME === 'unlabeled' || TEMPLATE_NAME === 'nonprofit'
const SERVE = process.argv.includes('--serve')
// --serve: the organization at /news (newsBaseData), always on the candidate and business templates.
const SERVE_NEWS = SERVE && (process.argv.includes('--news') || TEMPLATE_NAME === 'candidate' || TEMPLATE_NAME === 'business')
const KEEP = SERVE || process.argv.includes('--keep')
// --serve --live <state>: the fixture's stream as the run starts (liveStream).
const LIVE_FLAG = process.argv.indexOf('--live')
const LIVE_AT_START = LIVE_FLAG === -1 ? 'off' : process.argv[LIVE_FLAG + 1]
if (!['live', 'upcoming', 'off'].includes(LIVE_AT_START)) {
  process.stderr.write('--live takes live, upcoming or off\n')
  process.exit(2)
}
const LIGHTHOUSE = process.argv.includes('--lighthouse')
const LIGHTHOUSE_VERSION = '13.5.0'
const LIGHTHOUSE_MIN = 95

// Shaped like the keys BackGold mints; they open nothing.
const SITE_KEY = 'bg_site_pk_e2etestpublishable0000'
const SECRET_KEY = 'bg_site_sk_e2etestsecret00000000000'
const WEBHOOK_SECRET = 'whsec_e2etestsigningsecret0000000000'
const PREVIEW_TOKEN = 'tok_e2e_draft'
// A whole-site preview's token (`kind: 'site'`): GET /preview/<it> answers
// the site as it stands, and every read carrying it as X-BackGold-Preview
// answers the fixture's draft shapes (sitePreviewAnswer).
const SITE_PREVIEW_TOKEN = 'tok_e2e_site.0a1b2c'

/** The draft convention a site preview is bound to: not public, so the live site names no event. */
const DRAFT_EVENT = 'draft-convention'
// Appended to PATH for the build; the built Worker must not contain it. Astro
// inlines an environment variable into any server module that reads the
// whole `import.meta.env` and mentions the variable's name (PATH is in
// SETUP_PATH), so a build-time secret could end up in the bundle.
const BUILD_CANARY = `bg-build-env-canary-${process.pid}`
// The example's Top banner item ends on a fixed day; the fixture moves its
// `until` a month past the run so the item is always still current.
const BANNER_UNTIL = new Date(Date.now() + 30 * 86400000).toISOString()

const children = new Set()
const servers = new Set()
let work

function log(message) {
  process.stdout.write(`${message}\n`)
}

class CheckFailed extends Error {}

function check(condition, message) {
  if (!condition) throw new CheckFailed(message)
  log(`  ok  ${message}`)
}

function run(command, args, cwd, extraEnv = {}) {
  log(`$ ${command} ${args.join(' ')}   (in ${cwd})`)
  const result = spawnSync(command, args, { cwd, stdio: 'inherit', env: { ...process.env, ...extraEnv } })
  if (result.status !== 0) throw new Error(`${command} ${args.join(' ')} exited with ${result.status}`)
}

/**
 * A child run while this process must keep answering: the fixture Content API
 * is an http server in this same process, so a synchronous spawn would stop it
 * from answering the Worker until the child exits. Output is collected and
 * printed whole when the child fails.
 */
function runAsync(command, args, cwd, extraEnv = {}) {
  log(`$ ${command} ${args.join(' ')}   (in ${cwd})`)
  return new Promise((resolveRun, reject) => {
    const child = spawn(command, args, { cwd, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, ...extraEnv }, detached: true })
    children.add(child)
    let output = ''
    child.stdout.on('data', (chunk) => (output += chunk))
    child.stderr.on('data', (chunk) => (output += chunk))
    child.on('error', (error) => {
      children.delete(child)
      reject(error)
    })
    child.on('close', (code) => {
      children.delete(child)
      if (code === 0) resolveRun(output)
      else reject(new Error(`${command} ${args.join(' ')} exited with ${code}\n${output.trimEnd()}`))
    })
  })
}

function freePort() {
  return new Promise((resolvePort, reject) => {
    const server = createNetServer()
    server.unref()
    server.on('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address()
      server.close(() => resolvePort(port))
    })
  })
}

// ── 1. Build and pack ────────────────────────────────────────────────────────

function buildAndPack(packDir) {
  run('pnpm', ['--filter', '@backgold/content', 'build'], ROOT)
  run('pnpm', ['--filter', '@backgold/astro', 'build'], ROOT)
  run('pnpm', ['pack', '--pack-destination', packDir], join(ROOT, 'packages/content-client'))
  run('pnpm', ['pack', '--pack-destination', packDir], join(ROOT, 'packages/astro-backgold'))
  if (ON_KIT) {
    run('pnpm', ['--filter', '@backgold/template-kit', 'build'], ROOT)
    run('pnpm', ['pack', '--pack-destination', packDir], join(ROOT, 'packages/template-kit'))
  }
  // The public starter names @backgold/cli as a devDependency; a template that
  // does not is never made to build it.
  if (NAMES_CLI) {
    run('pnpm', ['--filter', '@backgold/cli', 'build'], ROOT)
    run('pnpm', ['pack', '--pack-destination', packDir], join(ROOT, 'packages/cli'))
  }
  const files = readdirSync(packDir)
  const tarball = (pattern) => {
    const file = files.find((f) => pattern.test(f))
    if (!file) throw new Error(`pnpm pack wrote ${files.join(', ')}`)
    return join(packDir, file)
  }
  return {
    content: tarball(/^backgold-content-.*\.tgz$/),
    astro: tarball(/^backgold-astro-.*\.tgz$/),
    kit: ON_KIT ? tarball(/^backgold-template-kit-.*\.tgz$/) : null,
    cli: NAMES_CLI ? tarball(/^backgold-cli-.*\.tgz$/) : null,
  }
}

// ── 2. The template, installed from the tarballs ─────────────────────────────

function installTemplate(siteDir, tarballs) {
  cpSync(TEMPLATE, siteDir, {
    recursive: true,
    filter: (src) => !/[\\/](node_modules|dist|\.astro|\.wrangler)([\\/]|$)/.test(src) && !/[\\/]\.dev\.vars$/.test(src),
  })
  const pkgPath = join(siteDir, 'package.json')
  const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'))
  const content = `file:${tarballs.content}`
  const astro = `file:${tarballs.astro}`
  pkg.dependencies['@backgold/content'] = content
  pkg.dependencies['@backgold/astro'] = astro
  // A template on the kit names it (and parses its template.json with the
  // kit's bundled copy of the manifest schema).
  if (tarballs.kit) pkg.dependencies['@backgold/template-kit'] = `file:${tarballs.kit}`
  if (tarballs.cli) pkg.devDependencies['@backgold/cli'] = `file:${tarballs.cli}`
  // @backgold/astro depends on @backgold/content, and the kit names both as
  // peers; the overrides make every one of them the tarball, never the copy
  // on npm.
  pkg.overrides = { '@backgold/content': content, '@backgold/astro': astro }
  writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`)
  const install = ['install', '--no-audit', '--no-fund', '--loglevel=error']
  run('npm', install, siteDir)
  let missing = missingWorkerdBinaries(siteDir)
  if (missing.length) {
    log(`npm install left out ${missing.join(', ')} (workerd's binary for ${process.platform} ${process.arch}, an optional dependency npm skips when its download fails); installing again`)
    run('npm', install, siteDir)
    missing = missingWorkerdBinaries(siteDir)
    if (missing.length) {
      throw new Error(`npm install did not install ${missing.join(', ')}, workerd's binary for ${process.platform} ${process.arch}, in two tries; the template cannot build or run without it.`)
    }
  }
  run('npm', ['run', 'build'], siteDir, { PATH: `${process.env.PATH}${delimiter}/${BUILD_CANARY}` })
  run('npm', ['run', 'check'], siteDir)
  // The packed CLI runs from the install, outside the workspace.
  if (tarballs.cli) run('npx', ['--no-install', 'backgold', '--help'], siteDir)
}

/**
 * workerd's binary is a per-platform package (`@cloudflare/workerd-linux-64`,
 * `@cloudflare/workerd-linux-arm64`, ...) that npm installs as an optional
 * dependency of `workerd`. npm skips an optional dependency whose download
 * fails and still exits 0; the build then stops with workerd's own "could not
 * be found". Returns the platform package each copy of workerd under
 * `siteDir/node_modules` names in its optionalDependencies for this platform
 * and cannot resolve, once per name.
 */
function missingWorkerdBinaries(siteDir) {
  const workerdDirs = packageDirs(join(siteDir, 'node_modules'), 'workerd')
  if (!workerdDirs.length) throw new Error(`npm install put no workerd under ${join(siteDir, 'node_modules')}; wrangler and the Cloudflare adapter need it.`)
  const wanted = `@cloudflare/workerd-${process.platform}-${process.arch === 'x64' ? '64' : process.arch}`
  const missing = new Set()
  for (const dir of workerdDirs) {
    const optional = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')).optionalDependencies ?? {}
    if (!(wanted in optional)) throw new Error(`workerd at ${dir} has no binary package for ${process.platform} ${process.arch} (its optionalDependencies name ${Object.keys(optional).join(', ')}).`)
    try {
      createRequire(join(dir, 'package.json')).resolve(`${wanted}/package.json`)
    } catch {
      missing.add(wanted)
    }
  }
  return [...missing]
}

/** Every unscoped package directory named `name` under `nodeModules`, nested node_modules included. */
function packageDirs(nodeModules, name) {
  let entries
  try {
    entries = readdirSync(nodeModules, { withFileTypes: true })
  } catch {
    return []
  }
  return entries.flatMap((d) => {
    if (!d.isDirectory() || d.name.startsWith('.')) return []
    const dirs = d.name.startsWith('@')
      ? readdirSync(join(nodeModules, d.name), { withFileTypes: true })
          .filter((e) => e.isDirectory())
          .map((e) => join(nodeModules, d.name, e.name))
      : [join(nodeModules, d.name)]
    const own = d.name === name && existsSync(join(nodeModules, d.name, 'package.json')) ? [join(nodeModules, d.name)] : []
    return [...own, ...dirs.flatMap((dir) => packageDirs(join(dir, 'node_modules'), name))]
  })
}

/** Every file under `dir`, recursively. */
function filesUnder(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? filesUnder(join(dir, d.name)) : [join(dir, d.name)]))
}

// ── 3. The fixture Content API ───────────────────────────────────────────────

// ── The kitchen sink: one block of every type, through the api's own projection ──

/** The kitchen sink's membership program's benefits, on every one of its rows. */
/**
 * The fixture's one course as GET /courses/:slug answers a reader with no
 * visitor: its first lesson free, the second for anyone signed in, the third
 * for members. The kitchen sink's Course and Lesson sections pin it.
 */
const ACADEMY_ORG = 'Pine Valley for Liberty'
const ACADEMY_COURSE = (() => {
  const lesson = (position, slug, title, duration_seconds, access, lock) => ({
    id: `les_${slug}`, slug, title, summary: null, url: `/courses/reading-the-budget/${slug}`, hero: null, duration_seconds, position,
    access, locked: lock !== null, lock, completed: false, position_seconds: null,
  })
  const org_name = ACADEMY_ORG
  return {
    id: 'crs_budget', slug: 'reading-the-budget', title: 'Reading the Budget', summary: 'Three short lessons on the county budget, line by line.',
    url: '/courses/reading-the-budget', hero: null, publish_at: '2026-09-01T12:00:00.000Z', updated_at: '2026-09-02T12:00:00.000Z',
    access: 'signed_in', locked: true, lock: { reason: 'signed_in', tag_label: null, org_name }, lesson_count: 3, total_seconds: 1140, progress: null,
    body: { markdown: '' },
    lessons: [
      lesson(1, 'where-the-money-goes', 'Where the money goes', 300, 'public', null),
      lesson(2, 'the-levy-line', 'The levy line', 420, 'signed_in', { reason: 'signed_in', tag_label: null, org_name }),
      lesson(3, 'asking-at-the-hearing', 'Asking at the hearing', 420, 'members', { reason: 'members', tag_label: null, org_name }),
    ],
  }
})()

/** The fixture's second course, every lesson for members: the Classroom's members card and a course no visitor here can open. */
const ACADEMY_MEMBERS_COURSE = (() => {
  const lock = { reason: 'members', tag_label: null, org_name: ACADEMY_ORG }
  const lesson = (position, slug, title, duration_seconds) => ({
    id: `les_${slug}`, slug, title, summary: null, url: `/courses/chapter-officers/${slug}`, hero: null, duration_seconds, position,
    access: 'members', locked: true, lock, completed: false, position_seconds: null,
  })
  return {
    id: 'crs_officers', slug: 'chapter-officers', title: 'Chapter Officers', summary: 'How a chapter elects officers and plans its year.',
    url: '/courses/chapter-officers', hero: null, publish_at: '2026-09-03T12:00:00.000Z', updated_at: '2026-09-04T12:00:00.000Z',
    access: 'members', locked: true, lock, lesson_count: 2, total_seconds: 780, progress: null,
    body: { markdown: '' },
    lessons: [lesson(1, 'the-officers', 'The officers', 360), lesson(2, 'a-budget-for-the-year', 'A budget for the year', 420)],
  }
})()

const ACADEMY_COURSES = [ACADEMY_COURSE, ACADEMY_MEMBERS_COURSE]

/** The visitor the fixture's portal hands back (`ACADEMY_CODE`), and their token: signed in with their email, not a member. */
const ACADEMY_CODE = 'e2e-handoff-code'
const ACADEMY_TOKEN = 'visitor:e2e-visitor-token'
const ACADEMY_VISITOR = { first_name: 'Robin', email: 'robin@example.org', member: false }
/** When the visitor finished the budget course's first lesson: three days before the run, a weekday the course head names. */
const ACADEMY_FINISHED_AT = new Date(Date.now() - 3 * 86400000).toISOString()
/** A post kept for people signed in (0547): the teaser without the visitor's token, the body with it. */
const GATED_SLUG = 'members-briefing'
const GATED_BODY = 'The briefing for people who signed in: where the levy money lands, line by line.'
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

/** A playable lesson's file: an upload the fixture serves a stand-in for. */
const lessonMedia = (slug) => `https://api.backgold.com/api/media-files/med_${slug}.mp4`
/** Its 720p and 1080p copies, the same address with `?size=`. */
const lessonRenditions = (slug) => ({ '720': `${lessonMedia(slug)}?size=720`, '1080': `${lessonMedia(slug)}?size=1080` })

/**
 * A course as the api answers it to `visitor` (null: the public reader).
 * Signed in, the visitor opens every public and signed-in lesson, has
 * finished the budget course's first lesson (and any lesson the fixture was
 * told of since, `done`), and stops at the members lessons; their place is
 * the course's `progress`.
 */
function courseFor(course, visitor, done = new Set()) {
  const open = (l) => l.access === 'public' || (visitor !== null && l.access === 'signed_in')
  const lessons = course.lessons.map((l) => {
    const completed = visitor !== null && open(l) && (l.slug === 'where-the-money-goes' || done.has(`${course.slug}/${l.slug}`))
    return {
      ...l,
      locked: !open(l),
      lock: open(l) ? null : l.lock,
      completed,
      completed_at: completed ? ACADEMY_FINISHED_AT : null,
      position_seconds: visitor !== null && l.slug === 'the-levy-line' && !completed ? 72 : null,
    }
  })
  const courseOpen = course.access === 'public' || (visitor !== null && course.access === 'signed_in')
  if (!visitor) return { ...course, lessons }
  const openable = lessons.filter((l) => !l.locked)
  const left = openable.filter((l) => !l.completed)
  return {
    ...course,
    locked: !courseOpen,
    lock: courseOpen ? null : course.lock,
    lessons,
    progress: {
      completed: lessons.filter((l) => l.completed).length,
      total: lessons.length,
      openable: openable.length,
      seconds_left: left.length ? left.reduce((sum, l) => sum + (l.duration_seconds ?? 0), 0) : null,
      next_lesson_slug: left[0]?.slug ?? null,
    },
  }
}

/** A course's row in GET /courses: the course without its body and lessons. */
function courseSummary(course) {
  const { body, lessons, ...summary } = course
  return summary
}

/** The fixture's courses as a Classroom section's baked rows carry them (public, no progress). */
const classroomRows = () =>
  ACADEMY_COURSES.map((c) => ({ slug: c.slug, title: c.title, summary: c.summary, url: c.url, hero_url: null, lesson_count: c.lesson_count, total_seconds: c.total_seconds, access: c.access, locked: c.locked }))

/** /membership-offers' benefits: its first tier includes the first, its second two, its third all three. */
const OWN_BENEFITS = ['The members’ letter each month', 'A vote at the county convention', 'Dinner with the county committee']
const MEMBER_BENEFITS = ['A vote at the county convention', 'The members’ letter each month', 'First pick of volunteer shifts']

/**
 * A Puck document with one block of every non-chrome type in
 * CONTENT_API_BLOCKS, its props as the hosted builder writes them
 * (packages/site/src/puck.config.tsx defaults and fields) and, for data
 * blocks, as the api's bake fills them (packages/api/src/routes/landing-pages-ssr.ts).
 */
function kitchenSinkDocument() {
  const asset = (name) => `/api/lp-assets/ks/${name}`
  const block = (type, props) => ({ type, props: { id: `${type}-ks`, ...props } })
  return {
    content: [
      block('Hero', {
        headline: 'Every block on one page',
        subheadline: 'A test page that carries one section of each kind.',
        layout: 'split',
        imageUrl: asset('hero.webp'),
        ctaText: 'Chip in',
        donateHref: '/donate',
        // The capture on: the bake gives the hero the served page's id, and
        // the projection frames its form as the section's embed.
        showSignup: true,
        signupButtonText: 'Count me in',
        pageId: 'lp_ks',
        // The rotating layout's words (sections batch 3); split draws none.
        words: [{ title: 'Fewer excuses.' }, { title: 'Lower taxes.' }, { title: 'Open books.' }],
      }),
      block('About', {
        heading: 'About the committee',
        body: 'Neighbors who read the budget line by line.\n\nWe meet on the first Tuesday of each month.',
        photoUrl: asset('about.webp'),
        photoSide: 'left',
        // The portrait and books layouts' (the services sections): a pull
        // quote, the one button, and credentials, books and milestones.
        quote: 'Read the budget before you vote on it. Every line.',
        quoteSource: 'The committee’s first rule',
        buttonLabel: 'Meet the committee',
        buttonHref: '/about',
        items: [
          { kind: 'credential', label: 'Certified public accountant', detail: 'Three of our five members', year: '' },
          { kind: 'book', label: 'Reading a County Budget', detail: 'Pine Valley Press', year: '2025', href: 'https://example.org/books/county-budget', imageUrl: asset('budget-cover.webp') },
          { kind: 'milestone', label: 'First line-by-line audit published', detail: 'Pine County', year: '2022' },
          { kind: 'milestone', label: 'Levy freeze on the ballot', detail: 'Proposition A', year: '2026' },
        ],
      }),
      block('Issues', {
        kicker: 'Platform',
        heading: 'What we will do',
        lead: 'Three promises with numbers attached.',
        style: 'cards',
        columns: '3',
        items: [
          // A picture, a chip and what each step includes: the rows and checklist layouts' (the services sections).
          { title: 'Freeze the levy', body: 'No increase for four years.', icon: 'shield', imageUrl: asset('levy.webp'), note: 'Year one', includes: ['A ballot measure', 'A four-year cap'] },
          { title: 'Open the books', body: 'Every check online within a week.', icon: 'book', note: 'Year one', includes: ['A searchable ledger', 'Weekly updates'] },
          { title: 'Classrooms first', body: 'Administration grows no faster than enrollment.', icon: 'school', note: 'Year two', includes: [] },
        ],
        ctas: [
          { label: 'Read the plan', href: '/plan', style: 'primary' },
          { label: 'Ask a question', href: 'https://example.org/ask', style: 'outline' },
        ],
      }),
      block('StatCards', {
        heading: 'By the numbers',
        tiles: [
          { label: 'Doors knocked', value: '4,210', note: 'Since June', accent: true },
          { label: 'Volunteers', value: '312', note: '', accent: false },
          { label: 'Precincts covered', value: '58', note: 'Of 64', accent: false },
        ],
      }),
      block('Cta', {
        eyebrow: 'Join in',
        heading: 'Knock doors this Saturday',
        body: 'We meet at nine and finish by noon.',
        donateButtonText: 'Donate',
        donateHref: '/donate',
        volunteerButtonText: 'Volunteer',
        volunteerUrl: '/volunteer',
        layout: 'card',
      }),
      block('QuoteStrip', {
        heading: 'What neighbors say',
        // Each quote's role line and logo: the logos, carousel and wall layouts' (the services sections).
        items: [
          { quote: 'I finally know where the money goes.', attribution: 'A parent in Ward 3', role: 'Pine Valley PTA', logoUrl: asset('pta-logo.svg') },
          { quote: 'The meetings are short and useful.', attribution: 'A retired teacher', role: '', logoUrl: '' },
          { quote: 'They posted the checks before anyone asked.', attribution: 'The Pine Valley Ledger', role: 'Editorial board', logoUrl: asset('ledger-logo.svg') },
          { quote: 'Our shop pays less to renew than it did in 2019.', attribution: 'A bakery owner', role: 'Main Street Merchants', logoUrl: asset('merchants-logo.svg') },
        ],
      }),
      block('Map', {
        geoId: 'tx-counties',
        heading: 'Where we are organized',
        litLabel: 'Organized',
        darkLabel: 'Help us start',
        rows: 'Alder County, lit\nBirch County, lit, https://example.org/birch\n# a comment line\nCedar County, dark',
        charterCtaText: 'Start a chapter',
        charterCtaHref: '/charter',
        organizerText: 'Talk to an organizer',
        organizerHref: 'mailto:organize@example.org',
      }),
      block('MovementMap', {
        kicker: 'Mapped',
        heading: 'Cameras on our streets',
        badgeNoun: 'cameras',
        datasetPreset: 'alpr',
        categoryProperty: 'category',
        uncategorizedLabel: 'Unattributed',
        sourceLabel: 'OpenStreetMap',
        sourceHref: 'https://www.openstreetmap.org',
        statTiles: [
          { label: 'Cameras mapped', value: 'auto:total', note: '' },
          { label: 'Counties with cameras', value: '17', note: 'From public records' },
        ],
      }),
      block('VideoEmbed', {
        url: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
        caption: 'The levy in two minutes',
        orientation: 'landscape',
      }),
      block('PdfEmbed', { pdfUrl: asset('budget.pdf'), title: 'The budget we propose', caption: 'Twelve pages, every line explained.', height: 'medium' }),
      // The political sections (CONTRACT §2, added 2026-10-13), each on its default layout.
      block('QuickDonate', {
        kicker: 'Chip in',
        heading: 'Keep the levy frozen',
        body: 'Every dollar goes to mail, yard signs and the fall canvass.',
        amounts: '10,25,50,100,250',
        defaultAmount: 25,
        monthly: true,
        monthlyLabel: 'Make it monthly',
        buttonLabel: 'Donate',
        donateHref: '/donate',
        note: 'Contributions are not tax deductible.',
        imageUrl: asset('canvass.webp'),
        layout: 'grid',
        // The ladder layout's rungs (sections batch 3); grid draws the amounts.
        ladder: [
          { amount: 25, impact: '50 doors knocked' },
          { amount: 100, impact: 'A precinct’s mail' },
          { amount: 250, impact: 'A canvass Saturday' },
        ],
      }),
      block('VoterTools', {
        kicker: 'November 3',
        heading: 'Make your vote count',
        body: 'Three things to check before election day.',
        registerLabel: 'Check your registration',
        registerHref: 'https://vote.example.gov/registration',
        pollingLabel: 'Find your polling place',
        pollingHref: 'https://vote.example.gov/polling-places',
        idNote: 'Bring a photo ID',
        earlyVoting: 'Early voting runs October 19 to October 30 at the county annex.',
        electionDay: 'Polls are open 7 a.m. to 7 p.m. on November 3.',
        datesHeading: 'Key dates',
        dates: [
          { label: 'Last day to register', date: '2026-10-05', note: 'Postmarked by this day' },
          { label: 'Early voting begins', date: '2026-10-19', note: '' },
          { label: 'Mail ballot request deadline', date: '2026-10-23', note: 'Received, not postmarked' },
          { label: 'Election day', date: '2026-11-03', note: 'Polls 7 a.m. to 7 p.m.' },
        ],
      }),
      block('SampleBallot', {
        kicker: 'Take it to the polls',
        heading: 'Our slate for November',
        body: 'Every race on the Pine County ballot where we endorse, and where we stand on the measures.',
        printLabel: 'Print this slate',
        endorsedLabel: 'Endorsed',
        measuresHeading: 'Ballot measures',
        note: 'There is no straight-ticket box: vote each race.',
        rows: [
          { kind: 'race', office: 'County Judge', name: 'Dana Whitfield', party: 'Liberty', region: 'Pine County', summary: 'Twelve years on the appraisal board.', href: '/candidates/dana-whitfield', imageUrl: asset('whitfield.webp'), endorsed: true },
          { kind: 'race', office: 'School Board, Place 3', name: 'Marcus Okafor', party: 'Nonpartisan', region: 'Pine Valley ISD', summary: 'Parent of three; wants the budget online.', endorsed: true },
          { kind: 'race', office: 'Justice of the Peace, Precinct 2', name: 'Elena Brandt', party: 'Liberty', region: 'Precinct 2', endorsed: true },
          { kind: 'measure', office: 'Proposition A: Library bonds', position: 'no', summary: 'A forty-year bond for one building.', region: 'Pine County' },
          { kind: 'measure', office: 'Proposition B: Open checkbook', position: 'yes', summary: 'Every county payment posted within a week.', href: '/issues', region: 'Pine County' },
          { kind: 'measure', office: 'Proposition C: Fire district merger', position: 'neutral', summary: 'Our members are split, so we take no position.', region: 'Pine County' },
        ],
      }),
      block('Scorecard', {
        kicker: 'The record',
        heading: 'How the commission voted',
        body: 'Five votes that decided what you pay.',
        sourceNote: 'Sources link to the official roll-call votes.',
        promiseLabel: 'What they promised',
        promise: 'No new taxes without a vote of the people.',
        promiseSource: 'Commissioner Hale, campaign forum, 2024',
        didLabel: 'What they did',
        did: 'Voted for the levy increase',
        didDetail: 'Order 24-117 raised the levy without a ballot measure.',
        rows: [
          { bill: 'Order 24-117', issue: 'Property tax', vote: 'yea', position: 'disagrees', date: '2024-09-10', href: 'https://records.example.gov/orders/24-117' },
          { bill: 'Order 25-031', issue: 'Open records', vote: 'nay', position: 'disagrees', date: '2025-02-18', href: 'https://records.example.gov/orders/25-031' },
          { bill: 'Order 25-088', issue: 'Spending cap', vote: 'yea', position: 'agrees', date: '2025-06-03', href: 'https://records.example.gov/orders/25-088' },
          { bill: 'Order 26-012', issue: 'Road bonds', vote: 'absent', date: '2026-01-21', href: 'https://records.example.gov/orders/26-012' },
        ],
      }),
      block('Faq', {
        kicker: 'Questions',
        heading: 'What people ask us',
        body: 'Short answers to the questions we hear at the door.',
        firstOpen: true,
        contactHeading: 'Still have a question?',
        contactLabel: 'Ask our team',
        contactHref: '/contact',
        items: [
          { question: 'Who can join?', answer: 'Anyone who lives in Pine County and agrees with the platform.', topic: 'Joining' },
          { question: 'Do I have to pay dues?', answer: 'No. Members who give help pay for mail and signs, but a vote at the convention is free.', topic: 'Joining' },
          { question: 'Where does the money go?', answer: 'Printing, postage and the fall canvass. We post every expense each quarter.', topic: 'Money' },
          { question: 'Can I volunteer one Saturday?', answer: 'Yes. Most volunteers knock doors one morning a month.', topic: 'Volunteering' },
        ],
      }),
      block('Comparison', {
        kicker: 'The choice',
        heading: 'Where we stand',
        body: 'Three issues on this year’s ballot, side by side.',
        usLabel: 'Pine Valley for Liberty',
        themLabel: 'The incumbents',
        them2Label: 'The challengers',
        leftLabel: 'More freedom',
        rightLabel: 'More government',
        rows: [
          { issue: 'Property tax', us: 'Freeze the levy for four years', them: 'Raise it with appraisals', them2: 'Cap increases at 5%', usAt: 15, themAt: 75, them2At: 55 },
          { issue: 'County spending', us: 'Post every check online', them: 'Annual summary only', them2: 'Quarterly reports', usAt: 20, themAt: 65, them2At: 60 },
          { issue: 'Schools', us: 'Classrooms before administration', them: 'A new central office', them2: 'Study it first', usAt: 30, themAt: 70, them2At: 35 },
        ],
      }),
      block('Stories', {
        kicker: 'Stories',
        heading: 'Neighbors we have stood with',
        body: 'What changed when people showed up.',
        label: 'Featured story',
        title: 'The bakery that stayed open',
        summary: 'A permit fee would have closed Rosa Delgado’s bakery. Forty neighbors came to the hearing.',
        status: 'Fee repealed',
        outcome: 'Two hundred shops pay nothing to renew',
        imageUrl: asset('bakery.webp'),
        readLabel: 'Read the full story',
        readHref: '/stories/bakery',
        watchLabel: 'Watch the story',
        watchHref: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
        items: [
          { label: '2024', title: 'Permit fee repealed', body: 'Forty neighbors at the hearing; the fee is gone.', status: 'Won', tone: 'won', href: '/stories/bakery' },
          { label: '2025', title: 'Open checkbook', body: 'The county now posts payments, a month late.', status: 'In progress', tone: 'progress' },
          { label: '2026', title: 'Library bond', body: 'On the ballot as Proposition A.', status: 'On the ballot', tone: 'none' },
        ],
      }),
      // Sections batch 3 (CONTRACT §2, added 2026-10-14), each on its default layout.
      block('ShareKit', {
        kicker: 'Spread the word',
        heading: 'Share the levy facts',
        body: 'Copy a post, or share it from your phone. Every post links to the plan.',
        copyLabel: 'Copy',
        shareLabel: 'Share',
        layout: 'cards',
        items: [
          { network: 'X', text: 'The Pine Valley levy went up three years running. Freeze it: pinevalleyliberty.org/levy', href: 'https://x.com/intent/post?text=Freeze%20the%20Pine%20Valley%20levy&url=https%3A%2F%2Fpinevalleyliberty.org%2Flevy', imageUrl: asset('share-x.webp') },
          { network: 'Facebook', text: 'Our county posts its checks a month late. We want them online within a week. Read the plan and pass it on.', href: 'https://www.facebook.com/sharer/sharer.php?u=https%3A%2F%2Fpinevalleyliberty.org%2Fplan', imageUrl: asset('share-facebook.webp') },
          { network: 'Text a friend', text: 'Coming to budget night Thursday? Main Street Library, 6 p.m. Bring a neighbor.', href: 'https://pinevalleyliberty.org/events', imageUrl: '' },
        ],
      }),
      block('Financials', {
        kicker: 'Open books',
        heading: 'Where the money went',
        body: 'Every dollar we raised last year, as our annual report states it.',
        year: '2025',
        sourceNote: 'From our 2025 annual report',
        reportLabel: 'Read the full report',
        reportHref: asset('annual-report.pdf'),
        layout: 'bars',
        rows: [
          { category: 'Candidates and field', share: 62, amount: '$412,000', note: 'Doors, mail and filing fees' },
          { category: 'Mail and digital', share: 21, amount: '$139,000', note: '' },
          { category: 'Staff', share: 11, amount: '$73,000', note: '' },
          { category: 'Overhead', share: 6, amount: '$40,000', note: '' },
        ],
      }),
      // The services sections (CONTRACT §2, added 2026-10-14), each on its
      // default layout, in the voice of a consulting firm, a training program
      // and a show.
      block('Services', {
        kicker: 'Ridgeline Strategies',
        heading: 'What we do for campaigns',
        body: 'Three ways to work with us, priced the way we bill them.',
        featuredLabel: 'Where most campaigns start',
        startingLabel: 'Starting at',
        note: 'Every engagement starts with a free thirty-minute call.',
        layout: 'packages',
        items: [
          { name: 'District audit', summary: 'We read your district before you spend a dollar in it.', price: '$2,500', term: 'One time, two weeks', includes: ['Voter file review', 'Turnout model', 'A written plan'], href: '/contact', buttonLabel: 'Book the audit', featured: false, icon: 'scale' },
          { name: 'Full campaign', summary: 'Strategy, mail and digital from filing day to election night.', price: '$4,500/mo', term: '3-month minimum', includes: ['Voter file review', 'Turnout model', 'A written plan', 'Mail program', 'Weekly call'], href: '/contact', buttonLabel: 'Talk to us', featured: true, icon: 'briefcase' },
          { name: 'Digital only', summary: 'Ads that find your voters, reported every week.', price: '15% of spend', term: 'Month to month', includes: ['Ad buys', 'Weekly report'], href: '/contact', buttonLabel: 'Talk to us', featured: false, icon: 'globe' },
        ],
      }),
      block('CaseStudies', {
        kicker: 'Results',
        heading: 'Races we helped win',
        body: 'The challenge, what we did, and what came of it.',
        readLabel: 'Read the case study',
        readHref: '/work',
        beforeLabel: 'Before',
        afterLabel: 'After',
        note: 'Results shown are the clients’ own figures.',
        imageUrl: asset('open-seat.webp'),
        layout: 'featured',
        items: [
          { title: 'An open seat, won by 900 votes', tag: 'State House · 2024', challenge: 'A first-time candidate nobody had heard of.', approach: 'Doors in the eleven precincts that decide the district, and mail that followed the doors.', result: 'Won the seat by 900 votes.', metric: '$412k', metricLabel: 'raised', metric2: '38,000', metric2Label: 'doors knocked', metric3: '61%', metric3Label: 'name recognition in October', before: '$38k', after: '$412k', href: '/work/open-seat', imageUrl: asset('open-seat.webp') },
          { title: 'A levy defeated', tag: 'Ballot measure · 2025', challenge: 'A well-funded yes campaign.', approach: 'One message, three mailers, two hundred volunteers.', result: 'Proposition A failed by eight points.', metric: '8 pts', metricLabel: 'margin', before: 'Down 12 in June', after: 'Won by 8 in November', href: '/work/levy' },
          { title: 'A county party rebuilt', tag: 'Party building · 2023', challenge: 'Four precinct chairs in a county of sixty precincts.', approach: 'A chair recruitment drive and monthly trainings.', result: 'Forty-one precincts with a chair.', metric: '41', metricLabel: 'precinct chairs', before: '4 chairs', after: '41 chairs' },
        ],
      }),
      block('Resources', {
        kicker: 'Liberty Leadership Lab',
        heading: 'Free guides for first-time candidates',
        body: 'Download what you need. A few ask for your email first.',
        openLabel: 'Free',
        gatedLabel: 'Email to unlock',
        buttonLabel: 'Get the playbook',
        buttonHref: '/playbook',
        layout: 'library',
        items: [
          { title: 'The first-run playbook', kind: 'Guide', detail: 'PDF · 18 pp', summary: 'Filing deadlines and fees\nYour first budget\nYour first hundred volunteers', href: '/playbook', imageUrl: asset('playbook.webp'), gated: true },
          { title: 'Walk list template', kind: 'Template', detail: 'Spreadsheet', summary: 'A sheet to plan a Saturday of doors.', href: asset('walk-list.xlsx'), gated: false },
          { title: 'Filing day checklist', kind: 'Checklist', detail: 'PDF · 2 pp', summary: 'Everything to bring to the clerk.', href: asset('filing-checklist.pdf'), gated: false },
          { title: 'Your first fundraising call', kind: 'Video', detail: '12 min', summary: 'A real call, start to finish.', href: '/videos/first-call', gated: true },
        ],
      }),
      block('Pathways', {
        kicker: 'Liberty Leadership Lab',
        heading: 'Which path fits you?',
        body: 'Pick the one that sounds like your week, and start with its first program.',
        programsLabel: 'See programs',
        quizHeading: 'Find your pathway',
        resultLabel: 'Your recommended pathway',
        startLabel: 'Start this pathway',
        layout: 'doors',
        items: [
          { title: 'Candidate', summary: 'You are exploring a run, have declared, or are already on the ballot.', outcome: 'Leave with: a message, a plan and the habits to reach election day', icon: 'ballot', href: '/paths/candidate', programs: ['Deciding to run · 45 min', 'Filing and fees · 30 min', 'Candidate Training Day · Full day · Austin'], fits: ['I am thinking about running', 'I want to knock doors as the candidate', 'I need to raise my first dollar'] },
          { title: 'Campaign Staff', summary: 'You run the operation: field, finance, comms.', outcome: 'A field plan and the skills to manage volunteers and money', icon: 'clipboard', href: '/paths/staff', programs: ['Managing volunteers · 45 min', 'Walk lists that work · 30 min'], fits: ['I manage volunteers', 'I want to run a campaign for someone else', 'I keep the calendar'] },
          { title: 'Organizer', summary: 'You move people around a cause or a local fight.', outcome: 'A growth plan that turns attention into commitment', icon: 'megaphone', href: '/paths/organizer', programs: ['From petition to coalition · 40 min', 'One-on-ones · 25 min'], fits: ['I organize people around an issue', 'I want to lead a local coalition', 'I want more people to show up'] },
          { title: 'Civic Leader', summary: 'You serve on a board, a commission or a party body.', outcome: 'Run meetings, hold a position and get decisions made', icon: 'building', href: '/paths/civic', programs: ['Robert’s Rules in an hour · 60 min', 'Reading a budget · 50 min'], fits: ['I sit on a board or commission', 'I want to serve on a board', 'I chair our county party'] },
          { title: 'Career Readiness', summary: 'You want a resume, an interview and a voice that works at work.', outcome: 'A finished resume and a 90-day plan', icon: 'briefcase', href: '/paths/career', programs: ['The one-page resume · 30 min', 'Interview practice · Live · Online'], fits: ['I want a job in politics or policy', 'I want to speak up at work', 'I am looking for my next role'] },
        ],
      }),
      block('Portfolio', {
        kicker: 'Ridgeline Strategies',
        heading: 'Our work',
        body: 'Mail, video and brands for campaigns that won.',
        clientLabel: 'Client',
        layout: 'grid',
        items: [
          { title: 'The open seat mailers', kind: 'Mail', client: 'A State House campaign', year: '2024', summary: 'Five pieces that followed the doors.', role: 'Strategy and design', result: 'Won by 900 votes', imageUrl: asset('mailer.webp'), href: '/work/mailers', images: [asset('mailer-2.webp'), asset('mailer-3.webp')] },
          { title: 'Vote no on A', kind: 'Video', client: 'A ballot committee', year: '2025', summary: 'A thirty-second spot shot in one afternoon.', role: 'Script and edit', result: '1.2 million views', imageUrl: asset('spot.webp'), images: [] },
          { title: 'A county party, rebranded', kind: 'Brand', client: 'A county party', year: '2023', summary: 'A mark, a palette and a yard sign.', role: 'Identity', result: 'Forty-one precinct chairs', imageUrl: asset('brand.webp'), images: [asset('brand-sign.webp')] },
        ],
      }),
      block('MediaKit', {
        kicker: 'Free Market Hour',
        heading: 'Jordan Ellery',
        role: 'Host of Free Market Hour',
        shortBio: 'Jordan hosts Free Market Hour, a weekly show about the economics of everyday life.',
        longBio: 'Jordan hosts Free Market Hour, a weekly show about the economics of everyday life.\n\nBefore the show, Jordan taught economics at a community college for ten years.',
        facts: 'Weekly since 2021 · 240 episodes · Based in Pine Valley',
        talksHeading: 'Signature talks',
        bookLabel: 'Check availability',
        bookHref: '/book',
        contactHeading: 'Media inquiries',
        contactLine: 'press@freemarkethour.example',
        kitLabel: 'Download the press kit',
        kitHref: asset('press-kit.zip'),
        imageUrl: asset('headshot.webp'),
        layout: 'kit',
        items: [
          { title: 'Headshot', kind: 'asset', detail: 'JPG · 2 MB', href: asset('headshot.jpg'), imageUrl: asset('headshot.webp') },
          { title: 'Show logo', kind: 'asset', detail: 'PNG and SVG', href: asset('show-logo.zip') },
          { title: 'Why prices are signals', kind: 'talk', detail: '45 min keynote' },
          { title: 'Pine Valley Business Forum', kind: 'appearance', outlet: 'Pine Valley Chamber', date: '2026-04-12' },
          { title: 'The host who reads the budget', kind: 'mention', outlet: 'The Pine Valley Ledger', date: '2026-03-14', href: 'https://example.org/ledger/ellery' },
        ],
      }),
      // Baked: lastKnownRaisedCents from the campaign, goalCents as authored.
      block('Progress', { campaignId: 'cmp_1', lastKnownRaisedCents: 1840000, goalCents: 5000000 }),
      // Baked from the campaign's election date: zone-less local wall clock.
      block('Countdown', { heading: 'Until election day', source: 'election', deadline: '2026-11-03T20:00' }),
      block('Leaderboard', { campaignId: 'cmp_1', heading: 'Top supporters', limit: 10 }),
      block('SocialFeed', { campaignId: 'cmp_1', heading: 'From our feed', maxPosts: 5 }),
      block('MovementTicker', {
        heading: 'The movement so far',
        kinds: 'both',
        showTotal: true,
        statTiles: [
          { value: 'auto:contributions', label: 'Gifts this month' },
          { value: '1,950', label: 'Signatures delivered' },
        ],
        orgSlug: 'pine-valley',
      }),
      block('EventsList', {
        heading: 'Upcoming events',
        max: 6,
        actions: 'buttons',
        events: [
          // Each pinned location is the map layout's pin (sections batch 3); the online events have none.
          { id: 'evt_1', title: 'Budget night', startsAt: '2026-10-15T23:00:00.000Z', endsAt: '2026-10-16T01:00:00.000Z', location: 'Main Street Library', type: 'meeting', timezone: 'America/Chicago', href: 'https://events.example.org/budget-night?via=page&via_page=lp_ks', lat: 32.7791, lng: -96.8003 },
          { id: 'evt_2', title: 'Saturday canvass', startsAt: '2026-10-17T14:00:00.000Z', location: 'Riverside Park', timezone: 'America/Chicago', href: 'https://events.example.org/saturday-canvass?via=page&via_page=lp_ks', lat: 32.7628, lng: -96.8241 },
          { id: 'evt_3', title: 'Online phone bank', startsAt: '2026-10-20T00:00:00.000Z', isVirtual: true, timezone: 'America/Chicago', registrationClosed: true, href: 'https://events.example.org/phone-bank?via=page&via_page=lp_ks' },
          // Standard time, then a zone Intl does not know (shown in UTC).
          { id: 'evt_4', title: 'Winter potluck', startsAt: '2027-01-14T00:30:00.000Z', location: 'Grange Hall', timezone: 'America/Chicago', href: 'https://events.example.org/winter-potluck?via=page&via_page=lp_ks', lat: 32.8113, lng: -96.7695 },
          { id: 'evt_5', title: 'Mars mixer', startsAt: '2026-10-22T23:00:00.000Z', isVirtual: true, timezone: 'Mars/Olympus', href: 'https://events.example.org/mars-mixer?via=page&via_page=lp_ks' },
        ],
      }),
      block('Blog', { heading: 'Latest posts', kindFilter: 'all', maxItems: 3, orgSlug: 'pine-valley', siteId: 'cd_8f2a' }),
      block('Collection', {
        heading: 'Endorsements so far',
        type: 'endorsement',
        layout: 'cards',
        term: '',
        limit: 6,
        orgSlug: 'pine-valley',
        siteId: 'cd_8f2a',
        pluralLabel: 'Endorsements',
        moreHref: '/endorsements',
        entries: [
          { slug: 'maple-hollow-neighbors', title: 'Maple Hollow Neighbors Council', summary: 'A neighborhood council backs the levy freeze.', hero_url: asset('maple.webp'), publish_at: '2026-09-25T10:00:00.000Z', href: '/endorsements/maple-hollow-neighbors', terms: [{ label: 'Neighborhoods' }], authors: [{ name: 'Robin Ash', role_label: 'Written by' }] },
          { slug: 'quarry-road-association', title: 'Quarry Road Association', summary: 'Homeowners sign on.', hero_url: null, publish_at: '2026-09-18T10:00:00.000Z', href: '/endorsements/quarry-road-association', terms: [], authors: [] },
          // Two first terms between them, so the library and shelves layouts have groups to draw.
          { slug: 'main-street-merchants', title: 'Main Street Merchants', summary: 'Forty shops back the open checkbook.', hero_url: asset('merchants.webp'), publish_at: '2026-09-12T10:00:00.000Z', href: '/endorsements/main-street-merchants', terms: [{ label: 'Businesses' }, { label: 'Downtown' }], authors: [] },
          { slug: 'cedar-park-neighbors', title: 'Cedar Park Neighbors', summary: 'The north side signs on.', hero_url: null, publish_at: '2026-09-05T10:00:00.000Z', href: '/endorsements/cedar-park-neighbors', terms: [{ label: 'Neighborhoods' }], authors: [] },
        ],
      }),
      // Baked: the piece's words, and (for the player and theater layouts) its
      // media and hero; the links and their heading are authored.
      block('ContentPost', {
        contentSlug: 'levy-explained',
        heading: 'Featured post',
        showTitle: true,
        showDate: true,
        notesLabel: 'Notes',
        linksHeading: 'In this series',
        links: [
          { label: 'Part two: the school levy', href: '/blog/school-levy' },
          { label: 'The budget we propose (PDF)', href: asset('budget.pdf') },
        ],
        postTitle: 'The levy, explained',
        postKind: 'vlog',
        postDate: '2026-09-29T12:00:00.000Z',
        postHtml: '<p>Every dollar…</p>',
        postMediaUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
        postMediaKind: 'video',
        postImageUrl: 'https://api.backgold.com/api/content-pages/pine-valley/hero/ci_levy?v=1',
      }),
      block('PlatformPlanks', {
        heading: 'Our platform',
        sections: [
          { title: 'Taxes', planks: [{ headline: 'Freeze the levy', plain: 'No increase for four years.', full: 'The district levy stays at its current rate through 2030.' }, { headline: 'Publish every check', plain: 'Spending online within a week.' }] },
          { title: 'Schools', planks: [{ headline: 'Classrooms first', plain: 'Administration grows no faster than enrollment.' }] },
        ],
      }),
      block('CandidateRoster', {
        heading: 'Candidates we back',
        showFilters: false,
        entries: [
          { name: 'Jordan Vale', office: 'School Board', region: 'District 3', status: 'On the ballot', webUrl: 'https://example.org/vale', photoUrl: asset('vale.webp'), endorsed: true },
          { name: 'Casey Reed', office: 'County Commission', region: 'Precinct 2', status: 'Running' },
        ],
      }),
      block('TeamGrid', {
        heading: 'The team',
        showOpenRoles: true,
        interestUrl: '/volunteer',
        interestButtonText: 'Tell us you are interested',
        teamOpenRolesIntro: 'We are looking for help with these.',
        pageId: 'lp_ks',
        exec: [
          { name: 'Avery Lin', role: 'Chair', bio: 'Reads every budget line twice.', photoUrl: 'https://api.backgold.com/api/media-files/med_avery' },
          { name: 'Morgan Price', role: 'Treasurer', linkUrl: 'https://example.org/morgan' },
        ],
        staff: [{ name: 'Sam Ortiz', role: 'Organizer', dept: 'Field' }],
        open: [{ role: 'Data volunteer', dept: 'Research', blurb: 'Help us post the checks.', linkUrl: '/volunteer' }],
      }),
      // Baked from the org's membership program: one row per offer its join
      // page sells, here a tiered program's three tiers.
      block('Membership', {
        kicker: 'Membership',
        heading: 'Become a member',
        body: 'Members vote at the convention and choose our candidates.',
        joinLabel: 'Join',
        joinHref: '/join',
        benefitsHeading: 'What members get',
        note: 'Cancel a monthly membership any time.',
        paths: [
          { model: 'tiered', name: 'Neighbor', monthly_cents: 2500, annual_cents: 2500, lifetime_cents: null, onetime_cents: null, symbolic: false, benefits: MEMBER_BENEFITS },
          { model: 'tiered', name: 'Spirit of ’71', monthly_cents: 1971, annual_cents: 1971, lifetime_cents: null, onetime_cents: null, symbolic: true, benefits: MEMBER_BENEFITS },
          { model: 'tiered', name: 'Founder', monthly_cents: null, annual_cents: null, lifetime_cents: 50000, onetime_cents: null, symbolic: false, benefits: MEMBER_BENEFITS },
        ],
      }),
      // Baked from the org's booking module: one row per active meeting type.
      block('Booking', {
        kicker: 'Ridgeline Strategies',
        heading: 'Book a call',
        body: 'Pick the conversation you need. Times are on the next page.',
        pickLabel: 'Pick a time',
        layout: 'cards',
        types: [
          { name: 'Intro call', slug: 'intro-call', description: 'Fifteen minutes on your race and whether we fit.', duration_minutes: 15, location_kind: 'video_link', price_cents: 0, url: 'https://app.backgold.com/book/pine-valley/intro-call' },
          { name: 'Strategy session', slug: 'strategy-session', description: 'An hour with a strategist and your district map.', duration_minutes: 60, location_kind: 'in_person', price_cents: 25000, url: 'https://app.backgold.com/book/pine-valley/strategy-session' },
          { name: 'Check-in', slug: 'check-in', description: null, duration_minutes: 30, location_kind: 'phone', price_cents: null, url: 'https://app.backgold.com/book/pine-valley/check-in' },
        ],
      }),
      // The academy (sections batch 4): the classroom baked from the org's
      // courses; the course and the lesson pinned to the fixture's course,
      // which the sections read from GET /courses (ACADEMY_COURSE).
      block('Classroom', {
        kicker: 'The classroom',
        heading: 'Two courses, at your own pace',
        layout: 'grid',
        courses: [
          { slug: 'reading-the-budget', title: 'Reading the Budget', summary: 'Three short lessons on the county budget, line by line.', url: '/courses/reading-the-budget', hero_url: asset('budget-cover.webp'), lesson_count: 3, total_seconds: 1140, access: 'signed_in', locked: true },
          { slug: 'chapter-officers', title: 'Chapter Officers', summary: 'How a chapter elects officers and plans its year.', url: '/courses/chapter-officers', hero_url: null, lesson_count: 5, total_seconds: null, access: 'members', locked: true },
        ],
      }),
      block('Course', { courseSlug: ACADEMY_COURSE.slug, layout: 'syllabus' }),
      block('Lesson', { courseSlug: ACADEMY_COURSE.slug, layout: 'player' }),
      // Places on one map: three with coordinates (numbered pins), one with
      // none, listed without a pin, its directions to its address. The kitchen sink's site names no event,
      // so showVenue adds nothing here.
      block('Locations', {
        kicker: 'Getting there',
        heading: 'Where to stay and park',
        body: 'Rooms are held at both hotels until two weeks before the convention.',
        showVenue: true,
        items: [
          { name: 'Plaza Tower Hotel', label: 'Headquarters hotel', address: '106 Mills Avenue, El Paso, TX 79901', note: 'Ask for the convention rate.', href: 'https://hotels.example.org/plaza-tower', linkLabel: 'Book a room', lat: 31.7593, lng: -106.4895 },
          { name: 'Franklin Street Inn', label: 'Overflow hotel', address: '500 Franklin Avenue, El Paso, TX 79901', note: null, href: null, linkLabel: null, lat: 31.7612, lng: -106.4845 },
          { name: 'Regional airport', label: 'Airport', address: '6701 Convair Road, El Paso, TX 79925', note: 'A shuttle runs to both hotels every half hour.', href: null, linkLabel: null, lat: 31.8072, lng: -106.3776 },
          { name: 'Kansas Street garage', label: 'Parking', address: '300 Kansas Street, El Paso, TX 79901', note: 'Enter from Mills Avenue.', href: null, linkLabel: null, lat: null, lng: null },
        ],
      }),
      // Compliance: each frames what BackGold serves, or carries only its heading.
      block('Donate', { heading: 'Chip in', presetAmounts: '10,25,50', donationFormId: 'df_general' }),
      block('FormBlock', { heading: 'Get updates', subtext: 'One email a week.', buttonText: 'Sign up', pageId: 'lp_ks', fields: [{ label: 'Email', type: 'email', required: true }] }),
      block('PollBlock', { heading: 'Which issue matters most?', pageId: 'lp_ks', questions: [{ prompt: 'Pick one', options: 'Taxes, Schools, Roads', allowMultiple: false }] }),
      block('Petition', {
        petitionSlug: 'freeze-the-levy',
        heading: 'Sign the petition',
        header: 'none',
        volunteerAsk: 'off',
        orgSlug: 'pine-valley',
        goalNote: 'This petition asks for a public vote and nothing else.',
        asks: [
          { title: 'Freeze the levy', body: 'Hold the property-tax levy at this year’s rate.' },
          { title: 'Vote in public', body: 'Put any increase to a recorded vote at an evening meeting.' },
        ],
      }),
      // What surrounds a petition, from figures baked as the platform bakes them.
      block('PetitionDistricts', { kicker: 'Who has signed', heading: 'Signers in every district', pageId: 'lp_ks', figures: { orgSlug: 'pine-valley', petitionSlug: 'freeze-the-levy', ...DRIVE_DISTRICTS } }),
      block('PetitionRecruiters', { heading: 'Top recruiters', max: 5, pageId: 'lp_ks', figures: { orgSlug: 'pine-valley', petitionSlug: 'freeze-the-levy', recruiters: DRIVE_RECRUITERS, total_referred: 101 } }),
      block('PetitionOfficials', { kicker: 'Who decides', heading: 'Ten council members and the mayor', standHeading: 'Where they stand', pageId: 'lp_ks', figures: { orgSlug: 'pine-valley', petitionSlug: 'freeze-the-levy', setSlug: 'council', timezone: 'America/Chicago', ...DRIVE_OFFICIALS, positions: { org_name: 'Pine Valley Liberty', corrections_email: 'fix@pinevalley.org' }, event: driveHearing() } }),
      block('Store', { heading: 'Gear', maxProducts: 6 }),
      block('Event', { eventSlug: 'budget-night', heading: 'Come to budget night', showDescription: true, eventName: 'Budget night', startsAt: '2026-10-15T23:00:00.000Z' }),
      block('Calendar', { heading: 'Calendar', opensOn: 'month', actions: 'link', orgSlug: 'pine-valley', pageId: 'lp_ks', events: [] }),
      block('SignupCapture', { heading: 'Stay in touch', subtext: 'News once a week.', buttonText: 'Join', pageId: 'lp_ks' }),
      block('SocialFrame', { heading: 'Add a frame to your photo', family: 'ring', collectContact: 'optional' }),
      block('Advocacy', { heading: 'Call your legislators', setSlug: 'levy-bills', level: 'state', buttonText: 'Find mine', orgSlug: 'pine-valley' }),
    ],
  }
}

/**
 * The fixture organization moved to the blog base `news`, as an organization
 * made since the address became its own is: /types reports the blog types at
 * `news`, every post address and the menu's link to the list are under
 * `/news`, and a published page sits at `/news` (on the party template, the
 * starter's News page) with a Hero and a call to action, the list's intro.
 * On a template on the kit its home's Blog section is the List layout, so the
 * section draws "All news". The site has no Meta domain-verification value.
 */
function newsBaseData(data, ex) {
  const move = (value) => JSON.parse(JSON.stringify(value).replaceAll('/blog/', '/news/').replaceAll('/blog"', '/news"'))
  const intro = {
    page: { ...ex.PageResponse.page, id: 'lp_news', slug: 'news', title: 'News', url: '/news', is_home: false, meta: { title: null, description: null, image_url: null } },
    sections: [
      {
        id: 'Hero-news', type: 'Hero', band: 'plain', bleed: 'full', variant: 'statement',
        copy: { kicker: 'News', headline: 'From the party', subheadline: 'Announcements and the occasional argument.' },
        media: {}, links: [], options: {},
      },
      {
        id: 'Cta-news', type: 'Cta', band: 'panel', bleed: 'full', variant: null,
        copy: { heading: 'Hear it from us first' },
        media: {}, links: [{ label: 'Volunteer', target: { kind: 'page', slug: 'volunteer' }, url: '/volunteer' }], options: {},
      },
    ],
    areas: { top_banner: [], sidebar: [], above_footer: [] },
    legal: data.legal,
  }
  const page = data.page
  return {
    ...data,
    site: { ...data.site, meta_domain_verification: null },
    types: data.types.map((t) => (t.index === 'blog' ? { ...t, url_base: 'news' } : t)),
    menus: move(data.menus),
    pages: [...data.pages.filter((p) => p.slug !== 'news'), { id: 'lp_news', slug: 'news', title: 'News', url: '/news', is_home: false, published_at: '2026-10-13T14:00:00.000Z', updated_at: '2026-10-13T14:00:00.000Z' }],
    page: (slug, headline) => {
      if (slug === 'news') return intro
      const found = page(slug, headline)
      if (slug !== 'home' || !ON_KIT) return found
      return { ...found, sections: found.sections.map((sec) => (sec.type === 'Blog' ? { ...sec, variant: 'list' } : sec)) }
    },
    entries: move(data.entries),
    entry: move(data.entry),
    sitemap: move(data.sitemap),
  }
}

/** The kitchen sink Petition's petition, as the Content API sends it on the section's `data.petition`. */
const KITCHEN_PETITION = {
  slug: 'freeze-the-levy',
  title: 'Freeze the levy',
  text_html: '<p>We, the undersigned residents of Pine Valley, ask the county board to freeze the property-tax levy until the voters have had their say.</p>',
  addressed_to: 'The Pine Valley county board',
  signature_count: 1234,
  goal: 5000,
}

/** A Financials block that draws the treasurer's published reports, as the api's bake fills it: the newest report, then an older one. */
const TREASURER_REPORT_BLOCK = {
  type: 'Financials',
  props: {
    id: 'Financials-report',
    heading: 'The treasurer’s report',
    source: 'treasurer_report',
    // Typed rows stay in the block; a section whose source is the report draws none of them.
    rows: [{ category: 'A typed row', share: 40, amount: '$1', note: '' }],
    reports: [
      {
        title: 'Third quarter 2026',
        period_from: '2026-07-01',
        period_through: '2026-09-30',
        version: 2,
        amended: true,
        approved_at: '2026-10-09T15:00:00.000Z',
        sections: [
          { section: 'summary', lines: [{ key: 'summary.raised', label: 'Raised', amount_cents: 1840050, body: null }, { key: 'summary.net', label: 'Net', amount_cents: -120000, body: null }] },
          { section: 'notes', lines: [{ key: null, label: 'Audit', amount_cents: null, body: 'The books were reviewed by two members.' }] },
        ],
        budget: [{ side: 'spending', lines: [{ label: 'Printing', budget_cents: 500000, actual_cents: 412500 }, { label: 'Postage', budget_cents: 200000, actual_cents: null }] }],
      },
      { title: 'Second quarter 2026', period_from: '2026-04-01', period_through: '2026-06-30', version: 1, amended: false, approved_at: '2026-07-10T15:00:00.000Z', sections: [] },
    ],
  },
}

/** What the starter's /every-section page holds: set by kitchenSink. */
let EVERY_SECTION = []

/** The same sections as an organization that has filled in only the headings: no rows, and none of the links, pictures or words that stand in for them. */
const everySectionEmpty = () =>
  EVERY_SECTION.map((s) => ({ ...s, copy: { kicker: 'Nothing under this', heading: s.copy.heading }, media: {}, links: [], ...(s.data ? { data: { ...s.data, items: [] } } : {}) }))

/** The starter's own pages for its petition sections, movement frames and anchor ids, by slug: their titles and sections. */
const STARTER_SECTION_PAGES = TEMPLATE_NAME === 'astro-starter' ? { 'petition-sections': 'Petition sections', 'petition-sections-empty': 'Petition sections, empty', 'movement-frames': 'Movement frames' } : {}

function starterSections(slug) {
  const section = (type, id, copy, items, more = {}) => ({
    id, type, band: 'plain', bleed: 'full', variant: null, copy, media: {}, links: [], options: {}, data: { source: 'fixture', items }, ...more,
  })
  const frame = (kind, id) => ({ embed: { iframe: `https://api.backgold.com/embed/${kind}/lp_sections/${id}`, script: 'https://secure.backgold.com/embed.js' } })
  const districts = (id, items, more) => section('PetitionDistricts', id, { kicker: 'Who has signed', heading: 'Signers in every district' }, items, { ...frame('petition-districts', id), ...more })
  const recruiters = (id, items, more) => section('PetitionRecruiters', id, { heading: 'Top recruiters' }, items, { ...frame('petition-recruiters', id), ...more })
  const officials = (id, items, more) =>
    section('PetitionOfficials', id, { kicker: 'Who decides', heading: 'Ten council members and the mayor', lede: 'They vote on the renewal this winter.', standHeading: 'Where they stand' }, items, { ...frame('petition-officials', id), ...more })
  const past = { ...driveHearing(), starts_at: '2026-01-15T19:00:00.000Z' }
  if (slug === 'petition-sections') {
    return [
      districts('districts', [DRIVE_DISTRICTS], { options: { anchorId: 'who-signed' } }),
      recruiters('recruiters', DRIVE_RECRUITERS, { band: 'tint', options: { anchorId: '9 lives" onclick="x' } }),
      officials('officials', [{ ...DRIVE_OFFICIALS, event: driveHearing() }]),
      officials('officials-past', [{ ...DRIVE_OFFICIALS, event: past }], { band: 'contrast' }),
      // No event asked for, and a position sent with no source to rest on.
      officials('officials-quiet', [{ officials: [{ ...DRIVE_OFFICIALS.officials[0], stance: 'opposes' }], positions: { org_name: null }, event: driveHearing() }], { band: 'tint', options: { showHearing: false } }),
    ]
  }
  if (slug === 'petition-sections-empty') {
    return [
      districts('no-row', []),
      districts('no-districts', [{ ...DRIVE_DISTRICTS, districts: [] }]),
      districts('nobody-placed', [{ ...DRIVE_DISTRICTS, total: 40, elsewhere: 40 }]),
      recruiters('no-recruiters', []),
      officials('no-officials', [{ officials: [], positions: { org_name: null }, event: driveHearing() }]),
    ]
  }
  const tiles = [{ value: 'auto:total', label: 'Counted live' }, { value: '17', label: 'Counties with cameras' }]
  const map = (id, more) =>
    section('MovementMap', id, { kicker: 'Mapped', heading: 'Cameras on our streets' }, [...tiles, { group: 'category', value: 'alpr', label: 'Plate readers' }], { links: [{ label: 'OpenStreetMap', url: 'https://www.openstreetmap.org' }], ...more })
  const ticker = (id, heading, more) => section('MovementTicker', id, { heading }, tiles, more)
  return [
    map('map', { ...frame('movement-map', 'map'), options: { anchorId: 'the-map' } }),
    ticker('ticker', 'Live from the movement', { ...frame('movement-ticker', 'ticker'), options: { anchorId: 'the-feed' } }),
    ticker('ticker-untitled', null, frame('movement-ticker', 'ticker-untitled')),
    map('map-figures'),
    ticker('ticker-figures', 'Live from the movement'),
  ]
}

/** The kitchen sink's sections, made by the api's own projection from the vendored contract (vendor/backgold-contract). */
async function kitchenSink() {
  const shared = await import(pathToFileURL(join(ROOT, 'vendor/backgold-contract/content-api.js')).href)
  const origins = { apiOrigin: 'https://api.backgold.com', donateOrigin: 'https://secure.backgold.com' }
  const doc = kitchenSinkDocument()
  const sections = shared.projectDocument(doc, {
    ...origins,
    siteUrl: 'https://pinevalleyliberty.org',
    orgHostUrl: 'https://pine-valley.backgold.com',
    orgSlug: 'pine-valley',
    embedUrls: shared.contentApiEmbedUrls(origins),
  })
  // The petition the Petition section names, as the Content API puts it on the
  // section's data (the platform's projection reads it from the petition, not
  // the block, so the vendored projectDocument does not make it).
  const petition = sections.find((s) => s.type === 'Petition')
  if (petition) petition.data = { ...(petition.data ?? { source: 'petition', items: [] }), petition: KITCHEN_PETITION }
  // The template sections the starter draws, each once with its rows, and the
  // Financials again from the treasurer's published reports.
  const conventionSections = new Set(shared.CONVENTION_SECTION_TYPES)
  // Drawn by the starter from GET /courses, not from words or rows of their own (checkStarterCourses).
  const fromCourses = ['Course', 'Lesson']
  const [report] = shared.projectDocument({ content: [TREASURER_REPORT_BLOCK] }, { ...origins, orgSlug: 'pine-valley', embedUrls: shared.contentApiEmbedUrls(origins) })
  EVERY_SECTION = [...sections.filter((s) => shared.TEMPLATE_SECTION_TYPES.includes(s.type) && !conventionSections.has(s.type) && !fromCourses.includes(s.type)), report]
  return {
    blocks: shared.CONTENT_API_BLOCKS,
    areaBlocks: shared.CONTENT_API_AREA_BLOCKS,
    // Types only a template on the kit draws, which the starter leaves to DefaultSection: none.
    kitOnly: new Set(),
    // Drawn from the event a convention site is bound to. The kitchen sink's
    // site names none, so its document holds none of them;
    // checkConventionSections, and the starter's checkStarterConvention, draw them.
    conventionSections,
    doc,
    sections,
  }
}


/** The contract's bill published with no position (SB 12), which CONTENT_API_EXAMPLES does not carry: set by loadExamples. */
let BILL_WITHOUT_POSITION = null

async function loadExamples() {
  const mod = await import(pathToFileURL(join(ROOT, 'vendor/backgold-contract/content-api-examples.js')).href)
  BILL_WITHOUT_POSITION = structuredClone(mod.billWithoutPositionExample)
  return structuredClone(mod.CONTENT_API_EXAMPLES)
}

/**
 * The organization's published bills as GET /bills and GET /bills/:slug
 * answer them: the contract's examples, HB 41 (supported, in the
 * organization's words, with a confirmed read and a contact-your-legislator
 * page) and SB 12 (published with no position).
 */
function fixtureBills(ex) {
  const supported = structuredClone(ex.SiteBillResponse)
  const bare = structuredClone(BILL_WITHOUT_POSITION)
  return { list: structuredClone(ex.PublicBillsResponse), bySlug: { [supported.bill.slug]: supported, [bare.bill.slug]: bare } }
}

/** The shared example's EventsList section, by type: its position in `sectionsExample` is not a contract. */
function exampleEventsList(ex) {
  const section = ex.SectionsResponse.sections.find((s) => s.type === 'EventsList')
  if (!section?.data?.items) throw new Error('the shared SectionsResponse example has no EventsList section with data rows')
  return section
}

/** The month (and day) `date` falls in in Denver, the calendar rows' zone. */
function calendarMonthOf(date) {
  const parts = new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'numeric', day: 'numeric', timeZone: 'America/Denver' }).formatToParts(date)
  const part = (type) => Number(parts.find((p) => p.type === type).value)
  return { year: part('year'), monthIndex: part('month') - 1, day: part('day') }
}

/**
 * The organization's open volunteer shifts as GET /shifts lists them, days
 * from the run: one that belongs to the door-knock event, with notes; one
 * full with a waitlist; and one with no sign-up frame beside it, as an api
 * older than the frame sends its rows (its page links to `signup_url`
 * instead). The frames are the fixture's stand-in (shiftStubFrame). The
 * starter's run has more (starterShifts).
 */
function fixtureShifts() {
  const at = (days, hour) => {
    const d = new Date()
    d.setUTCHours(hour, 0, 0, 0)
    d.setUTCDate(d.getUTCDate() + days)
    return d.toISOString()
  }
  const row = (slug, title, days, hour, extra) => ({
    id: `shf_${slug.replaceAll('-', '_')}`,
    slug,
    title,
    starts_at: at(days, hour),
    ends_at: at(days, hour + 3),
    timezone: 'America/Denver',
    location: null,
    notes: null,
    capacity: null,
    signed_up: 0,
    waitlisted: 0,
    state: 'open',
    subject: { kind: 'standalone', slug: null },
    signup_url: `https://pinevalleyliberty.org/volunteer/${slug}`,
    signup_embed: { iframe: `https://api.backgold.com/embed/shift/pine-valley/${slug}` },
    ...extra,
  })
  return [
    row('north-precinct-doors', 'Door-knock the north precinct', 3, 16, {
      location: 'Alder Grange Hall',
      notes: 'Bring water and good shoes.\n\nFirst-timers walk with a captain.',
      capacity: 12,
      signed_up: 5,
      subject: { kind: 'event', slug: 'door-knock' },
    }),
    row('phone-bank-night', 'Phone bank night', 5, 1, { location: 'Harlow Civic Hall', capacity: 8, signed_up: 8, waitlisted: 3, state: 'waitlist' }),
    row('market-table', 'Table at the farmers market', 11, 15, { location: 'Fenwick square', signed_up: 2, signup_embed: undefined }),
    ...(TEMPLATE_NAME === 'astro-starter' ? starterShifts(row) : []),
  ]
}

/** How many shifts a page of GET /shifts holds in the starter's run, so its list has a second page. */
const STARTER_SHIFTS_PAGE = 4

/**
 * The starter's own shifts: one full; one kept for people signed in, open to
 * the fixture's visitor; one kept for members, whom the visitor is not among;
 * and one that ended yesterday, as a copy of the feed stored before its end
 * still holds it.
 */
function starterShifts(row) {
  const lock = (reason) => ({ access: reason, lock: { reason, tag_label: null, org_name: 'Pine Valley Liberty' } })
  return [
    row('sign-crew', 'Saturday sign crew', 12, 14, { location: '14 Rail Street', capacity: 6, signed_up: 6, state: 'full', access: 'public', lock: null }),
    row('captains-night', 'Precinct captains’ night', 13, 23, lock('signed_in')),
    row('members-canvass', 'Members’ canvass', 14, 16, lock('members')),
    row('last-canvass', 'The last canvass', -1, 10, { access: 'public', lock: null }),
  ]
}

/**
 * Two more upcoming events in the starter's run, each slugged like an event
 * type: `fundraiser`, a type with an upcoming event, and `rally`, one with
 * none. The second has what a calendar file escapes and folds.
 */
const STARTER_EVENTS = [
  { id: 'evt_s1', title: 'How to run a fundraiser', starts_at: '2026-12-05T17:00:00.000Z', ends_at: '2026-12-05T19:30:00.000Z', location: 'Alder Grange Hall', type: 'volunteer', url: 'https://events.example.org/fundraiser' },
  { id: 'evt_s2', title: 'Rally for open books; speakers, music and a potluck supper — bring a dish, a neighbor and a chair', starts_at: '2026-12-12T01:00:00.000Z', location: 'Courthouse lawn, Fenwick', type: 'meeting', url: 'https://events.example.org/rally' },
]

function fixtureData(ex, kitchenSections) {
  const legal = ex.SiteResponse.legal
  // The example site stores the contract's footer (columns); a site on the
  // party template stores nothing, so its chrome is the template's own
  // firsts (the giving footer), which the party checks below expect.
  const site = PARTY
    ? { ...ex.SiteResponse.site, chrome: { header: { layout: 'bar' }, footer: { ...ex.SiteResponse.site.chrome.footer, layout: 'giving' } } }
    : ex.SiteResponse.site
  const hero = ex.PageResponse.sections[0]
  const donate = ex.PageResponse.sections[1]
  const homeAreas = structuredClone(ex.PageResponse.areas)
  homeAreas.top_banner[0].until = BANNER_UNTIL
  // An entry's areas: the example's (its dated Top banner moved like home's)
  // with one undated item in the Sidebar.
  const entryAreas = structuredClone(ex.EntryResponse.areas)
  entryAreas.top_banner[0].until = BANNER_UNTIL
  entryAreas.sidebar = [
    {
      key: 'read-the-budget',
      label: 'Read the budget',
      from: null,
      until: null,
      sections: [
        {
          id: 'Cta-entry-rail',
          type: 'Cta',
          band: 'panel',
          bleed: 'full',
          variant: null,
          copy: { heading: 'Read the whole budget' },
          media: {},
          links: [{ label: 'Open it', target: { kind: 'page', slug: 'budget' }, url: '/budget' }],
          options: {},
        },
      ],
    },
  ]
  // The Issues page has one undated item in its Sidebar, and nothing else.
  const issuesAreas = {
    top_banner: [],
    sidebar: [
      {
        key: 'saturday-walk',
        label: 'Saturday walk',
        from: null,
        until: null,
        sections: [
          {
            id: 'Cta-rail',
            type: 'Cta',
            band: 'panel',
            bleed: 'full',
            variant: null,
            copy: { heading: 'Walk with us Saturday' },
            media: {},
            links: [{ label: 'Sign up', target: { kind: 'page', slug: 'volunteer' }, url: '/volunteer' }],
            options: {},
          },
        ],
      },
    ],
    above_footer: [],
  }

  const types = [
    // As GET /types reports them: post listed with the blog types
    // (`index: 'blog'`) at the organization's blog base, `blog` here; the
    // newsletter at its own base.
    { key: 'post', singular_label: 'Post', plural_label: 'Posts', routable: true, url_base: 'blog', built_in: true, index: 'blog', fields: [] },
    { key: 'newsletter', singular_label: 'Newsletter', plural_label: 'Newsletters', routable: true, url_base: 'newsletters', built_in: true, index: null, fields: [{ key: 'issue', label: 'Issue', kind: 'short_text', required: false }] },
    {
      ...ex.TypesResponse.types[0],
      fields: [
        ...ex.TypesResponse.types[0].fields,
        { key: 'endorsed_on', label: 'Endorsed on', kind: 'date', required: false },
        { key: 'website', label: 'Website', kind: 'link', required: false },
        { key: 'statement', label: 'Statement', kind: 'pdf', required: false },
        { key: 'notes', label: 'Notes', kind: 'rich_text', required: false },
        { key: 'topics', label: 'Topics', kind: 'choices', required: false, choices: ['Taxes', 'Schools', 'Transparency'] },
        { key: 'renewing', label: 'Renewing', kind: 'boolean', required: false },
      ],
    },
  ]

  const post = ex.EntryResponse.entry
  const secondPost = {
    ...post,
    id: 'ci_7d2',
    slug: 'open-books',
    title: 'Open books, line by line',
    summary: 'Every check the district writes, posted the week it clears.',
    url: '/blog/open-books',
    hero: null,
    publish_at: '2026-09-20T15:00:00.000Z',
    updated_at: '2026-09-20T15:00:00.000Z',
    terms: [],
    body: { markdown: 'The ledger goes online every Friday.\n\n- Checks over $500\n- Contracts and bids' },
    fields: {},
  }
  const endorsement = {
    id: 'ci_e01',
    slug: 'maple-hollow-neighbors',
    type: 'endorsement',
    title: 'Maple Hollow Neighbors Council',
    summary: 'A neighborhood council backs the levy freeze.',
    url: '/endorsements/maple-hollow-neighbors',
    hero: null,
    media_url: null,
    renditions: null,
    publish_at: '2026-09-25T10:00:00.000Z',
    updated_at: '2026-09-25T10:00:00.000Z',
    terms: [],
    authors: [],
    body: { markdown: 'The council voted to endorse at its September meeting.' },
    fields: {
      quote: 'Our families feel every levy increase.\n\nA freeze gives them room to breathe.',
      tier: 'Gold',
      endorsed_on: '2026-09-24',
      website: 'https://example.org/maple-hollow',
      statement: { url: 'https://example.org/maple-hollow/statement.pdf', file_name: 'Endorsement statement.pdf', size_bytes: 184320 },
      notes: '<p>Read at the <strong>September</strong> meeting. <a href="javascript:alert(1)">bad link</a></p><script>alert(1)</script>',
      topics: ['Taxes', 'Transparency'],
      renewing: false,
    },
  }
  // A second, older endorsement; the fixture answers the type one entry a
  // page (pageSize), so its list has an Older page to walk to.
  const quarryRoad = {
    ...endorsement,
    id: 'ci_e02',
    slug: 'quarry-road-association',
    title: 'Quarry Road Association',
    summary: 'Homeowners sign on.',
    url: '/endorsements/quarry-road-association',
    publish_at: '2026-09-18T10:00:00.000Z',
    updated_at: '2026-09-18T10:00:00.000Z',
    body: { markdown: 'The association signed on in September.' },
    fields: { quote: 'We are in.' },
  }
  const issue = {
    ...post,
    id: 'ci_n01',
    slug: 'october-letter',
    type: 'newsletter',
    title: 'The October letter',
    summary: 'What the board did this month.',
    url: '/newsletters/october-letter',
    hero: null,
    publish_at: '2026-10-01T09:00:00.000Z',
    updated_at: '2026-10-01T09:00:00.000Z',
    terms: [],
    body: { markdown: 'The board met twice in October.' },
    fields: { issue: 'No. 12' },
  }
  const { body: _b1, fields: _f1, ...postSummary } = post
  const { body: _b2, fields: _f2, ...secondSummary } = secondPost
  const { body: _b3, fields: _f3, ...endorsementSummary } = endorsement
  const { body: _b4, fields: _f4, ...quarryRoadSummary } = quarryRoad
  const { body: _b5, fields: _f5, ...issueSummary } = issue
  // The video list (GET /entries/video) the /live page draws its newest three from while nothing is on.
  const videoSummaries = ['Ask the treasurer', 'Reading the levy', 'The budget hearing', 'Door to door'].map((title, i) => {
    const slug = title.toLowerCase().replace(/ /g, '-')
    return { ...postSummary, id: `ci_video_${i + 1}`, slug, type: 'video', title, summary: null, url: `/videos/${slug}`, hero: null, terms: [], authors: [], publish_at: `2026-10-${20 - i}T18:00:00.000Z`, updated_at: `2026-10-${20 - i}T18:00:00.000Z` }
  })

  const homeSections = (headline) => [
    { ...hero, band: 'plain', copy: { ...hero.copy, headline } },
    {
      id: 'About-1',
      type: 'About',
      band: 'plain',
      bleed: 'full',
      variant: 'right',
      copy: { heading: 'Who we are', body: 'Neighbors who read the budget.\n\nWe meet monthly at the library and post every number we cite.' },
      media: {},
      links: [],
    },
    {
      id: 'StatCards-1',
      type: 'StatCards',
      band: 'tint',
      bleed: 'full',
      variant: null,
      copy: { heading: 'The levy in numbers' },
      media: {},
      links: [],
      data: {
        source: 'stats',
        items: [
          { label: 'Raised since 2019', value: '38%', note: 'District levy, per household', accent: true },
          { label: 'Checks posted', value: '1,204', note: null, accent: false },
          { label: 'Live total', value: 'auto:total', note: null, accent: false },
        ],
      },
    },
    { ...donate },
    {
      id: 'QuoteStrip-1',
      type: 'QuoteStrip',
      band: 'plain',
      bleed: 'full',
      variant: null,
      copy: { heading: 'What neighbors say' },
      media: {},
      links: [],
      data: { source: 'quotes', items: [{ quote: 'I finally know where my money goes.', attribution: 'A Pine Valley parent' }] },
    },
    {
      id: 'Cta-1',
      type: 'Cta',
      band: 'contrast',
      bleed: 'contained',
      variant: null,
      copy: { eyebrow: 'Get involved', heading: 'Freeze the levy this fall', body: 'Knock doors with us on Saturdays.' },
      media: {},
      links: [
        { label: 'Donate', target: { kind: 'surface', surface: 'donate', path: '/donate' }, url: 'https://pine-valley.backgold.com/donate' },
        { label: 'Volunteer', target: { kind: 'page', slug: 'volunteer' }, url: '/volunteer' },
      ],
    },
    { id: 'Blog-1', type: 'Blog', band: 'plain', bleed: 'full', variant: null, copy: { heading: 'From the blog' }, media: {}, links: [], data: { source: 'blog', items: [] } },
  ]

  const issuesSections = [
    {
      id: 'Issues-1',
      type: 'Issues',
      band: 'panel',
      bleed: 'full',
      variant: 'cards',
      copy: { kicker: 'Our platform', heading: 'Three things we will do', lead: 'Plain promises, each with a number attached.' },
      media: {},
      links: [{ label: 'Read the full plan', target: { kind: 'page', slug: 'plan' }, url: '/plan' }],
      data: {
        source: 'issues',
        items: [
          { title: 'Freeze the levy', body: 'No increase for four years.', icon: null },
          { title: 'Open the books', body: 'Every check online within a week.', icon: null },
          { title: 'Fund classrooms first', body: 'Administration grows no faster than enrollment.', icon: null },
        ],
      },
    },
    {
      id: 'Progress-1',
      type: 'Progress',
      band: 'panel',
      bleed: 'full',
      variant: null,
      copy: {},
      media: {},
      links: [],
      data: { source: 'progress', items: [{ raised_cents: 1240000, goal_cents: 2500000 }] },
    },
    {
      id: 'Countdown-1',
      type: 'Countdown',
      band: 'contrast',
      bleed: 'full',
      variant: null,
      copy: { heading: 'Until the vote' },
      media: {},
      links: [],
      data: { source: 'countdown', items: [{ deadline: '2026-11-03T20:00:00-06:00' }] },
    },
    {
      id: 'EventsList-1',
      type: 'EventsList',
      band: 'plain',
      bleed: 'full',
      variant: null,
      copy: { heading: 'Come to a meeting' },
      media: {},
      links: [],
      // Every EventsList row carries whether the event sells tickets.
      data: { ...exampleEventsList(ex).data, items: exampleEventsList(ex).data.items.map((row) => ({ sells_tickets: false, tickets_url: null, ...row })) },
      embed: { iframe: 'https://api.backgold.com/embed/events/pine-valley', script: 'https://secure.backgold.com/embed.js' },
    },
    {
      id: 'TeamGrid-1',
      type: 'TeamGrid',
      band: 'wash',
      bleed: 'full',
      variant: null,
      copy: { heading: 'The team', teamOpenRolesIntro: 'We are looking for help with these.' },
      media: {},
      links: [{ label: 'Tell us you are interested', target: { kind: 'page', slug: 'volunteer' }, url: '/volunteer' }],
      data: {
        source: 'team',
        items: [
          { group: 'exec', name: 'Avery Lin', role: 'Chair', bio: 'Reads every budget line twice.', image_url: null, link_url: null },
          { group: 'staff', name: 'Sam Ortiz', role: 'Organizer', dept: 'Field', image_url: null, link_url: null },
          { group: 'open', role: 'Data volunteer', dept: 'Research', blurb: 'Help us post the checks.', link_url: null },
        ],
      },
    },
    { id: 'Leaderboard-1', type: 'Leaderboard', band: 'panel', bleed: 'full', variant: null, copy: { heading: 'Top chapters' }, media: {}, links: [], data: { source: 'leaderboard', items: [] } },
  ]

  // ── The party boards' data (A1, A3, A4, A6, A7) ──
  // Upcoming events as GET /events and the EventsList rows carry them: one
  // that sells tickets, one whose registration has closed, two types with
  // more than one event between them.
  const eventRow = (row) => ({ ends_at: null, timezone: 'America/Denver', location: null, is_virtual: false, registration_closed: false, sells_tickets: false, tickets_url: null, ...row })
  const upcoming = [
    eventRow({ id: 'evt_w1', title: 'Harlow County candidate forum', starts_at: '2026-10-14T19:00:00.000Z', location: 'Harlow Civic Hall', type: 'meeting', url: 'https://events.example.org/candidate-forum' }),
    eventRow({ id: 'evt_w2', title: 'Door-knock Saturday in Alder County', starts_at: '2026-10-18T09:00:00.000Z', location: 'Alder Grange Hall', type: 'volunteer', url: 'https://events.example.org/door-knock' }),
    eventRow({
      id: 'evt_w3',
      title: 'Get-out-the-vote dinner',
      starts_at: '2026-11-01T18:30:00.000Z',
      location: 'Fenwick Union Depot',
      type: 'fundraiser',
      url: 'https://events.example.org/gotv-dinner',
      sells_tickets: true,
      tickets_url: 'https://events.example.org/gotv-dinner/tickets',
    }),
    eventRow({ id: 'evt_w4', title: 'New member night', starts_at: '2026-12-03T19:30:00.000Z', is_virtual: true, type: 'volunteer', registration_closed: true, url: 'https://events.example.org/new-member-night' }),
    ...(TEMPLATE_NAME === 'astro-starter' ? STARTER_EVENTS.map(eventRow) : []),
  ]
  const eventTypes = [
    { key: 'meeting', label: 'Meetings', upcoming: 1 },
    { key: 'volunteer', label: 'Volunteer', upcoming: 2 },
    { key: 'fundraiser', label: 'Fundraisers', upcoming: 1 },
    // A type with no upcoming event: no tab, and its address is a 404.
    { key: 'rally', label: 'Rallies', upcoming: 0 },
    ...(TEMPLATE_NAME === 'astro-starter' ? [{ key: 'debate', label: 'Debates', upcoming: 0 }] : []),
  ]
  // GET /events/live: a count, a count with seats left, a zero, and evt_w2 left out.
  const live = { evt_w1: { going: 142, seats_left: null }, evt_w3: { going: 88, seats_left: 12 }, evt_w4: { going: 0, seats_left: null } }
  // The calendar's month (GET /events?from=&to=): rows of their own, placed in
  // the month it is now in Denver (the rows' zone), so the agenda's checks
  // keep their rows. evt_c2 starts on the 28th in UTC and the 27th in Denver;
  // evt_c3 starts on the next month's 1st in UTC and this month's last day
  // in Denver; evt_c4 is next month's.
  const calendarMonth = calendarMonthOf(new Date())
  const utc = (monthOffset, day, hour) => new Date(Date.UTC(calendarMonth.year, calendarMonth.monthIndex + monthOffset, day, hour)).toISOString()
  const calendar = [
    eventRow({ id: 'evt_c1', title: 'Chapter supper', starts_at: utc(0, 1, 18), type: 'meeting', location: 'Fenwick Grange', url: 'https://events.example.org/chapter-supper' }),
    eventRow({ id: 'evt_c2', title: 'Phone bank night', starts_at: utc(0, 28, 2), type: 'volunteer', url: 'https://events.example.org/phone-bank-night' }),
    eventRow({ id: 'evt_c3', title: 'Month-end mixer', starts_at: utc(1, 1, 3), type: 'meeting', url: 'https://events.example.org/month-end-mixer' }),
    eventRow({ id: 'evt_c4', title: 'Next-month canvass', starts_at: utc(1, 15, 18), type: 'volunteer', url: 'https://events.example.org/next-month-canvass' }),
  ]
  const eventsSections = [
    {
      id: 'EventsList-agenda',
      type: 'EventsList',
      band: 'plain',
      bleed: 'full',
      variant: 'agenda',
      copy: { heading: 'Upcoming events', eventsEmptyCta: 'Tell us and we will put it here.' },
      media: {},
      links: [],
      // A cap over the api's limit of 50: the typed read asks for 50.
      options: { max: 80, actions: 'buttons' },
      data: { source: 'events', items: upcoming },
    },
    {
      id: 'EventsList-cards',
      type: 'EventsList',
      band: 'tint',
      bleed: 'full',
      variant: 'cards',
      copy: { heading: 'Coming up' },
      media: {},
      links: [],
      options: { max: 3, actions: 'buttons' },
      data: { source: 'events', items: [upcoming[0], upcoming[2]] },
    },
    {
      // Its baked rows name the zone the calendar reads today in; it draws
      // the month from the window read.
      id: 'EventsList-calendar',
      type: 'EventsList',
      band: 'plain',
      bleed: 'full',
      variant: 'calendar',
      copy: { heading: 'On the calendar', eventsEmptyCta: 'Tell us and we will put it here.' },
      media: {},
      links: [],
      options: { max: 1 },
      data: { source: 'events', items: [calendar[0]] },
    },
  ]
  // TeamGrid rows by seat: two bodies (the officers' first, sharing a term),
  // a vacant seat whose url is its open role, and one staff member.
  const seat = (row) => ({ since: null, term_ends: null, is_officer: false, photo_url: null, bio: null, link: null, url: null, ...row })
  const team = [
    seat({ body: 'Officers', body_key: 'officers', seat: 'Chair', name: 'Rowan Achterberg', since: '2023-04-15', term_ends: '2027-04-30', is_officer: true, bio: 'Osgood County' }),
    seat({
      body: 'Officers',
      body_key: 'officers',
      seat: 'Treasurer',
      name: 'Idris Valcourt',
      since: '2021-04-17',
      term_ends: '2027-04-30',
      is_officer: true,
      photo_url: 'https://api.backgold.com/api/media-files/med_idris',
      bio: 'Brannock County',
      link: 'https://example.org/idris',
    }),
    seat({ body: 'At-large members', body_key: 'at-large', seat: 'At-large', name: 'Tobias Wrenfield', since: '2024-04-20', term_ends: '2027-04-30', bio: 'Marrow County' }),
    seat({ body: 'At-large members', body_key: 'at-large', seat: 'At-large', name: null, term_ends: '2029-04-30', url: '/open-roles/at-large-seat' }),
    seat({ body: 'Staff', body_key: 'staff', seat: 'Organizer', name: 'Sam Ortiz' }),
  ]
  // CandidateRoster rows: eleven (more than ten, so the ballot draws its
  // controls) across five levels, issues on some, one donate address.
  const candidate = (row) => ({ issues: [], status: null, donate_url: null, web_url: null, image_url: null, ...row })
  const candidates = [
    candidate({ name: 'Halvard Brisco', office: 'Governor', level: 'State', region: 'Statewide', issues: ['Taxes', 'Open books'], status: 'On the ballot', donate_url: 'https://secure.backgold.com/donate/brisco', web_url: 'https://example.org/brisco' }),
    candidate({ name: 'Noor Ellingsworth', office: 'State Senate', level: 'State', region: 'District 12 · Alder, Brannock', issues: ['Schools'], web_url: 'https://example.org/noor' }),
    candidate({ name: 'Gideon Marchetti', office: 'State Senate', level: 'State', region: 'District 4 · Tull' }),
    candidate({ name: 'Ada Kestrel', office: 'U.S. House', level: 'Federal', region: 'District 2' }),
    candidate({ name: 'Simone Varga-Holt', office: 'Harlow County Commission', level: 'County', region: 'Harlow County' }),
    candidate({ name: 'Corwin Bale', office: 'Harlow County Commission', level: 'County', region: 'Precinct 3' }),
    candidate({ name: 'Mara Lindqvist', office: 'County Clerk', level: 'County', region: 'Brannock County' }),
    candidate({ name: 'Pell Okafor', office: 'Harlow City Council', level: 'Local', region: 'Ward 2' }),
    candidate({ name: 'Rhea Tamsin', office: 'Harlow City Council', level: 'Local', region: 'Ward 5' }),
    candidate({ name: 'Wes Ondrak', office: 'Alder School Board', level: 'School board', region: 'Seat 1' }),
    candidate({ name: 'June Halloran', office: 'Alder School Board', level: 'School board', region: 'Seat 4' }),
  ]
  const leadershipSections = [
    {
      id: 'TeamGrid-board',
      type: 'TeamGrid',
      band: 'plain',
      bleed: 'full',
      variant: 'board',
      copy: { heading: 'Our state committee' },
      media: {},
      links: [{ label: 'Tell us you are interested', target: { kind: 'page', slug: 'volunteer' }, url: '/volunteer' }],
      data: { source: 'team', items: team },
    },
    {
      id: 'CandidateRoster-ballot',
      type: 'CandidateRoster',
      band: 'tint',
      bleed: 'full',
      variant: 'ballot',
      copy: { heading: 'Our candidates, office by office' },
      media: {},
      links: [],
      data: { source: 'candidates', items: candidates },
    },
  ]
  // Board A1's home sections, in the party template's layouts: the cover
  // hero (kicker, a caption), the ribbon, the compact roster (the eleven
  // candidates above, four shown by level), the photo call to action; its
  // Top banner holds a Call to action · Strip and Above the footer an email
  // sign-up with its framed form (the kitchen sink's, projected).
  const a1Sections = [
    {
      id: 'Hero-a1',
      type: 'Hero',
      band: 'plain',
      bleed: 'full',
      variant: 'cover',
      copy: { kicker: 'Westmark Liberty Party', headline: 'More freedom. Fewer excuses.', subheadline: "Westmark's third party, in all 58 counties.", caption: 'Photo: county chapter chairs, Harlow, last spring' },
      media: { imageUrl: { url: 'https://api.backgold.com/api/lp-assets/a1/hero.webp' } },
      links: [
        { label: 'Join the party', target: { kind: 'surface', surface: 'join', path: '/join' }, url: '/join' },
        { label: 'Meet our candidates', target: { kind: 'page', slug: 'leadership' }, url: '/leadership' },
      ],
      options: {},
    },
    {
      id: 'StatCards-a1',
      type: 'StatCards',
      band: 'contrast',
      bleed: 'contained',
      variant: 'ribbon',
      copy: { heading: '' },
      media: {},
      links: [],
      options: {},
      data: { source: 'stats', items: [{ label: 'county chapters, and counting', value: '41', note: null, accent: false }, { label: 'registered members', value: '12,480', note: null, accent: false }] },
    },
    {
      id: 'CandidateRoster-a1',
      type: 'CandidateRoster',
      band: 'plain',
      bleed: 'full',
      variant: 'compact',
      copy: { kicker: 'On your ballot November 3', heading: 'Our candidates', allLabel: 'All 11 candidates' },
      media: {},
      links: [{ label: 'All 11 candidates', target: { kind: 'page', slug: 'leadership' }, url: '/leadership' }],
      options: {},
      data: { source: 'candidates', items: candidates },
    },
    {
      id: 'Cta-a1',
      type: 'Cta',
      band: 'contrast',
      bleed: 'contained',
      variant: 'photo',
      copy: { eyebrow: 'Take part', heading: 'Westmark does not need another party that asks permission.', caption: 'Photo: new member night, Osgood County' },
      media: { photoUrl: { url: 'https://api.backgold.com/api/lp-assets/a1/cta.webp' } },
      links: [{ label: 'Become a member', target: { kind: 'surface', surface: 'join', path: '/join' }, url: '/join' }],
      options: {},
    },
  ]
  const signup = kitchenSections.find((section) => section.type === 'SignupCapture')
  if (!signup?.embed) throw new Error('the kitchen sink has no SignupCapture with an embed')
  const a1Areas = {
    top_banner: [
      {
        key: 'convention-notice',
        label: 'Convention notice',
        from: null,
        until: null,
        sections: [
          {
            id: 'Cta-strip',
            type: 'Cta',
            band: 'contrast',
            bleed: 'full',
            variant: 'strip',
            copy: { heading: 'State convention', body: 'Harlow Civic Hall · April 10 and 11', donateButtonText: 'Register as a delegate', volunteerButtonText: '' },
            media: {},
            links: [{ label: 'Register as a delegate', target: { kind: 'page', slug: 'convention' }, url: '/convention' }],
            options: {},
          },
        ],
      },
    ],
    sidebar: [],
    above_footer: [
      {
        key: 'join-the-newsletter',
        label: 'Join the newsletter',
        from: null,
        until: null,
        sections: [
          {
            ...signup,
            id: 'SignupCapture-a1',
            band: 'tint',
            copy: {
              kicker: 'The party letter',
              heading: 'One email a week. What happened, what is next, where to show up.',
              lede: 'Where the chapters met, what passed, and the next night to come along.',
            },
          },
        ],
      },
    ],
  }
  // The coverage page (party only): Map sections drawn from their geometry.
  // Texas's counties as a party site draws them (twenty rows, eight lit,
  // five with a link, one starting, eleven dark, and the section's charter
  // and organizer links); the four made-up places in the directory layout (a
  // relative geoUrl, read from the api origin), framed on one place, and at
  // a geometry address the api does not have (the tiles).
  const geo = geoFixtures()
  const geoUrl = (hash) => ({ url: `https://api.backgold.com/lp-runtime/${hash}.json` })
  const regionRow = (region, status, url = null) => ({ region, status, url, is_new: false })
  const texasRows = [
    regionRow('Travis', 'lit', 'https://example.org/travis'),
    regionRow('Hays', 'lit', 'https://example.org/hays'),
    regionRow('Williamson', 'lit'),
    regionRow('Bexar', 'lit', 'https://example.org/bexar'),
    regionRow('Harris', 'lit', 'https://example.org/harris'),
    regionRow('Dallas', 'lit'),
    regionRow('Tarrant', 'lit', 'https://example.org/tarrant'),
    regionRow('Collin', 'lit'),
    regionRow('Denton', 'starting'),
    ...['El Paso', 'Lubbock', 'Midland', 'Brazos', 'McLennan', 'Bell', 'Nueces', 'Cameron', 'Hidalgo', 'Webb', 'Galveston'].map((name) => regionRow(name, 'dark')),
  ]
  const fourRows = [regionRow('alder', 'lit', 'https://example.org/alder'), regionRow('Birch', 'lit'), regionRow('Cedar', 'starting'), regionRow('Dunmore', 'dark')]
  const chapterLinks = [
    { label: 'Start a chapter', target: { kind: 'page', slug: 'contact' }, url: '/contact' },
    { label: 'Talk to an organizer', target: { kind: 'page', slug: 'organize' }, url: '/organize' },
  ]
  const mapSection = (id, variant, copy, media, options, items, links = []) => ({
    id,
    type: 'Map',
    band: 'plain',
    bleed: 'full',
    variant,
    copy,
    media: { geoUrl: media },
    links,
    options,
    data: { source: 'regions', items },
  })
  const coverageSections = [
    mapSection(
      'Map-texas',
      'map',
      {
        kicker: 'Near you',
        heading: 'Find your county chapter',
        litLabel: 'Chapter meets monthly',
        darkLabel: 'No chapter yet',
        startingLabel: 'Getting started',
        charterCtaText: 'Start a chapter',
        organizerText: 'Talk to an organizer',
      },
      geoUrl(geo.texas.hash),
      { geoId: 'tx-counties', regionTotal: 254, regionNoun: 'county' },
      texasRows,
      chapterLinks,
    ),
    mapSection(
      'Map-four',
      'directory',
      { kicker: 'Chapters', heading: 'Four places', charterCtaText: 'Start a chapter', organizerText: 'Talk to an organizer' },
      { url: `/lp-runtime/${geo.four.hash}.json` },
      {},
      fourRows,
      chapterLinks,
    ),
    mapSection('Map-framed', 'map', { heading: 'One place, framed' }, geoUrl(geo.four.hash), { focusRegion: 'cedar', regionNoun: 'county' }, fourRows),
    mapSection('Map-unread', 'map', { heading: 'A map BackGold cannot find' }, geoUrl('0'.repeat(64)), {}, fourRows),
  ]
  // A published page whose BackGold modules have nothing to frame (an
  // organization with no donation form, no petition picked): the api sends
  // each with its words and no embed.
  const unwired = (id, type, variant, copy) => ({ id, type, band: 'plain', bleed: 'full', variant, copy, media: {}, links: [], options: {} })
  const unwiredSections = [
    unwired('Donate-unwired', 'Donate', 'story', { heading: 'Give to the party', storyHeadline: 'Every county, every ballot.', storyBody: 'Members fund this party.' }),
    unwired('FormBlock-unwired', 'FormBlock', null, { heading: 'Send us a note' }),
    unwired('Petition-unwired', 'Petition', null, { heading: 'Sign the ballot petition' }),
    unwired('SignupCapture-unwired', 'SignupCapture', 'band', { heading: 'Get the weekly letter' }),
  ]
  // A membership program whose tiers carry their own benefits, the last one
  // marked by the organization, in each layout; then the same tiers with one
  // list between them and none marked. The first is free (0 cents at each
  // cadence the program offers); the others are each sold at their own.
  const membershipTiers = (own) =>
    [
      { name: 'Friend', monthly_cents: 0, annual_cents: 0, benefits: OWN_BENEFITS.slice(0, 1) },
      { name: 'Member', monthly_cents: 1000, annual_cents: null, benefits: OWN_BENEFITS.slice(0, 2) },
      { name: 'Sustainer', monthly_cents: null, annual_cents: 12000, benefits: OWN_BENEFITS, featured: true, featured_label: 'Where we hope you start' },
    ].map((tier) => ({
      model: 'tiered', lifetime_cents: null, onetime_cents: null, symbolic: false, ...tier,
      ...(own ? { featured: tier.featured === true, featured_label: tier.featured_label ?? null } : { featured: false, featured_label: null, benefits: OWN_BENEFITS }),
    }))
  const membershipSections = [true, false].flatMap((own) =>
    ['card', 'tiers', 'compare'].map((variant) => ({
      id: `Membership-${own ? 'own' : 'shared'}-${variant}`, type: 'Membership', band: 'plain', bleed: 'full', variant,
      copy: { kicker: 'Membership', heading: `Become a member (${own ? 'own lists' : 'one list'}, ${variant})`, body: 'Members choose our candidates.', benefitsHeading: 'What members get', note: 'Cancel any time.' },
      media: {}, links: [{ label: 'Join', target: { kind: 'surface', surface: 'join', path: '/join' }, url: '/join' }], options: {},
      data: { source: 'membership', items: membershipTiers(own) },
    })),
  )
  // The party template's own two Hero layouts, on one page: the A1 hero's words and photo in each.
  const ownHeroes = ['colonnade', 'two_inks'].map((variant) => ({ ...a1Sections[0], id: `Hero-${variant}`, variant, copy: { ...a1Sections[0].copy, imageAlt: 'County chapter chairs' } }))
  const boardPage = (id, slug, title, sections) => ({
    page: { ...ex.PageResponse.page, id, slug, title, url: `/${slug}`, is_home: false, meta: { title: null, description: null, image_url: null } },
    sections,
    areas: { top_banner: [], sidebar: [], above_footer: [] },
    legal,
  })

  return {
    legal,
    site,
    orgName: ex.SiteResponse.org_name,
    // The organization's own address (GET /site `org_url`): null, as on its home site; the convention-site checks set one.
    orgUrl: ex.SiteResponse.org_url ?? null,
    types,
    geo,
    // GET /events/:slug/convention: the contract's convention example as the
    // candidate forum's (its packages, add-on, program and sponsors); every
    // other event answers 404, so its page stays the RSVP page.
    events: { upcoming, calendar, types: eventTypes, live, conventions: { 'candidate-forum': { convention: { ...structuredClone(ex.EventConventionResponse.convention), id: 'evt_w1', slug: 'candidate-forum' } } } },
    shifts: fixtureShifts(),
    bills: fixtureBills(ex),
    menus: {
      primary: {
        ...ex.MenuResponse,
        items: [
          ...ex.MenuResponse.items,
          { id: 'nav_5', label: 'Endorsements', kind: 'page', target: { kind: 'page' }, url: '/endorsements', external: false, children: [] },
          { id: 'nav_6', label: 'Blog', kind: 'page', target: { kind: 'page' }, url: '/blog', external: false, children: [] },
        ],
      },
      footer: {
        menu: { key: 'footer' },
        items: [{ id: 'nav_f1', label: 'Privacy', kind: 'page', target: { kind: 'page', slug: 'privacy' }, url: '/privacy', external: false, children: [] }],
      },
    },
    pages: [
      ...ex.PagesResponse.pages,
      { id: 'lp_issues', slug: 'issues', title: 'Issues', url: '/issues', is_home: false, published_at: '2026-09-30T14:00:00.000Z', updated_at: '2026-10-01T09:12:00.000Z' },
      { id: 'lp_ks', slug: 'kitchen-sink', title: 'Kitchen sink', url: '/kitchen-sink', is_home: false, published_at: '2026-10-01T14:00:00.000Z', updated_at: '2026-10-01T14:00:00.000Z' },
      { id: 'lp_events', slug: 'events', title: 'Events', url: '/events', is_home: false, published_at: '2026-10-02T14:00:00.000Z', updated_at: '2026-10-02T14:00:00.000Z' },
      { id: 'lp_leadership', slug: 'leadership', title: 'Leadership', url: '/leadership', is_home: false, published_at: '2026-10-02T14:00:00.000Z', updated_at: '2026-10-02T14:00:00.000Z' },
      { id: 'lp_a1', slug: 'a1-home', title: 'A1 home', url: '/a1-home', is_home: false, published_at: '2026-10-02T14:00:00.000Z', updated_at: '2026-10-02T14:00:00.000Z' },
      // The party template's starter page `news`. On this organization, still
      // at /blog, it is a page of its own; at /news it is the list's intro
      // (newsBaseData).
      ...(TEMPLATE_NAME === 'astro-starter'
        ? [['lp_every', 'every-section', 'Every section'], ['lp_every_empty', 'every-section-empty', 'Every section, empty']].map(([id, slug, title]) => ({
            id, slug, title, url: `/${slug}`, is_home: false, published_at: '2026-10-02T14:00:00.000Z', updated_at: '2026-10-02T14:00:00.000Z',
          }))
        : []),
      ...Object.entries(STARTER_SECTION_PAGES).map(([slug, title]) => ({
        id: `lp_${slug}`, slug, title, url: `/${slug}`, is_home: false, published_at: '2026-12-29T14:00:00.000Z', updated_at: '2026-12-29T14:00:00.000Z',
      })),
      ...(MEMBERSHIP_PAGE ? [{ id: 'lp_membership', slug: 'membership-offers', title: 'Membership offers', url: '/membership-offers', is_home: false, published_at: '2026-12-29T14:00:00.000Z', updated_at: '2026-12-29T14:00:00.000Z' }] : []),
      ...(PARTY ? [{ id: 'lp_news', slug: 'news', title: 'News', url: '/news', is_home: false, published_at: '2026-10-02T14:00:00.000Z', updated_at: '2026-10-02T14:00:00.000Z' }] : []),
      ...(PARTY ? [{ id: 'lp_coverage', slug: 'coverage', title: 'Coverage', url: '/coverage', is_home: false, published_at: '2026-10-13T14:00:00.000Z', updated_at: '2026-10-13T14:00:00.000Z' }] : []),
      ...(PARTY ? [{ id: 'lp_heroes', slug: 'party-heroes', title: 'Party heroes', url: '/party-heroes', is_home: false, published_at: '2026-12-26T14:00:00.000Z', updated_at: '2026-12-26T14:00:00.000Z' }] : []),
      ...(PARTY ? [{ id: 'lp_unwired', slug: 'unwired', title: 'Unwired', url: '/unwired', is_home: false, published_at: '2026-10-13T14:00:00.000Z', updated_at: '2026-10-13T14:00:00.000Z' }] : []),
    ],
    page: (slug, headline) =>
      slug === 'home'
        ? { ...ex.PageResponse, sections: homeSections(headline), areas: homeAreas }
        : slug === 'news' && PARTY
          ? boardPage('lp_news', 'news', 'News', [
              {
                id: 'Hero-news', type: 'Hero', band: 'plain', bleed: 'full', variant: 'statement',
                copy: { kicker: 'News', headline: 'From the party', subheadline: 'Announcements and the occasional argument.' },
                media: {}, links: [], options: {},
              },
            ])
        : slug === 'coverage' && PARTY
          ? boardPage('lp_coverage', 'coverage', 'Coverage', coverageSections)
        : slug === 'party-heroes' && PARTY
          ? boardPage('lp_heroes', 'party-heroes', 'Party heroes', ownHeroes)
        : slug === 'unwired' && PARTY
          ? boardPage('lp_unwired', 'unwired', 'Unwired', unwiredSections)
        : slug === 'membership-offers' && MEMBERSHIP_PAGE
          ? boardPage('lp_membership', 'membership-offers', 'Membership offers', membershipSections)
        : slug === 'issues'
          ? {
              page: { ...ex.PageResponse.page, id: 'lp_issues', slug: 'issues', title: 'Issues', url: '/issues', is_home: false, meta: { title: null, description: 'What we will do.', image_url: null } },
              sections: issuesSections,
              areas: issuesAreas,
              legal,
            }
          : slug === 'kitchen-sink'
            ? {
                page: { ...ex.PageResponse.page, id: 'lp_ks', slug: 'kitchen-sink', title: 'Kitchen sink', url: '/kitchen-sink', is_home: false, meta: { title: null, description: null, image_url: null } },
                sections: kitchenSections,
                legal,
              }
            : slug === 'events'
              ? boardPage('lp_events', 'events', 'Events', eventsSections)
              : slug === 'leadership'
                ? boardPage('lp_leadership', 'leadership', 'Leadership', leadershipSections)
                : slug === 'a1-home'
                  ? { ...boardPage('lp_a1', 'a1-home', 'A1 home', a1Sections), areas: a1Areas }
                  : slug === 'every-section' && TEMPLATE_NAME === 'astro-starter'
                    ? boardPage('lp_every', slug, 'Every section', EVERY_SECTION)
                    : slug === 'every-section-empty' && TEMPLATE_NAME === 'astro-starter'
                      ? boardPage('lp_every_empty', slug, 'Every section, empty', everySectionEmpty())
                      : Object.hasOwn(STARTER_SECTION_PAGES, slug)
                        ? boardPage(`lp_${slug}`, slug, STARTER_SECTION_PAGES[slug], starterSections(slug))
                        : null,
    entryAreas,
    entries: { post: [postSummary, secondSummary], endorsement: [endorsementSummary, quarryRoadSummary], newsletter: [issueSummary], video: videoSummaries },
    pageSize: { endorsement: 1 },
    entry: { post: { [post.slug]: post, [secondPost.slug]: secondPost }, endorsement: { [endorsement.slug]: endorsement, [quarryRoad.slug]: quarryRoad }, newsletter: { [issue.slug]: issue } },
    terms: { tag: ex.TermsResponse },
    authors: ex.AuthorsResponse,
    author: { [ex.AuthorResponse.author.slug]: ex.AuthorResponse },
    redirects: ex.RedirectsResponse,
    sitemap: {
      urls: [
        ...ex.SitemapResponse.urls,
        { url: 'https://pinevalleyliberty.org/issues', kind: 'page', updated_at: '2026-10-01T09:12:00.000Z' },
        { url: 'https://pinevalleyliberty.org/endorsements', kind: 'type_index', updated_at: '2026-09-25T10:00:00.000Z' },
        { url: 'https://pinevalleyliberty.org/endorsements/maple-hollow-neighbors', kind: 'entry', updated_at: '2026-09-25T10:00:00.000Z' },
      ],
    },
    sections: { 'town-halls': ex.SectionsResponse },
    store: storeFixture(),
  }
}

/** The phases a convention's read answers in (the contract's EventPhase). */
const CONVENTION_PHASES = ['announced', 'on_sale', 'sold_out', 'during', 'after']
const UPLOADS = /https:\/\/api\.backgold\.com\/api\/(?:media-files|lp-assets|content-pages)\//g
// Geometry files in the fixture's sections live on api.backgold.com too; the fixture serves them itself.
const GEO_FILES = /https:\/\/api\.backgold\.com\/lp-runtime\//g
// A shift's sign-up frame lives on the api; the fixture serves a stand-in (shiftStubFrame).
const SHIFT_FRAMES = /https:\/\/api\.backgold\.com\/embed\/shift\//g
/**
 * The fixture's stand-in sign-up frame for a convention site
 * (conventionSignupAreas): served, and posted to, at the fixture's
 * /embed/convention-signup/. Every other sign-up frame keeps BackGold's address.
 */
const SIGNUP_FRAMES = /https:\/\/api\.backgold\.com\/embed\/convention-signup\//g

// ── The store (every template on the kit): GET /products, /products/live, /products/:slug, /collections/:slug ──
//
// Seven listings in four departments (and an empty one the rail leaves
// out), two collections, and the five island states board 06 draws: the
// tee in stock, the yard sign few left, the decal sold out, the beanie's
// price moved since the build (built at $25, live at $20), the cap's live
// read failing (503); the torch pin asks a per-unit engraving under a
// note, a once-per-order gift line and a chapter with a write-in. The tee
// names its maker and its live compare-at price ($30) is not the build's;
// the yard sign is picked up at the store, the beanie ships to a licensed
// dealer, the handbook ships nothing and is the one listing that is not a
// contribution. Photos are uploads the fixture serves. Apparel defines two
// filterable attributes, fit (a choice) and union printed (a boolean): the
// tee and the cap are unisex and union printed, the beanie fitted and not.
function storeFixture() {
  const photo = (id) => [{ url: `https://api.backgold.com/api/media-files/store/${id}.jpg` }]
  const term = (slug, label, categoryPage = true) => ({ taxonomy: 'department', slug, label, category_page: categoryPage })
  const summary = (row) => ({
    short_description: null,
    url: `https://pinevalleyliberty.org/store/${row.slug}`,
    buy_url: `https://secure.backgold.com/s/pine-valley/${row.slug}`,
    photos: photo(row.id),
    price_to_cents: row.price_from_cents,
    tags: [],
    collections: [],
    offering_kind: null,
    ships: true,
    counts_as_contribution: true,
    ...row,
  })
  const fallDrop = { slug: 'fall-drop', title: 'Fall drop' }
  const underTwenty = { slug: 'under-20', title: 'Under $20' }
  const products = [
    summary({ id: 'prd_tee', slug: 'pine-valley-tee', name: 'Pine Valley tee', short_description: 'Heavyweight cotton, printed in the county.', price_from_cents: 2500, availability: 'in_stock', department: [term('apparel', 'Apparel'), term('tees', 'Tees')], collections: [fallDrop], updated_at: '2026-10-29T16:40:00.000Z' }),
    summary({ id: 'prd_sign', slug: 'yard-sign', name: 'Yard sign, 18 × 24', short_description: 'Two-sided, with the stake.', price_from_cents: 1500, availability: 'low', department: [term('signs', 'Signs')], collections: [fallDrop, underTwenty], updated_at: '2026-10-28T12:00:00.000Z' }),
    summary({ id: 'prd_decal', slug: 'window-decal', name: 'Window decal', short_description: 'Clear vinyl, four inches across.', price_from_cents: 500, availability: 'out', department: [term('signs', 'Signs')], collections: [underTwenty], updated_at: '2026-10-27T12:00:00.000Z' }),
    summary({ id: 'prd_beanie', slug: 'knit-beanie', name: 'Knit beanie', short_description: 'Heavy rib knit, the torch on the cuff.', price_from_cents: 2500, availability: 'low', department: [term('apparel', 'Apparel')], collections: [fallDrop], updated_at: '2026-10-26T12:00:00.000Z' }),
    summary({ id: 'prd_cap', slug: 'chapter-cap', name: 'Chapter cap', short_description: 'Six-panel cotton, adjustable strap.', price_from_cents: 2500, availability: 'in_stock', department: [term('apparel', 'Apparel')], updated_at: '2026-10-25T12:00:00.000Z' }),
    summary({ id: 'prd_pin', slug: 'torch-pin', name: 'Engraved torch pin', short_description: 'Enamel, with your chapter on the back.', price_from_cents: 1000, availability: 'in_stock', department: [term('gifts', 'Gifts', false), term('accessories', 'Accessories')], collections: [underTwenty], updated_at: '2026-10-24T12:00:00.000Z' }),
    summary({ id: 'prd_book', slug: 'county-handbook', name: 'County chapter handbook', short_description: 'Instant download.', price_from_cents: 1000, availability: 'in_stock', department: [term('digital', 'Digital')], collections: [underTwenty], ships: false, counts_as_contribution: false, updated_at: '2026-10-23T12:00:00.000Z' }),
  ]
  const departments = [
    { id: 'trm_app', slug: 'apparel', label: 'Apparel', parent_id: null, position: 0, count: 3 },
    { id: 'trm_tee', slug: 'tees', label: 'Tees', parent_id: 'trm_app', position: 0, count: 1 },
    { id: 'trm_sgn', slug: 'signs', label: 'Signs', parent_id: null, position: 1, count: 2 },
    { id: 'trm_acc', slug: 'accessories', label: 'Accessories', parent_id: null, position: 2, count: 1 },
    { id: 'trm_dig', slug: 'digital', label: 'Digital', parent_id: null, position: 3, count: 1 },
    { id: 'trm_pos', slug: 'posters', label: 'Posters', parent_id: null, position: 4, count: 0 },
  ]
  const collection = (ref, intro, members, extra = {}) => ({
    id: `col_${ref.slug}`,
    slug: ref.slug,
    title: ref.title,
    intro,
    url: `https://pinevalleyliberty.org/collections/${ref.slug}`,
    cover: { url: `https://api.backgold.com/api/media-files/store/cover-${ref.slug}.jpg` },
    count: members.length,
    updated_at: '2026-10-29T16:40:00.000Z',
    ...extra,
  })
  const bySlug = (slug) => products.find((p) => p.slug === slug)
  // Fall drop as pinned: the beanie first, then the tee and the sign (a draft member is simply absent).
  const fallMembers = ['knit-beanie', 'pine-valley-tee', 'yard-sign'].map(bySlug)
  const underMembers = ['yard-sign', 'window-decal', 'torch-pin', 'county-handbook'].map(bySlug)
  const fall = collection(fallDrop, 'What the county chapters are wearing this fall.', fallMembers)
  const under = collection(underTwenty, 'Small things for the table and the car.', underMembers, { cover: null })
  const collections = [fall, under]
  const item = (id, name, price_cents, availability, extra = {}) => ({ id, name, sku: `PV-${id.toUpperCase()}`, upc: null, price_cents, compare_at_cents: null, availability, ...extra })
  const items = {
    prd_tee: [item('itm_tee_s', 'S', 2500, 'in_stock'), item('itm_tee_m', 'M', 2500, 'in_stock'), item('itm_tee_l', 'L', 2500, 'low', { upc: '012345678905' })],
    prd_sign: [item('itm_sign', 'Yard sign', 1500, 'low')],
    prd_decal: [item('itm_decal', 'Window decal', 500, 'out')],
    prd_beanie: [item('itm_beanie', 'One size', 2500, 'low', { compare_at_cents: 3000 })],
    prd_cap: [item('itm_cap', 'One size', 2500, 'in_stock')],
    prd_pin: [item('itm_pin', 'Enamel pin', 1000, 'in_stock')],
    prd_book: [item('itm_book', 'PDF', 1000, 'in_stock')],
  }
  const detail = (p) => ({
    ...p,
    description_html: `<p>${p.short_description} Made for the people who show up.</p>`,
    manufacturer: p.id === 'prd_tee' ? { name: 'Fenwick Print Co.' } : null,
    ship_to: p.id === 'prd_sign' ? 'store' : p.id === 'prd_beanie' ? 'third_party' : 'buyer',
    items: items[p.id],
    attributes:
      p.id === 'prd_tee'
        ? [
            { key: 'fabric', label: 'Fabric', kind: 'short_text', value: '100% cotton' },
            { key: 'fit', label: 'Fit', kind: 'choice', value: 'Unisex' },
            { key: 'colors', label: 'Colors', kind: 'choices', value: ['Navy', 'Gold'] },
            { key: 'union', label: 'Union printed', kind: 'boolean', value: true },
            { key: 'care', label: 'Care', kind: 'long_text', value: null },
          ]
        : [],
    seo: { title: p.name, description: p.short_description, image_url: p.photos[0]?.url ?? null },
    structured_data: { '@context': 'https://schema.org', '@type': 'Product', name: p.name },
    related: products.filter((o) => o.id !== p.id && o.collections.some((c) => p.collections.some((mine) => mine.slug === c.slug))).slice(0, 8),
  })
  const question = (q) => ({ required: false, options: null, placeholder: null, help: null, body: null, allow_other: false, ...q })
  const pinQuestions = [
    question({ label: 'About the engraving', type: 'note', body: 'We engrave each pin by hand.\n\nAllow a week before it ships.', scope: 'unit' }),
    question({ label: 'Engraving', type: 'text', required: true, placeholder: 'Up to 12 letters', scope: 'unit' }),
    question({ label: 'Gift message', type: 'textarea', help: 'Printed on the card in the box.', scope: 'order' }),
    question({ label: 'Chapter', type: 'select', options: ['Alder', 'Fenwick'], allow_other: true, scope: 'order' }),
  ]
  // GET /products/live: the beanie at $20 now; the cap's read fails, except for the starter, which asks for a page's listings in one read (its check fails one itself).
  const live = Object.fromEntries(
    products.map((p) => [
      p.id,
      p.id === 'prd_cap' && TEMPLATE_NAME !== 'astro-starter'
        ? 'fail'
        : {
            id: p.id,
            items: items[p.id].map((i) => ({
              id: i.id,
              price_cents: p.id === 'prd_beanie' ? 2000 : i.price_cents,
              compare_at_cents: p.id === 'prd_tee' ? 3000 : i.compare_at_cents,
              availability: i.availability,
            })),
            questions: p.id === 'prd_pin' ? pinQuestions : [],
          },
    ]),
  )
  const attrs = {
    prd_tee: { fit: 'Unisex', union: 'true' },
    prd_beanie: { fit: 'Fitted', union: 'false' },
    prd_cap: { fit: 'Unisex', union: 'true' },
  }
  const facetDefs = {
    trm_app: [
      { key: 'fit', label: 'Fit', kind: 'choice' },
      { key: 'union', label: 'Union printed', kind: 'boolean' },
    ],
  }
  return {
    products,
    departments,
    collections,
    attrs,
    facetDefs,
    detail: Object.fromEntries(products.map((p) => [p.slug, detail(p)])),
    collection: { 'fall-drop': fall, 'under-20': under },
    members: { 'fall-drop': fallMembers, 'under-20': underMembers },
    live,
  }
}

/** A stand-in for an uploaded image: a logo mark for the logo, a landscape for anything else. */
// ── The Map section's geometry, served at /lp-runtime/<sha-256>.json as the api serves it ──

/**
 * Geometry files the fixture serves, by the SHA-256 of their bytes (the
 * api's content address): a set of four made-up places (a large one, two
 * middling ones and a small one, so a framed map has somewhere to zoom) and
 * BackGold's Texas counties, the real set a party site draws.
 */
function geoFixtures() {
  const file = (json) => ({ json, hash: createHash('sha256').update(json).digest('hex') })
  const four = file(
    JSON.stringify({
      width: 600,
      height: 400,
      paths: {
        Alder: 'M0,0 L400,0 L400,400 L0,400 Z',
        Birch: 'M400,0 L600,0 L600,200 L400,200 Z',
        Cedar: 'M400,200 L460,200 L460,260 L400,260 Z',
        Dunmore: 'M460,200 L600,200 L600,400 L460,400 Z',
      },
      centroids: { Alder: [200, 200], Birch: [500, 100], Cedar: [430, 230], Dunmore: [530, 300] },
    }),
  )
  const texas = file(JSON.stringify(JSON.parse(readFileSync(join(ROOT, 'scripts/fixtures/tx-counties.json'), 'utf8'))))
  return { four, texas, byHash: new Map([four, texas].map((f) => [f.hash, f.json])) }
}

function placeholderImage(path) {
  if (path.includes('med_logo')) {
    return '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="56" viewBox="0 0 200 56"><rect width="56" height="56" rx="10" fill="#1b3a5c"/><path d="M14 40 L28 14 L42 40 Z" fill="#f4efe6"/><text x="66" y="35" font-family="system-ui,sans-serif" font-size="17" font-weight="700" fill="#1b3a5c">Pine Valley</text></svg>'
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfd9e3"/><stop offset="1" stop-color="#f4efe6"/></linearGradient></defs><rect width="1200" height="800" fill="url(#s)"/><path d="M0 560 L260 330 L430 470 L640 250 L900 520 L1200 360 L1200 800 L0 800 Z" fill="#1b3a5c" opacity=".85"/><path d="M0 660 L300 520 L620 640 L900 560 L1200 650 L1200 800 L0 800 Z" fill="#2f5a3a"/></svg>'
}

/** The fixture Content API; `blogBase` 'news' serves the organization at /news (newsBaseData). */
/**
 * The draft a valid preview link reads, as the api sends it: the home page
 * with its headline as the draft has it, plus a form and a petition the draft
 * added. Like the api's preview read (lib/content-api/context.ts
 * previewContext), the frames that show what the draft holds carry the token
 * (`?bg_preview=`): the form addressed by the page, and the sign-up framed by
 * its reusable section; the donate frame is addressed by its form and carries
 * none. The petition names no petition yet, so it has no embed.
 */
/**
 * What a read carrying the site preview token answers (the site as it
 * stands), or undefined to answer it as a live read: GET /site names the
 * draft convention the site is bound to (DRAFT_EVENT, not public, so the
 * live /site names none); the header menu links a draft page,
 * /pages/draft-notes, which only a preview reads; the bound site has no home
 * page of its own (null, a 404), so `/` is the convention's; and the draft
 * event and its convention read, with a draft session, exist only here.
 */
function sitePreviewAnswer(data, state, parts, url) {
  const draftPage = { id: 'lp_draft_notes', slug: 'draft-notes', title: 'Notes for delegates (draft)', url: '/draft-notes', is_home: false, published_at: null, updated_at: '2026-12-01T10:00:00.000Z', takes_donations: false }
  if (parts[0] === 'site' && parts.length === 1) {
    return { site: { ...data.site, name: 'Harlow County convention (draft)', event: { slug: DRAFT_EVENT } }, legal: data.legal, version: state.version, org_name: data.orgName, org_url: data.orgUrl ?? null }
  }
  if (parts[0] === 'menus' && parts[1] === 'primary') {
    const menu = data.menus.primary
    return { ...menu, items: [...menu.items, { id: 'nav_draft_notes', label: 'Notes for delegates', kind: 'page', target: { kind: 'page', page_id: draftPage.id, slug: draftPage.slug }, url: draftPage.url, external: false, header_button: false, shows_on: { rule: 'every_page' }, children: [] }] }
  }
  if (parts[0] === 'pages' && parts.length === 1) return { pages: [...data.pages.filter((p) => !p.is_home), draftPage] }
  // On the kit the bound site is a convention site, with no home page of its own: `/` is the convention's.
  if (parts[0] === 'pages' && parts[1] === 'home' && ON_KIT) return null
  if (parts[0] === 'pages' && parts[1] === draftPage.slug) {
    const base = data.page('home', '')
    return {
      page: { ...base.page, ...draftPage, meta: { title: null, description: 'Where to stay, what to bring and when credentials open.', image_url: null } },
      sections: [{ id: 'Hero-draft', type: 'Hero', band: 'plain', bleed: 'full', variant: 'statement', copy: { kicker: 'Delegates', headline: 'Notes for delegates', subheadline: 'A draft, not published yet.' }, media: {}, links: [{ label: 'See the program', target: { kind: 'page', slug: 'program' }, url: '/program' }], options: {} }],
      areas: { top_banner: [], sidebar: [], above_footer: [] },
      legal: data.legal,
    }
  }
  if (parts[0] === 'events' && parts[1] === DRAFT_EVENT && parts.length === 2) {
    const row = data.events.upcoming[0]
    const starts = new Date(Date.now() + 90 * 86_400_000)
    return {
      event: {
        ...row,
        id: 'evt_draft_convention',
        slug: DRAFT_EVENT,
        title: 'Harlow County convention (draft)',
        url: `https://events.example.org/${DRAFT_EVENT}`,
        starts_at: starts.toISOString(),
        ends_at: new Date(starts.getTime() + 2 * 86_400_000).toISOString(),
        description: '<p>Two days of the county party’s business, as it stands in the draft.</p>',
        venue: 'Harlow Civic Hall',
        address: '1 Civic Center Plaza, Harlow',
        image_url: null,
        lat: null,
        lng: null,
        directions_url: null,
        embed: { iframe: `https://secure.backgold.com/embed/e/pine-valley/${DRAFT_EVENT}`, script: 'https://secure.backgold.com/embed.js' },
      },
      areas: { top_banner: [], sidebar: [], above_footer: [] },
    }
  }
  if (parts[0] === 'events' && parts[1] === DRAFT_EVENT && parts[2] === 'convention' && parts.length === 3) {
    const convention = structuredClone(data.events.conventions['candidate-forum'].convention)
    const day = convention.program.days[0]
    if (day) day.sessions = [{ ...day.sessions[0], id: 'ess_draft', title: 'Draft session: the rules committee', description: null }, ...day.sessions]
    return { convention: { ...convention, id: 'evt_draft_convention', slug: DRAFT_EVENT, phase: 'on_sale' } }
  }
  return undefined
}

function previewDraft(page) {
  const tokened = (iframe) => `${iframe}${iframe.includes('?') ? '&' : '?'}bg_preview=${PREVIEW_TOKEN}`
  const areas = Object.fromEntries(
    Object.entries(page.areas).map(([key, items]) => [
      key,
      items.map((item) => ({
        ...item,
        sections: item.sections.map((sec) =>
          sec.embed?.iframe?.includes('/embed/signup/section/') ? { ...sec, embed: { ...sec.embed, iframe: tokened(sec.embed.iframe) } } : sec,
        ),
      })),
    ]),
  )
  return {
    ...page,
    sections: [
      ...page.sections,
      {
        id: 'FormBlock-draft', type: 'FormBlock', band: 'plain', bleed: 'full', variant: null,
        copy: { heading: 'Tell us where you stand' }, media: {}, links: [], options: {},
        embed: { iframe: tokened(`https://api.backgold.com/f/${page.page.id}/FormBlock-draft`), script: 'https://secure.backgold.com/embed.js' },
      },
      {
        id: 'Petition-draft', type: 'Petition', band: 'plain', bleed: 'full', variant: null,
        copy: { heading: 'Put every party on the ballot' }, media: {}, links: [], options: {},
      },
      // A type no template has a component for (checkEverySection).
      ...(TEMPLATE_NAME === 'astro-starter' ? [{ id: 'InventedType-draft', type: 'InventedType', band: 'plain', bleed: 'full', variant: null, copy: {}, media: {}, links: [], options: {} }] : []),
    ],
    areas,
  }
}

/**
 * What GET /live answers in each state: a past stream of the Libertarian
 * Leadership Academy's channel (a real id: YouTube's frame draws its own
 * answer for it, which for this video is that it plays only on YouTube),
 * live since 42 minutes before the run or scheduled three days after it;
 * null while the channel is off.
 */
const LIVE_VIDEO = 'J54IfAUoJdQ'
const LIVE_RUN_AT = Date.now()
function liveStream(status) {
  if (status !== 'live' && status !== 'upcoming') return null
  return {
    status,
    video_id: LIVE_VIDEO,
    url: `https://www.youtube.com/watch?v=${LIVE_VIDEO}`,
    embed_url: `https://www.youtube.com/embed/${LIVE_VIDEO}`,
    title: status === 'live' ? 'Live from the levy hearing' : 'Thursday night live: the levy vote',
    thumbnail_url: `https://i.ytimg.com/vi/${LIVE_VIDEO}/hqdefault.jpg`,
    scheduled_start_at: status === 'upcoming' ? new Date(LIVE_RUN_AT + 3 * 86400000).toISOString().replace(/T.*/, 'T23:30:00.000Z') : null,
    started_at: status === 'live' ? new Date(LIVE_RUN_AT - 42 * 60000).toISOString() : null,
    channel_title: 'Pine Valley Liberty',
  }
}

// ── What the api renders for BackGold's own template Worker ──────────────────

/** Two values of X-BackGold-Module-Version, as before and after a platform deploy. */
const MODULE_VERSIONS = ['0a1b2c3d4e5f6071', '18293a4b5c6d7e8f']
/** The section types that carry a module beside their frame; a Hero does when its capture is on. */
const MODULE_TYPES = ['FormBlock', 'PollBlock', 'SignupCapture']
const carriesModule = (section) => !!section.embed && (MODULE_TYPES.includes(section.type) || (section.type === 'Hero' && /\/embed\/signup\//.test(section.embed.iframe ?? '')))

/** A stand-in for what BackGold renders: its markup names the module and what drew it; its runtime is the fixture's own. */
const fixtureModule = (state, id, inner = '') => ({
  html: `<section data-e2e-module="${id}" data-e2e-drawn-by="${state.modules}">${inner}<p>${id}</p></section>`,
  css: '.bg-module[data-bg-look]{color:var(--bg-look-ink)}',
  runtime: { src: `${state.origin}/lp-runtime/runtime.js`, config: { portalOrigin: 'https://giving.backgold.com', inline: true } },
})

/** An answer as that Worker reads it: every section that carries a module has one, but a type `state.framedType` names, and none at all while `state.unrendered`. */
function withModules(value, state) {
  if (Array.isArray(value)) return value.map((item) => withModules(item, state))
  if (!value || typeof value !== 'object') return value
  const out = Object.fromEntries(Object.entries(value).map(([name, item]) => [name, withModules(item, state)]))
  if (typeof value.type === 'string' && typeof value.id === 'string' && carriesModule(value)) {
    out.module = state.unrendered || value.type === state.framedType ? null : fixtureModule(state, value.id)
  }
  return out
}

/** Each door state, by the last segment of its address: what its surface answers (GET /surfaces/…). */
function surfaceAnswer(state, parts, url) {
  const notice = (named, title, heading, body) => ({ state: named, title, module: null, notice: { heading, body } })
  const drawn = (named, title, id, inner = '') => ({ state: named, title, module: fixtureModule(state, id, `<h1>${title}</h1>${inner}`), notice: null })
  const [kind, token] = parts
  if (kind === 'run' && token === undefined) {
    return state.runClosed ? notice('closed', 'Run for office', 'Not taking applications right now', 'Check back later.') : drawn('open', 'Run for office with Pine Valley', 'run-door', '<form method="post"><input name="first_name"></form>')
  }
  if (kind === 'run') {
    if (token === 'open') return drawn('open', 'Candidate application', 'application', '<form method="post"><input name="why"></form>')
    if (token === 'submitted') return notice('submitted', 'Your application', 'We already have your application', 'Reply to the email we sent you.')
    // An application only the api's own page can draw (a gated form).
    if (token === 'gated') return undefined
    return notice('invalid', 'Page not found', 'Page not found', 'This page may have moved.')
  }
  if (kind === 'policy') {
    const title = { privacy: 'Privacy Policy', 'sms-terms': 'SMS Terms &amp; Conditions' }[token]
    return title && { title: title.replace('&amp;', '&'), html: `<h1>${title}</h1><p class="org">Pine Valley Liberty</p><h2>Who we are</h2><p>The words of ${token}.</p>` }
  }
  if (kind === 'complete-info') {
    if (token === 'open') return drawn('open', 'Two details for your gift', 'complete-info', '<form method="post" action="/complete-info/open"><input name="employer"></form>')
    if (token === 'done') return notice('done', 'Thank you. Those details are on your gift.', 'Thank you.', 'Those details are on your gift.')
    return notice('inactive', 'Link inactive', 'Link inactive', 'This link is no longer active.')
  }
  if (kind === 'volunteer-cancel') {
    if (token === 'open') return drawn('open', 'Cancel your spot?', 'cancel-open', '<form method="post" action="/volunteer/cancel/open"><button>Cancel my spot</button></form>')
    if (token === 'canceled') return drawn('cancelled', url.searchParams.get('done') === '1' ? 'You are off the list' : 'This spot is already canceled', 'cancel-canceled')
    if (token === 'closed') return drawn('closed', 'This shift is no longer taking changes', 'cancel-closed')
    return drawn('invalid', 'This link does not open a signup', 'cancel-invalid')
  }
  return undefined
}

/** `modules`: what draws the modules of a first-party reader's answers (MODULE_VERSIONS); without it no answer carries one, as an api older than them. */
function startFixture(examples, kitchenSections, blogBase = 'blog', { academy = false, modules = null } = {}) {
  const plain = fixtureData(examples, kitchenSections)
  const based = blogBase === 'news' ? newsBaseData(plain, examples) : plain
  // `academy`: the organization is an academy on the academy template's starter (withAcademy).
  const data = academy ? withAcademy(based, examples) : withStarterCourses(withBusiness(withNonprofit(withCandidate(based, examples), examples), examples))
  const courses = data.courses ?? ACADEMY_COURSES
  // `progress`: what the lesson pages saved, as the api took it; `done`, the lessons it marked finished.
  // `live`: the organization's YouTube stream as GET /live answers it (liveStream), `live`, `upcoming` or `off`.
  const state = { version: 184, headline: 'Keep more of what you earn.', requests: new Map(), seen: [], total: 0, origin: '', progress: [], done: new Set(), live: LIVE_AT_START, billsPublished: 'all', billsPage: 25, failing: null, billsFollow: 'published', billsCheck: 'off', challenge: 'pass', challenges: [], modules, framedType: null, unrendered: false, runClosed: false, cards: true, ownDoor: null }
  // The candidate forum's convention as the contract's example draws it, for /__convention?shape=full.
  state.conventionExample = structuredClone(data.events?.conventions?.['candidate-forum']?.convention ?? null)
  const MOUNT = '/api/content/v1'
  // The Content API answers every origin itself (a browser on the site reads
  // GET /events/live with the publishable key), as the api's contentApiCors does.
  const CORS = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, If-None-Match, Content-Type',
    'Access-Control-Expose-Headers': 'ETag, X-Content-Version',
    'Access-Control-Max-Age': '86400',
  }

  // A POST's body is read whole before it is answered (the visitor's code, a lesson's progress).
  const server = createServer((req, res) => {
    if (req.method !== 'POST') return answer(req, res, '')
    let raw = ''
    req.setEncoding('utf8')
    req.on('data', (chunk) => (raw += chunk))
    req.on('end', () => answer(req, res, raw))
  })
  const answer = (req, res, rawBody) => {
    const url = new URL(req.url, 'http://fixture')
    const path = url.pathname.startsWith(MOUNT) ? url.pathname.slice(MOUNT.length) : null
    // The stream is read once a minute whatever the page (GET /live, outside
    // the content version), so the request counts the caching checks read are
    // of everything else.
    if (path !== '/live') state.total++
    state.requests.set(url.pathname, (state.requests.get(url.pathname) ?? 0) + 1)
    const etag = `"v${state.version}"`
    const headers = { 'Content-Type': 'application/json', 'X-Content-Version': String(state.version), ETag: etag, ...CORS }
    const send = (status, body, extra = {}) => {
      res.writeHead(status, { ...headers, ...extra })
      // Uploaded files in the examples live on api.backgold.com; the fixture serves stand-ins.
      res.end(body === undefined ? undefined : JSON.stringify(body).replace(UPLOADS, `${state.origin}/media/`).replace(GEO_FILES, `${state.origin}/lp-runtime/`).replace(SHIFT_FRAMES, `${state.origin}/embed/shift/`).replace(SIGNUP_FRAMES, `${state.origin}/embed/convention-signup/`).replace(BUSINESS_FRAMES, `${state.origin}/embed/business/`))
    }
    // --serve: after editing and rebuilding the copy, POST here and then to the
    // Worker's /api/backgold/revalidate so the edge cache moves to a new version.
    if (url.pathname === '/__bump' && req.method === 'POST') {
      state.version++
      res.writeHead(204)
      return res.end()
    }
    // The published bills GET /bills lists, for the checks and --serve:
    // `published=none` (an organization with Bills and nothing published:
    // the list is empty under its legislature's name, and every bill's page
    // a 404), `off` (an organization without Bills: the list is empty and
    // names no legislature, as the api answers one) or `all` (the contract's
    // two again), and `page=<n>`, how many bills a page of the list holds (1
    // pages the two), and `follow=every` (every published bill's answer
    // carries the follow form of the one the contract's example has it on,
    // so SB 12 can be followed with no module beside it) or `published` (as
    // the examples have it), and `check=on` (a follow form's answer names
    // the bot check, its page the stand-in at /embed/challenge here) or
    // `off` (the api runs no check: `turnstile` is null). The reads are
    // versioned, so bump and revalidate after.
    if (url.pathname === '/__bills' && req.method === 'POST') {
      const published = url.searchParams.get('published')
      const follow = url.searchParams.get('follow')
      const checked = url.searchParams.get('check')
      const page = Number(url.searchParams.get('page') ?? state.billsPage)
      if ((published && !['none', 'off', 'all'].includes(published)) || (follow && !['every', 'published'].includes(follow)) || (checked && !['on', 'off'].includes(checked)) || !Number.isInteger(page) || page < 1) return send(400, { error: 'Unknown published, follow, check or page', code: 'BAD_CONTROL' })
      if (published) state.billsPublished = published
      if (follow) state.billsFollow = follow
      if (checked) state.billsCheck = checked
      state.billsPage = page
      res.writeHead(204)
      return res.end()
    }
    // What the stand-in check page does when it is framed: `pass` (a token at
    // once, with no height), `click` (it shows, 65px tall, and gives no
    // token: a visitor who has not answered it) or `error` (the check failed).
    // The page is never stored, so the next page load frames it anew.
    if (url.pathname === '/__challenge' && req.method === 'POST' && ['pass', 'click', 'error'].includes(url.searchParams.get('mode'))) {
      state.challenge = url.searchParams.get('mode')
      res.writeHead(204)
      return res.end()
    }
    // --serve: the stream's state (live, upcoming, off); the Worker holds its last answer a minute, or until its revalidate.
    if (url.pathname === '/__live' && req.method === 'POST' && ['live', 'upcoming', 'off'].includes(url.searchParams.get('state'))) {
      state.live = url.searchParams.get('state')
      res.writeHead(204)
      return res.end()
    }
    // The candidate forum's convention read, for the checks and --serve, from
    // the next request (the read is never stored): `phase` (announced,
    // on_sale, sold_out, during, after; the day sales open while it is
    // announced), `shape` (`thin`: one package, no program and no sponsors,
    // board V9's county convention; `full`: the contract's example again;
    // `announced`: the example before sales with no day they open, every
    // package closed). `signup=on` gives the event's areas an email sign-up
    // Above the footer (its frame the fixture's stand-in, /embed/convention-signup/),
    // `signup=off` takes it away; the event's read is versioned, so bump and
    // revalidate after.
    if (url.pathname === '/__convention' && req.method === 'POST') {
      const phase = url.searchParams.get('phase')
      const shape = url.searchParams.get('shape')
      const signup = url.searchParams.get('signup')
      if ((phase && !CONVENTION_PHASES.includes(phase)) || (shape && !['thin', 'full', 'announced'].includes(shape)) || (signup && !['on', 'off'].includes(signup))) return send(400, { error: 'Unknown phase or shape', code: 'BAD_CONTROL' })
      if (signup) data.events.areas = signup === 'on' ? { 'candidate-forum': conventionSignupAreas() } : {}
      const held = data.events.conventions['candidate-forum']
      if (shape) {
        const full = { ...structuredClone(state.conventionExample), phase: held.convention.phase, sales_open_at: held.convention.sales_open_at }
        held.convention =
          shape === 'full'
            ? full
            : shape === 'announced'
              ? { ...full, phase: 'announced', sales_open_at: null, offer: { ...full.offer, packages: full.offer.packages.map((p) => ({ ...p, state: 'closed', opens_at: null })) } }
              : { ...full, offer: { ...full.offer, packages: full.offer.packages.slice(0, 1), addons: [] }, program: { days: [], rooms: [], tracks: [], speakers: [] }, sponsors: { tiers: [], sponsorships: [], sponsorships_open: false } }
      }
      if (phase) {
        held.convention.phase = phase
        held.convention.sales_open_at = phase === 'announced' ? '2026-08-01T15:00:00.000Z' : null
      }
      res.writeHead(204)
      return res.end()
    }
    // A convention site, for the checks and --serve: `slug` binds the site to
    // that event (`site.event` on GET /site; empty, unbound again) and, while
    // it is bound, the site is named for the convention and has no home page
    // of its own (as a site made as a convention site is), so `/` is the
    // convention's. The answers are
    // versioned: bump the content version after (POST /__bump, then the
    // Worker's revalidate).
    // A convention site's pages made of convention sections, for the checks
    // and --serve: `pages=on` publishes them (conventionSectionPages: `/`,
    // `/program` and `/register`) while the site is bound, `pages=only` the
    // same with the home made only of convention sections, `pages=off` takes
    // them down. Versioned: bump the content version after.
    if (url.pathname === '/__convention-pages' && req.method === 'POST') {
      const pages = url.searchParams.get('pages')
      if (!['on', 'only', 'off'].includes(pages)) return send(400, { error: 'pages is on, only or off', code: 'BAD_CONTROL' })
      state.conventionPages = pages === 'off' ? null : conventionSectionPages(pages === 'only')
      res.writeHead(204)
      return res.end()
    }
    if (url.pathname === '/__site-event' && req.method === 'POST' && url.searchParams.has('slug')) {
      const slug = url.searchParams.get('slug')
      data.site.event = slug ? { slug } : null
      state.siteName ??= data.site.name
      data.site.name = slug ? 'Harlow County candidate forum' : state.siteName
      res.writeHead(204)
      return res.end()
    }
    if (url.pathname.startsWith('/media/') && url.pathname.endsWith('.mp4')) {
      // A lesson's file or one of its copies (`?size=`): no video to play here, so nothing at all.
      res.writeHead(204, { 'Cache-Control': 'no-store' })
      return res.end()
    }
    if (url.pathname.startsWith('/media/')) {
      res.writeHead(200, { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'no-store' })
      return res.end(placeholderImage(url.pathname))
    }
    // The modules' runtime: it says how often it ran.
    if (url.pathname === '/lp-runtime/runtime.js') {
      res.writeHead(200, { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-store' })
      return res.end('window.__e2eRuntime = (window.__e2eRuntime ?? 0) + 1')
    }
    // A geometry file by its hash, immutable as the api serves it; any other hash is a 404.
    const geoHash = /^\/lp-runtime\/([0-9a-f]{64})\.json$/.exec(url.pathname)?.[1]
    if (geoHash) {
      const json = data.geo.byHash.get(geoHash)
      res.writeHead(json ? 200 : 404, { 'Content-Type': 'application/json', 'Cache-Control': json ? 'public, max-age=31536000, immutable' : 'no-store' })
      return res.end(json ?? JSON.stringify({ error: 'Not found', code: 'NOT_FOUND' }))
    }
    const auth = req.headers.authorization ?? ''
    const key = auth.startsWith('Bearer ') ? auth.slice(7) : ''
    // The sign-up frame's stand-in: a form that posts back here; each post is kept in `state.signups`.
    if (url.pathname.startsWith('/embed/convention-signup/')) {
      if (req.method === 'POST') {
        state.signups = [...(state.signups ?? []), { path: url.pathname, body: rawBody }]
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
        return res.end('<!doctype html><p>Thanks.</p>')
      }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
      return res.end(`<!doctype html><form method="post" action="${url.pathname}"><label>Email <input name="email" type="email" required></label><button>Sign up</button></form>`)
    }
    if (url.pathname.startsWith('/embed/shift/')) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
      return res.end(shiftStubFrame(url.search))
    }
    if (BUSINESS && url.pathname.startsWith('/embed/business/')) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
      return res.end(businessStubFrame(url.pathname.split('/').pop(), url.search))
    }
    // The bot check's page (GET /embed/challenge): as the api's, it takes an
    // action it knows, a theme and the framing page's exact origin, and
    // refuses anything else. Each ask is kept in `state.challenges`.
    if (url.pathname === '/embed/challenge' && req.method === 'GET') {
      const embedder = url.searchParams.get('origin') ?? ''
      let ok = url.searchParams.get('action') === 'bill_follow' && ['light', 'dark'].includes(url.searchParams.get('theme'))
      try {
        ok = ok && new URL(embedder).origin === embedder
      } catch {
        ok = false
      }
      state.challenges.push({ search: url.search, ok })
      res.writeHead(ok ? 200 : 400, { 'Content-Type': ok ? 'text/html; charset=utf-8' : 'text/plain', 'Cache-Control': 'no-store' })
      return res.end(ok ? challengeStubFrame(embedder, state.challenge) : 'Invalid challenge parameters')
    }
    // ── petition-drive (begin) ──
    if ((PETITION_DRIVE || UNLABELED) && url.pathname.startsWith('/embed/petition/')) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
      return res.end(petitionStubFrame(url.search))
    }
    if (PETITION_DRIVE && url.pathname.startsWith('/embed/movement-ticker/')) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
      return res.end(tickerStubFrame(url.search))
    }
    if (PETITION_DRIVE && url.pathname.startsWith('/picture/')) {
      const height = url.pathname.includes('story') ? 1920 : 1080
      res.writeHead(200, { 'Content-Type': 'image/svg+xml' })
      return res.end(`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="${height}"><rect width="1080" height="${height}" fill="#0e1012"/><text x="80" y="${height - 160}" fill="#fff" font-family="sans-serif" font-size="72">3,413 have signed</text></svg>`)
    }
    // ── petition-drive (end) ──
    if (path === null) {
      res.writeHead(404, { 'Content-Type': 'application/json' })
      return res.end(JSON.stringify({ error: 'Not found', code: 'NOT_FOUND' }))
    }
    if (req.method === 'OPTIONS') {
      res.writeHead(204, CORS)
      return res.end()
    }
    state.seen.push({ path, search: url.search, key, preview: req.headers['x-backgold-preview'] ?? null })
    if (key !== SITE_KEY && key !== SECRET_KEY) return send(401, { error: 'Unauthorized', code: 'UNAUTHORIZED' })

    const parts = path.split('/').filter(Boolean).map(decodeURIComponent)
    const missing = () => send(404, { error: 'Not found', code: 'NOT_FOUND' })
    // `failing`, set by a check: the reads the api cannot answer for now.
    if (state.failing?.(path, url.searchParams)) return send(503, { error: 'Try again', code: 'UNAVAILABLE' })
    // A read with the site preview token: the fixture's drafts (sitePreviewAnswer); any other read the live answers.
    if (req.headers['x-backgold-preview'] === SITE_PREVIEW_TOKEN && key === SECRET_KEY) {
      const draft = sitePreviewAnswer(data, state, parts, url)
      if (draft !== undefined) return draft === null ? missing() : send(200, draft, { 'Cache-Control': 'private, no-store', ETag: '' })
    }

    // The visitor (0547): the X-BackGold-Visitor header names them; an answer for one is private.
    const visitorHeader = req.headers['x-backgold-visitor']
    const visitor = visitorHeader === ACADEMY_TOKEN ? ACADEMY_VISITOR : null
    const PRIVATE = { 'Cache-Control': 'private, no-store' }
    const firstParty = req.headers['x-backgold-site'] !== undefined
    // BackGold's own template Worker: every answer names what draws the
    // modules, the ETag of one that can carry them too, and one missing a
    // module that did not render is not to be kept.
    const template = firstParty && state.modules !== null
    if (template) headers['X-BackGold-Module-Version'] = state.modules
    const holdsModules = template && ((parts[0] === 'pages' && parts.length === 2) || ['areas', 'entries', 'events', 'courses', 'sections', 'products', 'collections'].includes(parts[0]))
    if (holdsModules) headers.ETag = `"v${state.version}.m${state.modules}"`
    const jsonBody = () => {
      try {
        return JSON.parse(rawBody || '{}')
      } catch {
        return {}
      }
    }
    if (parts[0] === 'visitor') {
      if (parts[1] === 'exchange' && parts.length === 2 && req.method === 'POST') {
        // As the api: a first-party request (the stand-in api Worker forwards
        // X-BackGold-Site) or a secret key; a key request carrying a header
        // only a browser sends (Origin, Sec-Fetch-Site, Sec-Fetch-Dest) is
        // refused before the code is read. Sec-Fetch-Mode alone passes:
        // Node's fetch adds it to every request.
        if (!firstParty) {
          if (key !== SECRET_KEY) return send(403, { error: "Redeem a sign-in code with the site's secret key", code: 'SECRET_KEY_REQUIRED' }, PRIVATE)
          if (req.headers.origin !== undefined || req.headers['sec-fetch-site'] !== undefined || req.headers['sec-fetch-dest'] !== undefined) {
            return send(403, { error: 'Redeem the code from your server, never from a browser', code: 'SERVER_ONLY' }, PRIVATE)
          }
        }
        return jsonBody().code === ACADEMY_CODE
          ? send(200, { token: ACADEMY_TOKEN, expires_at: new Date(Date.now() + 3600000).toISOString(), visitor: ACADEMY_VISITOR }, PRIVATE)
          : send(400, { error: 'That sign-in link has expired', code: 'INVALID_CODE' }, PRIVATE)
      }
      if (parts.length === 1 && req.method === 'GET') return send(200, { visitor }, PRIVATE)
      if (parts.length === 1 && req.method === 'DELETE') {
        res.writeHead(204, { ...headers, ...PRIVATE })
        return res.end()
      }
      return missing()
    }
    if (parts[0] === 'courses' && parts[3] === 'progress' && parts.length === 4 && req.method === 'POST') {
      if (!visitor) return send(401, { error: 'Sign in to save your place.', code: 'VISITOR_REQUIRED' }, PRIVATE)
      const course = courses.find((c) => c.slug === parts[1])
      if (!course || !course.lessons.some((l) => l.slug === parts[2])) return missing()
      const saved = jsonBody()
      state.progress.push({ course: parts[1], lesson: parts[2], ...saved })
      if (saved.completed === true) state.done.add(`${parts[1]}/${parts[2]}`)
      if (saved.completed === false) state.done.delete(`${parts[1]}/${parts[2]}`)
      const after = courseFor(course, visitor, state.done)
      const row = after.lessons.find((l) => l.slug === parts[2])
      return send(200, { progress: { completed: row.completed, completed_at: row.completed_at, position_seconds: saved.position_seconds ?? null }, course: after.progress }, PRIVATE)
    }

    // GET /events/live?ids=: the counts, outside the content version.
    if (parts[0] === 'events' && parts[1] === 'live' && parts.length === 2) {
      const ids = (url.searchParams.get('ids') ?? '').split(',').filter(Boolean)
      if (ids.length === 0 || ids.length > 50) return send(400, { error: 'ids names 1 to 50 events', code: 'BAD_IDS' })
      const events = ids.filter((id) => Object.hasOwn(data.events.live, id)).map((id) => ({ id, ...data.events.live[id] }))
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=30', ...CORS })
      return res.end(JSON.stringify({ events }))
    }

    // GET /events/:slug/convention: outside the content version, never stored.
    if (parts[0] === 'events' && parts[2] === 'convention' && parts.length === 3) {
      const convention = data.events.conventions?.[parts[1]]
      if (!convention) return missing()
      if (convention === 'fail') return send(503, { error: 'Try again', code: 'UNAVAILABLE' })
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...CORS })
      // The example's speaker portrait sits under /lp-assets/ on api.backgold.com: the fixture's stand-in too.
      return res.end(JSON.stringify(convention).replace(UPLOADS, `${state.origin}/media/`).replace(/https:\/\/api\.backgold\.com\/lp-assets\//g, `${state.origin}/media/`))
    }

    // GET /products/live?ids=: price, availability and questions now, outside the content version; the cap's read fails.
    if (parts[0] === 'products' && parts[1] === 'live' && parts.length === 2 && data.store) {
      const ids = (url.searchParams.get('ids') ?? '').split(',').filter(Boolean)
      if (ids.length === 0 || ids.length > 50) return send(400, { error: 'ids names 1 to 50 listings', code: 'BAD_IDS' })
      if (ids.some((id) => data.store.live[id] === 'fail')) return send(503, { error: 'Try again', code: 'UNAVAILABLE' })
      const products = ids.filter((id) => data.store.live[id]).map((id) => data.store.live[id])
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=30', ...CORS })
      return res.end(JSON.stringify({ products }).replace(UPLOADS, `${state.origin}/media/`))
    }

    // GET /live: the organization's YouTube stream in the run's state, outside the content version.
    if (parts[0] === 'live' && parts.length === 1) {
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=60', ...CORS })
      return res.end(JSON.stringify({ live: liveStream(state.live) }))
    }

    // GET /shifts/live?ids=: a volunteer shift's counts and state, outside the content version (an organization with a shift feed only).
    if (parts[0] === 'shifts' && parts[1] === 'live' && parts.length === 2 && data.shifts) {
      const ids = (url.searchParams.get('ids') ?? '').split(',').filter(Boolean)
      if (ids.length === 0 || ids.length > 50) return send(400, { error: 'ids names 1 to 50 shifts', code: 'BAD_IDS' })
      const shifts = data.shifts.filter((x) => ids.includes(x.id)).map(({ id, signed_up, waitlisted, state }) => ({ id, signed_up, waitlisted, state }))
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=30', ...CORS })
      return res.end(JSON.stringify({ shifts }))
    }

    if (parts[0] === 'preview' && parts[1] === SITE_PREVIEW_TOKEN) {
      if (key !== SECRET_KEY) return send(403, { error: 'Preview needs a secret site key', code: 'SECRET_KEY_REQUIRED' })
      return send(200, { kind: 'site', site: sitePreviewAnswer(data, state, ['site'], url) }, { 'Cache-Control': 'private, no-store' })
    }
    if (parts[0] === 'preview') {
      if (key !== SECRET_KEY) return send(403, { error: 'Preview needs a secret site key', code: 'SECRET_KEY_REQUIRED' })
      if (data.courses && parts[1] === COURSE_PREVIEW_TOKEN) return send(200, courseDraft(courses[0], data.entryAreas), { 'Cache-Control': 'private, no-store' })
      if (parts[1] !== PREVIEW_TOKEN) return send(400, { error: 'Bad preview token', code: 'BAD_PREVIEW_TOKEN' })
      const draft = previewDraft(data.page('home', 'A draft headline, not yet published'))
      return send(200, draft, { 'Cache-Control': 'private, no-store' })
    }
    if (template && parts[0] === 'surfaces') {
      const surface = surfaceAnswer(state, parts.slice(1), url)
      return surface ? send(200, surface, { ...PRIVATE, ETag: '' }) : missing()
    }
    if (req.headers['if-none-match'] === headers.ETag && !visitor) return send(304)

    let body
    switch (parts[0]) {
      case 'site':
        body = { site: data.site, legal: data.legal, version: state.version, org_name: data.orgName, org_url: data.orgUrl ?? null }
        if (template) body.analytics = { provider: 'posthog', key: 'phc_e2eProjectToken0001', ingest: `${state.origin}/ingest`, group: { organization: 'org_e2e' }, site_domain_id: 'cd_e2e', environment: 'test' }
        break
      case 'menus':
        body = data.menus[parts[1]]
        break
      case 'pages': {
        // A convention site (/__site-event) has no home page of its own,
        // unless the organization made its pages of convention sections
        // (/__convention-pages): then `/`, `/program` and `/register` are
        // those pages.
        const made = data.site.event ? state.conventionPages : null
        if (parts[1] === undefined) {
          const own = data.site.event ? data.pages.filter((p) => !p.is_home && !(made && p.slug in made)) : data.pages
          body = { pages: made ? [...own, ...Object.keys(made).map((slug) => madePage(examples, data, slug, made[slug]).summary)] : own }
          // The organization's own page at a door's address.
          if (state.ownDoor) body.pages = [...own, { ...own.find((p) => p.slug === 'issues'), id: 'lp_own_door', url: state.ownDoor }]
          break
        }
        if (made?.[parts[1]]) {
          body = madePage(examples, data, parts[1], made[parts[1]]).response
          break
        }
        if (data.site.event && parts[1] === 'home') break
        body = data.page(parts[1], state.headline)
        break
      }
        break
      case 'sections':
        body = data.sections[parts[1]]
        break
      case 'types':
        body = { types: data.types }
        break
      case 'entries': {
        const list = data.entries[parts[1]]
        if (!list) break
        if (parts[1] === 'post' && parts[2] === GATED_SLUG && parts.length === 3) {
          const base = Object.values(data.entry.post)[0]
          const lock = visitor ? null : { reason: 'signed_in', tag_label: null, org_name: data.orgName ?? 'Example Org' }
          const entry = { ...base, id: 'ci_gated', slug: GATED_SLUG, title: 'The members briefing', url: `/blog/${GATED_SLUG}`, access: 'signed_in', locked: !visitor, lock, media_url: null, body: { markdown: visitor ? GATED_BODY : '' }, fields: visitor ? base.fields : {} }
          if (visitor) Object.assign(headers, PRIVATE)
          body = { entry, areas: data.entryAreas }
          break
        }
        if (parts[2] !== undefined) {
          const entry = data.entry[parts[1]]?.[parts[2]]
          body = entry ? { entry, areas: data.entryAreas } : undefined
          break
        }
        // ?q= (2 to 80 characters): title and summary, at most 20, no later page.
        const q = url.searchParams.get('q')
        if (q !== null) {
          if (Array.from(q).length < 2 || Array.from(q).length > 80) return send(400, { error: 'q is 2 to 80 characters', code: 'BAD_QUERY' })
          const needle = q.toLowerCase()
          const found = list
            .filter((e) => `${e.title} ${e.summary ?? ''}`.toLowerCase().includes(needle))
            .sort((a, b) => (`${a.publish_at}|${a.id}` < `${b.publish_at}|${b.id}` ? 1 : -1))
          body = { entries: found.slice(0, 20), next_cursor: null }
          break
        }
        // Newest first by (publish_at, id), keyset-paged as the api pages:
        // the cursor is base64url of `<publish_at>|<id>` of the last entry shown.
        const term = url.searchParams.get('term')
        const limit = Math.min(Number(url.searchParams.get('limit') ?? 20), data.pageSize[parts[1]] ?? Infinity)
        const rawCursor = url.searchParams.get('cursor')
        const after = rawCursor ? /^([^|]+)\|([^|]+)$/.exec(Buffer.from(rawCursor, 'base64url').toString('utf8')) : null
        if (rawCursor && (!after || Number.isNaN(Date.parse(after[1])))) return send(400, { error: 'cursor is not one this API returned', code: 'BAD_CURSOR' })
        const key = (e) => `${e.publish_at}|${e.id}`
        const matching = list
          .filter((e) => !term || e.terms.some((t) => t.slug === term))
          .sort((a, b) => (key(a) < key(b) ? 1 : -1))
          .filter((e) => !after || key(e) < `${after[1]}|${after[2]}`)
        const shown = matching.slice(0, limit)
        const last = shown[shown.length - 1]
        body = { entries: shown, next_cursor: matching.length > limit ? Buffer.from(key(last)).toString('base64url') : null, ...(data.listAreas ? { areas: data.listAreas } : {}) }
        break
      }
      case 'courses': {
        // GET /courses, /courses/:slug and /courses/:slug/:lesson, as the
        // reader reads them: the visitor's own answer (courseFor) is private.
        if (visitor) Object.assign(headers, PRIVATE)
        if (parts.length === 1) {
          body = { courses: courses.map((c) => courseSummary(courseFor(c, visitor, state.done))), next_cursor: null, areas: data.entryAreas }
          break
        }
        const found = courses.find((c) => c.slug === parts[1])
        if (!found || parts.length > 3) break
        const course = courseFor(found, visitor, state.done)
        // The starter's courses carry their materials, empty while locked.
        if (course.locked && course.materials) course.materials = []
        if (parts.length === 2) {
          body = { course, areas: data.entryAreas }
          break
        }
        const at = course.lessons.findIndex((l) => l.slug === parts[2])
        if (at === -1) break
        const row = course.lessons[at]
        const near = (l) => (l ? { slug: l.slug, title: l.title, url: l.url } : null)
        body = {
          lesson: {
            // The free lesson's copies are ready; an open signed-in lesson's are not yet, so it plays the original.
            id: row.id, slug: row.slug, type: 'video', title: row.title, summary: null, url: data.courses ? `/videos/${row.slug}` : row.url, hero: null, media_url: row.locked ? null : (found.imported ?? lessonMedia(row.slug)),
            renditions: !row.locked && row.access === 'public' && !found.imported ? lessonRenditions(row.slug) : null,
            publish_at: course.publish_at, updated_at: course.updated_at, terms: [], authors: [], access: row.access, locked: row.locked,
            lock: row.lock, duration_seconds: row.duration_seconds, body: { markdown: row.locked ? '' : 'Where each dollar of the levy lands.' }, fields: {},
          },
          ...(data.courses ? { materials: row.locked ? [] : (found.handouts ?? []) } : {}),
          course,
          previous: near(course.lessons[at - 1]),
          next: near(course.lessons[at + 1]),
          areas: data.entryAreas,
        }
        break
      }
      case 'bills': {
        // GET /bills: the published bills, newest action first, a page of
        // `limit` (never more than /__bills?page=), the cursor the api's own
        // shape: base64url of the last bill shown as JSON `[<latest action>,
        // <its key>]`, and an unreadable one the first page. GET /bills/:slug:
        // one of them; any other slug, and every slug while nothing is
        // published, is a 404.
        const published = state.billsPublished === 'all' ? data.bills.list.bills : []
        if (parts.length === 2) {
          const found = state.billsPublished === 'all' ? data.bills.bySlug[parts[1]] : undefined
          if (!found) return missing()
          const open = Object.values(data.bills.bySlug).map((b) => b.bill.follow).find(Boolean) ?? null
          const follow = state.billsFollow === 'every' ? open : found.bill.follow
          // The bot check a follow asks for: the stand-in page here while it is on, null (the api runs none) while off.
          const turnstile = state.billsCheck === 'on' ? { site_key: '1x00000000000000000000AA', challenge_url: `${state.origin}/embed/challenge` } : null
          body = { ...found, bill: { ...found.bill, follow: follow && { ...follow, turnstile } } }
          break
        }
        if (parts.length !== 1) return missing()
        const rawLimit = url.searchParams.get('limit')
        if (rawLimit !== null && !/^\d{1,6}$/.test(rawLimit)) return send(400, { error: 'limit must be a whole number (1 to 100)', code: 'BAD_LIMIT' })
        const cursorOf = (bill) => Buffer.from(JSON.stringify([bill.latest_action?.at ?? '', bill.slug])).toString('base64url')
        let after = null
        try {
          after = JSON.parse(Buffer.from(url.searchParams.get('cursor') ?? '', 'base64url').toString('utf8'))
        } catch {
          after = null
        }
        const from = Array.isArray(after) ? published.findIndex((b) => b.slug === after[1]) + 1 : 0
        const limit = Math.min(Math.max(Number(rawLimit ?? 25), 1), state.billsPage)
        const shown = published.slice(from, from + limit)
        body = {
          ...data.bills.list,
          bills: shown,
          total: published.length,
          next_cursor: from + limit < published.length ? cursorOf(shown[shown.length - 1]) : null,
          ...(state.billsPublished === 'off' ? { legislature: null, session_name: null } : {}),
        }
        break
      }
      case 'shifts':
        // GET /shifts: the open volunteer shifts, for an organization that has a feed (the nonprofit's); an older api has none, a 404.
        if (!data.shifts || parts.length !== 1) return missing()
        body = { shifts: data.shifts.slice(0, Number(url.searchParams.get('limit') ?? 20)), next_cursor: null }
        if (TEMPLATE_NAME === 'astro-starter') {
          // Paged, and read for a visitor: the shift kept for people signed in opens, with its place.
          const cursor = url.searchParams.get('cursor')
          const from = cursor === null ? 0 : Number(/^shift-(\d+)$/.exec(cursor)?.[1])
          if (Number.isNaN(from)) return send(400, { error: 'cursor is not one this API returned', code: 'BAD_CURSOR' })
          const upTo = from + STARTER_SHIFTS_PAGE
          const mine = (shift) => (visitor && shift.lock?.reason === 'signed_in' ? { ...shift, lock: null, location: 'The county office' } : shift)
          body = { shifts: data.shifts.slice(from, upTo).map(mine), next_cursor: upTo < data.shifts.length ? `shift-${upTo}` : null }
          if (visitor) Object.assign(headers, PRIVATE)
        }
        // The one shift the template Worker names carries its card, which is one moment's.
        if (template && url.searchParams.has('signup_module')) {
          const slug = url.searchParams.get('signup_module')
          body.shifts = body.shifts.map((shift) => (shift.slug === slug ? { ...shift, signup_module: state.cards ? fixtureModule(state, `shift-${slug}`) : null } : shift))
          return send(200, body, { ...PRIVATE, ETag: '' })
        }
        break
      case 'events': {
        // GET /events/:slug: an upcoming row whose url ends in the slug, with
        // its page's words and BackGold's RSVP frame; any other slug is a 404.
        if (parts.length === 2) {
          const row = data.events.upcoming.find((e) => new URL(e.url).pathname.split('/').filter(Boolean).at(-1) === parts[1])
          body = row
            ? {
                event: {
                  ...row,
                  slug: parts[1],
                  description: '<p>Dinner with every candidate on the ballot.</p>',
                  venue: row.location,
                  address: null,
                  image_url: null,
                  lat: 39.5,
                  lng: -105.25,
                  directions_url: 'https://www.google.com/maps/dir/?api=1&destination=39.5%2C-105.25',
                  embed: { iframe: `https://secure.backgold.com/embed/e/pine-valley/${parts[1]}`, script: 'https://secure.backgold.com/embed.js' },
                  ...(data.events.fields?.[parts[1]] ?? {}),
                },
                areas: data.events.areas?.[parts[1]] ?? { top_banner: [], sidebar: [], above_footer: [] },
              }
            : undefined
          break
        }
        // GET /events?type=&cursor=&limit=: upcoming, soonest first; every
        // type with its count, whatever the filter. The cursor is base64url
        // of the offset of the next row. A limit outside 1 to 50 is 400
        // BAD_LIMIT and a type key outside the known types is 400 BAD_TYPE, as
        // the api answers.
        if (parts.length !== 1) break
        const rawLimit = url.searchParams.get('limit')
        const limit = rawLimit === null ? 20 : Number(rawLimit)
        if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
          return send(400, { error: 'limit must be a whole number from 1 to 50', code: 'BAD_LIMIT' })
        }
        const type = url.searchParams.get('type')
        if (type && !data.events.types.some((t) => t.key === type)) {
          return send(400, { error: `type must be one of ${data.events.types.map((t) => t.key).join(', ')}`, code: 'BAD_TYPE' })
        }
        // With from and to (YYYY-MM-DD, both, at most 42 days first to last,
        // else 400 BAD_RANGE): the calendar's rows starting on those UTC days.
        const from = url.searchParams.get('from')
        const to = url.searchParams.get('to')
        let rows = data.events.upcoming
        if (from !== null || to !== null) {
          const day = (v) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`)) ? Date.parse(`${v}T00:00:00Z`) : null)
          const start = day(from)
          const end = day(to)
          if (start === null || end === null || end < start || (end - start) / 86400000 + 1 > 42) {
            return send(400, { error: 'from and to must be ISO dates together, at most 42 days', code: 'BAD_RANGE' })
          }
          const until = new Date(end + 86400000).toISOString()
          rows = data.events.calendar.filter((e) => e.starts_at >= from && e.starts_at < until)
        }
        const offset = Number(Buffer.from(url.searchParams.get('cursor') ?? '', 'base64url').toString('utf8')) || 0
        const matching = rows.filter((e) => !type || e.type === type).sort((a, b) => (a.starts_at < b.starts_at ? -1 : 1))
        const shown = matching.slice(offset, offset + limit)
        body = {
          events: shown,
          types: data.events.types,
          next_cursor: offset + limit < matching.length ? Buffer.from(String(offset + limit)).toString('base64url') : null,
        }
        break
      }
      case 'products': {
        // GET /products/:slug, and GET /products?department=&collection=&attr=&cursor=&limit=:
        // newest first, a department with everything under it, a collection
        // in its order, `attr` filters (keys AND, a key's values OR); the
        // cursor is base64url of the next row's offset. With a department,
        // `facets`: one per filterable definition on its path, root first,
        // each value counted under every other key's filter, most first.
        if (!data.store) break
        if (parts.length === 2) {
          const found = data.store.detail[parts[1]]
          body = found ? { product: found, areas: data.entryAreas } : undefined
          break
        }
        if (parts.length !== 1) break
        const limit = Number(url.searchParams.get('limit') ?? 20)
        if (!Number.isInteger(limit) || limit < 1 || limit > 50) return send(400, { error: 'limit must be a whole number from 1 to 50', code: 'BAD_LIMIT' })
        const department = url.searchParams.get('department')
        const collectionSlug = url.searchParams.get('collection')
        const attrFilters = new Map()
        for (const raw of url.searchParams.getAll('attr').filter(Boolean)) {
          const colon = raw.indexOf(':')
          const key = colon < 0 ? '' : raw.slice(0, colon)
          const value = raw.slice(colon + 1)
          if (!/^[a-z][a-z0-9_]{0,39}$/.test(key) || value === '' || value.length > 200) return send(400, { error: 'attr must be <key>:<value>', code: 'BAD_ATTR' })
          attrFilters.set(key, new Set([...(attrFilters.get(key) ?? []), value]))
        }
        const matches = (p, except = null) => [...attrFilters].every(([key, values]) => key === except || values.has(data.store.attrs[p.id]?.[key]))
        const under = (slug) => {
          const node = data.store.departments.find((d) => d.slug === slug)
          if (!node) return new Set()
          const out = new Set([node.slug])
          for (let grew = true; grew; ) {
            grew = false
            for (const d of data.store.departments) {
              const parent = data.store.departments.find((x) => x.id === d.parent_id)
              if (parent && out.has(parent.slug) && !out.has(d.slug)) {
                out.add(d.slug)
                grew = true
              }
            }
          }
          return out
        }
        let rows = [...data.store.products].sort((a, b) => (a.updated_at < b.updated_at ? 1 : -1))
        if (department) {
          const slugs = under(department)
          rows = rows.filter((p) => p.department.some((d) => slugs.has(d.slug)))
        }
        if (collectionSlug) rows = data.store.members[collectionSlug] ?? []
        const scope = rows
        rows = rows.filter((p) => matches(p))
        const facets = []
        const node = department ? data.store.departments.find((d) => d.slug === department) : null
        const path = []
        for (let at = node; at; at = data.store.departments.find((d) => d.id === at.parent_id)) path.unshift(at)
        for (const def of path.flatMap((d) => data.store.facetDefs[d.id] ?? [])) {
          const counts = new Map()
          for (const p of scope.filter((p) => matches(p, def.key))) {
            const value = data.store.attrs[p.id]?.[def.key]
            if (value !== undefined) counts.set(value, (counts.get(value) ?? 0) + 1)
          }
          const values = [...counts].map(([value, count]) => ({ value, count })).sort((a, b) => b.count - a.count || a.value.localeCompare(b.value)).slice(0, 50)
          if (values.length > 0) facets.push({ ...def, values })
        }
        const offset = Number(Buffer.from(url.searchParams.get('cursor') ?? '', 'base64url').toString('utf8').split('|')[1] ?? 0) || 0
        const shown = rows.slice(offset, offset + limit)
        // The cursor is shaped as the api's are (base64url of `<instant>|<id>`), the id standing in for the offset.
        const next = offset + limit < rows.length ? Buffer.from(`2026-10-01T00:00:00.000Z|${offset + limit}`).toString('base64url') : null
        body = { products: shown, departments: data.store.departments, collections: data.store.collections, facets, next_cursor: next }
        break
      }
      case 'collections':
        if (!data.store) break
        if (parts.length === 1) {
          body = { collections: data.store.collections, next_cursor: null }
          break
        }
        if (parts.length === 2 && data.store.collection[parts[1]]) {
          const found = data.store.collection[parts[1]]
          body = { collection: { ...found, body: { markdown: 'Pick it up at the county office the week before and skip shipping. **Choose it at checkout.**' }, products: data.store.members[parts[1]] }, areas: data.entryAreas }
        }
        break
      case 'areas':
        // GET /areas?holds=: the areas of a route with no BackGold page (the volunteer and bill pages); holds names at least one module.
        if (parts.length !== 1 || !url.searchParams.get('holds')) return send(400, { error: 'holds names at least one module', code: 'BAD_HOLDS' })
        body = { areas: data.entryAreas }
        break
      case 'terms':
        body = data.terms[parts[1]]
        break
      case 'authors':
        body = parts[1] === undefined ? data.authors : data.author[parts[1]]
        break
      case 'redirects':
        body = data.redirects
        break
      case 'sitemap':
        body = data.sitemap
        break
    }
    if (body === undefined) return missing()
    if (!holdsModules) return send(200, body)
    return send(200, withModules(body, state), state.unrendered ? { ...PRIVATE, ETag: '' } : {})
  }

  return new Promise((resolveServer) => {
    server.listen(0, '127.0.0.1', () => {
      servers.add(server)
      state.origin = `http://127.0.0.1:${server.address().port}`
      resolveServer({
        data,
        origin: `http://127.0.0.1:${server.address().port}`,
        port: server.address().port,
        state,
        count: () => state.total,
        bump(headline) {
          state.version++
          state.headline = headline
          return state.version
        },
      })
    })
  })
}

// ── 4. The built Worker on wrangler dev ──────────────────────────────────────

/** The built Worker on `wrangler dev`; `persist` names its local KV's directory under the site (one per organization served). */
async function startWorker(siteDir, { vars, logFile, persist = '.wrangler-e2e', configs = [], port: chosen }) {
  const port = chosen ?? (await freePort())
  const inspector = await freePort()
  // `configs`: the Workers to run in one session, the site's first (the first-party run's site and its stand-in api).
  const args = ['wrangler', 'dev', ...configs.flatMap((c) => ['-c', c]), '--ip', '127.0.0.1', '--port', String(port), '--inspector-port', String(inspector), '--persist-to', join(siteDir, persist), '--show-interactive-dev-session=false']
  const values = typeof vars === 'function' ? vars(`http://127.0.0.1:${port}`) : vars
  for (const [name, value] of Object.entries(values)) args.push('--var', `${name}:${value}`)
  const out = openSync(logFile, 'a')
  const child = spawn('npx', args, { cwd: siteDir, stdio: ['ignore', out, out], detached: true, env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' } })
  children.add(child)
  const origin = `http://127.0.0.1:${port}`
  log(`wrangler dev: ${origin} (inspector ${inspector}, log ${logFile})`)
  const res = await whenAnswered(origin, '/robots.txt', { seconds: 90, child, logFile })
  await res.arrayBuffer()
  return { origin, child }
}

/**
 * GET `path` once the Worker answers: a refused connection (wrangler dev not
 * listening yet, or restarting its Worker as it settles, which it can do
 * just after its first answer) is tried again every half second until
 * `seconds` pass. Any answer, whatever its status, is returned.
 */
async function whenAnswered(origin, path, { seconds = 30, child = null, logFile = 'its log' } = {}) {
  const deadline = Date.now() + seconds * 1000
  for (;;) {
    if (child && child.exitCode !== null) throw new Error(`wrangler dev exited with ${child.exitCode}; see ${logFile}`)
    try {
      return await get(origin, path)
    } catch (err) {
      if (Date.now() >= deadline) throw new Error(`wrangler dev did not answer on ${origin} within ${seconds} s; see ${logFile}`, { cause: err })
      await new Promise((r) => setTimeout(r, 500))
    }
  }
}

function killTree(child) {
  if (!children.has(child)) return Promise.resolve()
  children.delete(child)
  if (child.exitCode !== null) return Promise.resolve()
  return new Promise((done) => {
    const timer = setTimeout(() => {
      try {
        process.kill(-child.pid, 'SIGKILL')
      } catch {}
      done()
    }, 5000)
    child.once('exit', () => {
      clearTimeout(timer)
      done()
    })
    try {
      process.kill(-child.pid, 'SIGTERM')
    } catch {
      clearTimeout(timer)
      done()
    }
  })
}

// ── 5. The checks ────────────────────────────────────────────────────────────

const get = (origin, path, init) => fetch(`${origin}${path}`, { redirect: 'manual', ...init })

function tags(html, name) {
  return [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, 'gi'))].map((m) => m[0])
}

function jsonLdBlocks(html) {
  return [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1])
}

/** A minimal well-formedness check: every tag opened is closed in order. */
function wellFormedXml(xml) {
  const body = xml.replace(/<\?xml[\s\S]*?\?>/, '').replace(/<!--[\s\S]*?-->/g, '').replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, '')
  const stack = []
  for (const m of body.matchAll(/<(\/?)([A-Za-z_][\w:.-]*)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>/g)) {
    const [, closing, name, , selfClosing] = m
    if (selfClosing) continue
    if (closing) {
      if (stack.pop() !== name) return false
    } else stack.push(name)
  }
  const stripped = body.replace(/<[^>]*>/g, '')
  return stack.length === 0 && !/[<>]/.test(stripped) && !/&(?!(amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/.test(stripped)
}

function assertNoSecrets(body, where) {
  check(!body.includes(SECRET_KEY) && !body.includes(WEBHOOK_SECRET), `${where}: no secret key or webhook secret in the body`)
}

function signedWebhook(origin, version, secret) {
  const body = JSON.stringify({
    id: `evt_e2e_${version}`,
    type: 'content.published',
    created_at: new Date().toISOString(),
    data: { site_domain_id: 'cd_8f2a', content_version: version },
  })
  const t = Math.floor(Date.now() / 1000)
  const v1 = createHmac('sha256', secret).update(`${t}.${body}`).digest('hex')
  return get(origin, '/api/backgold/webhook', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-BackGold-Signature': `t=${t},v1=${v1}`, 'X-BackGold-Delivery': `dlv_e2e_${version}` },
    body,
  })
}

async function checkConfigured(origin, fixture, disclaimer) {
  log('\nConfigured site')
  // The first request after startWorker: wrangler dev may restart the Worker once more just after it first answered.
  let res = await whenAnswered(origin, '/')
  let html = await res.text()
  check(res.status === 200, `GET / is 200 (got ${res.status})`)
  check(
    res.headers.get('x-backgold-page') === fixture.data.page('home', '').page.id && !res.headers.has('x-backgold-entry'),
    `home names the page it drew in X-BackGold-Page (${res.headers.get('x-backgold-page')})`,
  )
  check(tags(html, 'h1').length === 1, `home has exactly one <h1> (found ${tags(html, 'h1').length})`)
  check(html.includes(disclaimer), 'home shows the disclaimer')
  check(/<link rel="canonical" href="[^"]+"/.test(html), 'home has a canonical link')
  const verification = `<meta name="facebook-domain-verification" content="${fixture.data.site.meta_domain_verification}">`
  const head = /<head\b[^>]*>([\s\S]*?)<\/head>/.exec(html)?.[1] ?? ''
  check(
    head.split(verification).length === 2 && html.split('facebook-domain-verification').length === 2,
    "home's <head> carries the site's Meta domain-verification tag, once",
  )
  const ld = jsonLdBlocks(html)
  check(ld.length > 0 && ld.every((b) => Array.isArray(JSON.parse(b)) || typeof JSON.parse(b) === 'object'), `home JSON-LD parses (${ld.length} block)`)
  check(
    ON_KIT
      ? new RegExp(`<iframe\\b[^>]*data-bg-embed[^>]*src="https://secure\\.backgold\\.com/embed/d/df_general\\?layout=form${FRAME_TAIL}"`).test(html)
      : /<iframe\b[^>]*data-bg-embed[^>]*src="https:\/\/secure\.backgold\.com\/embed\/d\/df_general"/.test(html),
    ON_KIT ? "the Donate section is BackGold's frame, asked to wear the site in its layout" : "the Donate section is BackGold's embed iframe",
  )
  check(!html.includes('auto:total'), 'a live (auto:) stat is not printed')
  check(
    html.includes('The levy, explained') && !html.includes('The October letter'),
    "home's Blog section lists the posts and leaves the newsletter out, as /blog does",
  )
  assertNoSecrets(html, 'home')

  const banner = fixture.data.page('home', '').areas.top_banner[0]
  const bannerTag = /<aside\b[^>]*data-bg-area="top_banner"[^>]*>/.exec(html)?.[0] ?? ''
  check(bannerTag !== '', 'home draws its Top banner area item (data-bg-area="top_banner")')
  check(
    bannerTag.includes(`data-until="${banner.until}"`) && /\shidden(?=[\s>=])/.test(bannerTag),
    'the dated Top banner item carries its data-until and starts hidden',
  )
  check(html.includes(banner.sections[0].copy.headline) && html.includes(banner.sections[0].copy.pitch), "the Top banner's TakeoverBanner shows its headline and pitch")
  check(!html.includes('data-bg-section') && !html.includes('name="backgold-preview"'), 'published home carries no section markers and no preview meta')
  check(html.indexOf('data-bg-area="top_banner"') < html.indexOf('<main'), 'the Top banner sits above the main column')
  // On every template and every footer layout (the party's giving footer
  // included), Above the footer sits above the footer, as board A1 draws it.
  check(html.indexOf('data-bg-area="above_footer"') > html.indexOf('</main>') && html.indexOf('data-bg-area="above_footer"') < html.indexOf('<footer'), 'Above the footer sits between the main column and the footer')
  const windowScripts = html.split('[data-bg-area-item][data-from]').length - 1
  check(windowScripts === 1, `the areas' window script is on the page once (found ${windowScripts})`)
  check(/<a\b[^>]*data-bg-donate[^>]*>Donate<\/a>/.test(html), 'home (it takes donations) shows the Donate header button')
  check(!/<nav\b[^>]*>(?:(?!<\/nav>)[\s\S])*>Donate<\/a>/.test(html), 'the header button is not also a menu link')
  check(!html.includes('href="/issues"'), "home leaves out Issues (Shows on: only the Issues page)")
  check(!html.includes('href="/#volunteer"'), 'home leaves out Volunteer (Shows on: every page except home)')
  check(!html.includes('layout-rail') && !html.includes('layout-split'), 'home, with nothing in its Sidebar, is one column with no rail markup')

  res = await get(origin, '/blog/levy-explained')
  html = await res.text()
  check(res.status === 200 && /<h1[^>]*>The levy, explained<\/h1>/.test(html), 'an entry page renders its title as the <h1>')
  check(
    res.headers.get('x-backgold-entry') === fixture.data.entry.post['levy-explained'].id && !res.headers.has('x-backgold-page'),
    `an entry page names the entry it drew in X-BackGold-Entry (${res.headers.get('x-backgold-entry')})`,
  )
  check(/<time datetime="2026-09-29T12:00:00.000Z">/.test(html), 'the entry date is a <time datetime>')
  check(html.includes(disclaimer), 'the entry page shows the disclaimer')
  check(!html.includes('data-bg-donate'), 'an entry page (no BackGold page) shows no Donate header button')
  check(html.includes('href="/#volunteer"') && !html.includes('href="/issues"'), 'an entry page shows Volunteer and leaves out Issues')
  check(!html.includes('data-bg-section') && !html.includes('name="backgold-preview"'), 'a published entry carries no section markers and no preview meta')
  // An entry loads no script but JSON-LD, the areas' one window script because
  // its areas hold a dated item, the frames' one resize script because an
  // area's sign-up is framed by its reusable section, and on a template on
  // the kit the light and dark switch's two (the head's kept choice, the
  // header button's), and a template with its own motion script
  // (src/scripts/motion.ts) that one module, once.
  const motion = existsSync(join(TEMPLATE, 'src/scripts/motion.ts'))
  const areaItems = Object.values(fixture.data.entryAreas).flat()
  const dated = areaItems.some((item) => item.from !== null || item.until !== null)
  const framed = areaItems.some((item) => item.sections.some((section) => section.embed?.iframe))
  const scripts = tags(html, 'script').filter((s) => !/type="application\/ld\+json"/.test(s))
  const entryWindowScripts = html.split('[data-bg-area-item][data-from]').length - 1
  const entryResizeScripts = html.split("data.type !== 'givegold:resize'").length - 1
  const entryModeScripts = html.split("localStorage.getItem('gg-mode')").length - 1 + (html.split("querySelector('[data-mode-toggle]')").length - 1)
  const entryMotionScripts = motion ? scripts.filter((s) => /type="module"/.test(s)).length : 0
  check(
    scripts.length === entryWindowScripts + entryResizeScripts + entryModeScripts + entryMotionScripts &&
      entryWindowScripts === (dated ? 1 : 0) &&
      entryResizeScripts === (framed ? 1 : 0) &&
      entryModeScripts === (ON_KIT ? 2 : 0) &&
      entryMotionScripts === (motion ? 1 : 0),
    `an entry loads only JSON-LD${dated ? ", the areas' window script once" : ''}${framed ? " and the frames' resize script once" : ''}${ON_KIT ? ' and the light and dark switch\'s two' : ''}${motion ? ' and its motion module once' : ''} (${scripts.length} other script tag(s))`,
  )
  const entryRail = /<div class="layout-rail">\s*<aside\b[^>]*>/.exec(html)?.[0] ?? ''
  check(
    entryRail.includes('data-bg-area="sidebar"') && html.includes(fixture.data.entryAreas.sidebar[0].sections[0].copy.heading) && /class="layout layout-split"/.test(html),
    "an entry page draws its Sidebar item from the EntryResponse's areas beside the article",
  )
  assertNoSecrets(html, 'entry')

  res = await get(origin, '/endorsements')
  html = await res.text()
  check(res.status === 200 && /<h1[^>]*>Endorsements<\/h1>/.test(html) && html.includes('Maple Hollow Neighbors Council'), 'a custom type index lists its entries')
  check(!res.headers.has('x-backgold-page') && !res.headers.has('x-backgold-entry'), 'a list names no page and no entry it drew')
  const pagerOn = (page) => /<nav class="pager"[^>]*>([\s\S]*?)<\/nav>/.exec(page)?.[1] ?? ''
  const olderHref = /<a href="([^"]*)"[^>]*>Older<\/a>/.exec(pagerOn(html))?.[1]?.replace(/&amp;/g, '&') ?? ''
  check(
    /^\/endorsements\?cursor=[A-Za-z0-9_-]+$/.test(olderHref) && !pagerOn(html).includes('>Newest<') && !html.includes('Quarry Road Association'),
    `the first page of a list (one entry a page in the fixture) links Older at ?cursor= and has no Newest link (${olderHref})`,
  )
  res = await get(origin, olderHref)
  html = await res.text()
  check(
    res.status === 200 && html.includes('Quarry Road Association') && !html.includes('Maple Hollow Neighbors Council'),
    `Older reads the next page of the list from the api (got ${res.status})`,
  )
  check(
    /<a href="\/endorsements"[^>]*>Newest<\/a>/.test(pagerOn(html)) && !pagerOn(html).includes('>Older<'),
    'the last page links Newest back to the bare path and has no Older link',
  )
  res = await get(origin, '/endorsements?cursor=not-a-cursor')
  html = await res.text()
  check(
    res.status === 200 && html.includes('Maple Hollow Neighbors Council') && !pagerOn(html).includes('>Newest<'),
    `a cursor the api would not accept shows the first page (got ${res.status})`,
  )
  // The newsletter is a built-in that reports its own base: its own list,
  // entries and feed at /newsletters, and never in the /blog merge.
  res = await get(origin, '/newsletters')
  html = await res.text()
  check(res.status === 200 && /<h1[^>]*>Newsletters<\/h1>/.test(html) && html.includes('The October letter'), 'the newsletter (url_base newsletters) lists its entries at /newsletters')
  res = await get(origin, '/newsletters/october-letter')
  html = await res.text()
  check(res.status === 200 && /<h1[^>]*>The October letter<\/h1>/.test(html) && html.includes('No. 12'), 'a newsletter entry renders at its own address, /newsletters/<slug>')
  res = await get(origin, '/blog')
  html = await res.text()
  check(res.status === 200 && html.includes('The levy, explained') && !html.includes('The October letter'), '/blog lists the posts and leaves the newsletter out')
  res = await get(origin, '/blog/october-letter')
  check(res.status === 404, `a newsletter entry is not under /blog (got ${res.status})`)
  res = await get(origin, '/newsletters/feed.xml')
  const newsletterFeed = await res.text()
  check(
    res.status === 200 && wellFormedXml(newsletterFeed) && newsletterFeed.includes('/newsletters/october-letter'),
    "the newsletter's feed is Atom at /newsletters/feed.xml with its entry",
  )

  res = await get(origin, '/endorsements/maple-hollow-neighbors')
  html = await res.text()
  check(res.status === 200 && html.includes('Endorsement statement.pdf') && html.includes('<dt>Topics</dt>'), 'a custom-type entry renders its fields by kind')
  check(!html.includes('javascript:') && !html.includes('<script>alert'), 'rich text fields are sanitized')

  res = await get(origin, '/sitemap.xml')
  const sitemap = await res.text()
  check(res.status === 200 && sitemap.includes('<urlset') && wellFormedXml(sitemap), '/sitemap.xml is a well-formed urlset')
  check(sitemap.includes('/endorsements/maple-hollow-neighbors'), 'the sitemap lists the custom-type entry')
  check(
    ['/store<', '/store/departments/apparel<', '/store/pine-valley-tee<', '/collections/fall-drop<'].every((path) => sitemap.includes(`${origin}${path}`)),
    "the sitemap lists the store's kinds the api sends: the shop, a department, a listing, a collection",
  )
  res = await get(origin, '/robots.txt')
  const robots = await res.text()
  check(res.status === 200 && ['GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended'].every((b) => robots.includes(`User-agent: ${b}`)), '/robots.txt names the AI crawler groups')
  check(/^Sitemap: /m.test(robots), '/robots.txt points at the sitemap')
  res = await get(origin, '/llms.txt')
  const llms = await res.text()
  check(res.status === 200 && llms.startsWith('# Pine Valley for Liberty'), '/llms.txt starts with the site name')
  res = await get(origin, '/feed.xml')
  const feed = await res.text()
  check(res.status === 200 && (res.headers.get('content-type') ?? '').includes('atom') && wellFormedXml(feed) && feed.includes('<feed'), '/feed.xml is a well-formed Atom feed')
  check(feed.includes('/blog/levy-explained') && !feed.includes('/newsletters/october-letter'), "/feed.xml carries the blog built-ins' entries and not the newsletter's")
  res = await get(origin, '/endorsements/feed.xml')
  const typeFeed = await res.text()
  check(res.status === 200 && (res.headers.get('content-type') ?? '').includes('application/atom+xml') && wellFormedXml(typeFeed), "a custom type's feed is Atom from the catch-all")

  res = await get(origin, '/old-issues')
  check(res.status === 301 && res.headers.get('location') === '/issues', `a redirect answers 301 to /issues (got ${res.status} ${res.headers.get('location')})`)
  res = await get(origin, '/2022-slate')
  check(res.status === 410, `a rule with no destination answers 410 (got ${res.status})`)

  res = await get(origin, '/no-such-page')
  html = await res.text()
  check(res.status === 404 && html.includes('Page not found') && html.includes(disclaimer), 'an unknown path is a 404 with the disclaimer')
  check(!res.headers.has('x-backgold-page') && !res.headers.has('x-backgold-entry'), 'the 404 names no page and no entry')
  check(tags(html, 'h1').length === 1, 'the 404 has one <h1>')

  // One event's page, where BackGold links every event: the starter draws it
  // from the client's event(slug). (The kit's is checked with the party boards.)
  if (TEMPLATE_NAME === 'astro-starter') {
    res = await get(origin, '/events/gotv-dinner')
    html = await res.text()
    check(
      res.status === 200 && tags(html, 'h1').length === 1 && plain(/<h1\b[^>]*>([\s\S]*?)<\/h1>/.exec(html)?.[1] ?? '') === 'Get-out-the-vote dinner' && /<title>Get-out-the-vote dinner · /.test(html),
      `/events/gotv-dinner is the event's page: its title the one <h1> and the lead of its <title> (got ${res.status})`,
    )
    check(
      /<time datetime="2026-11-01T18:30:00\.000Z">Sunday, November 1, 2026 at 11:30\sAM MST<\/time>/.test(html) && /Fenwick Union Depot[\s\S]{0,80}<a href="https:\/\/www\.google\.com\/maps\/dir\/\?api=1&amp;destination=39\.5%2C-105\.25"[^>]*>Get directions<\/a>/.test(html),
      "the event page says when, in the event's own zone, and where, with Get directions",
    )
    check(
      /<iframe[^>]*data-bg-embed[^>]*src="https:\/\/secure\.backgold\.com\/embed\/e\/pine-valley\/gotv-dinner"/.test(html) && html.indexOf('data-bg-embed') > html.indexOf('</h1>') && html.includes('Dinner with every candidate on the ballot.'),
      "the event page draws the description, then BackGold's RSVP and tickets frame",
    )
    check(/<link rel="canonical" href="[^"]*\/events\/gotv-dinner"/.test(html), '/events/gotv-dinner is its own canonical address')
    check(fixture.state.seen.some((s) => s.path === '/events/gotv-dinner'), 'it read GET /events/gotv-dinner')
    for (const path of ['/events/no-such-event', '/events/live']) {
      res = await get(origin, path)
      html = await res.text()
      check(res.status === 404 && html.includes('Page not found'), `${path} (no event has the slug) is the 404 (got ${res.status})`)
    }
  }

  res = await get(origin, '/preview')
  html = await res.text()
  check(res.status === 400, `/preview without a token is 400 (got ${res.status})`)
  check(/no-store/.test(res.headers.get('cache-control') ?? '') && !res.headers.has('x-backgold-cache'), '/preview is no-store and never goes through the edge cache')
  res = await get(origin, `/preview?bg_preview=${PREVIEW_TOKEN}&path=/`)
  html = await res.text()
  check(res.status === 200 && html.includes('Draft · not published') && html.includes('A draft headline'), 'a valid preview renders the draft under the preview bar')
  check(/<meta name="robots" content="noindex"/.test(html) && /no-store/.test(res.headers.get('cache-control') ?? ''), 'the preview is noindex and no-store')
  check(!res.headers.has('x-backgold-page') && !res.headers.has('x-backgold-entry'), 'the preview names no page and no entry: a draft is not a view')
  check(html.includes('<meta name="backgold-preview" content="sections">'), 'the preview carries <meta name="backgold-preview" content="sections">')
  const draft = previewDraft(fixture.data.page('home', ''))
  const draftIds = [...draft.sections, ...Object.values(draft.areas).flat().flatMap((item) => item.sections)].map((s) => s.id)
  const markers = [...html.matchAll(/<span\b[^>]*data-bg-section[^>]*>/g)].map((m) => /id="([^"]*)"/.exec(m[0])?.[1])
  check(
    markers.length === draftIds.length && draftIds.every((id) => markers.includes(`bg-section-${id.replace(/[^A-Za-z0-9_-]/g, '-')}`)),
    `the preview has one data-bg-section marker per section of the draft, areas included (${markers.length} for ${draftIds.length})`,
  )
  check(/data-bg-donate/.test(html), 'a draft page that takes donations shows the Donate header button')
  // The module frames that show the draft carry the preview link's token, as
  // the api addresses them; the donate frame, addressed by its form, carries none.
  const frameSrcs = tags(html, 'iframe').map((tag) => decode(/\bsrc="([^"]*)"/.exec(tag)?.[1] ?? ''))
  const formFrame = frameSrcs.find((src) => src.startsWith('https://api.backgold.com/f/'))
  const signupFrame = frameSrcs.find((src) => src.includes('/embed/signup/section/'))
  const donateFrame = frameSrcs.find((src) => src.includes('/embed/d/'))
  check(
    !!formFrame && new URL(formFrame).searchParams.get('bg_preview') === PREVIEW_TOKEN && !!signupFrame && new URL(signupFrame).searchParams.get('bg_preview') === PREVIEW_TOKEN,
    `the preview frames the draft's form and the area's sign-up with the token (${formFrame}, ${signupFrame})`,
  )
  check(!!donateFrame && !new URL(donateFrame).searchParams.has('bg_preview'), `the donate frame, addressed by its form, carries no token (${donateFrame})`)
  if (ON_KIT) {
    const petition = sectionWith(html, 'Petition', 'Put every party on the ballot')
    check(
      petition !== '' && petition.includes('This petition is not available right now.') && tags(petition, 'iframe').length === 0,
      'a draft section with nothing to frame draws its heading and says the module is not available',
    )
  }
  assertNoSecrets(html, 'preview')

  res = await get(origin, '/issues')
  html = await res.text()
  check(res.status === 200 && /<h1[^>]*>Issues<\/h1>/.test(html), 'a page without a leading Hero shows its title as the <h1>')
  check(/<a href="\/issues"[^>]*aria-current="page"[^>]*>Issues<\/a>/.test(html), 'the Issues page shows its Issues link (Shows on: only this page), marked current')
  check(!html.includes('data-bg-section') && !html.includes('name="backgold-preview"'), 'a published page carries no section markers and no preview meta')
  const rail = /<div class="layout-rail">\s*<aside\b[^>]*>/.exec(html)?.[0] ?? ''
  check(
    rail.includes('data-bg-area="sidebar"') && /class="[^"]*\brail\b/.test(rail) && !/\shidden(?=[\s>=])/.test(rail) && html.includes('Walk with us Saturday'),
    "the Issues page's undated Sidebar item is a .rail beside the main column, shown",
  )
  check(html.indexOf('layout-main') < html.indexOf('data-bg-area="sidebar"'), 'the Sidebar comes after the main column in the HTML')
  check(!html.includes('[data-bg-area-item][data-from]'), 'a page whose areas carry no dates has no window script')
  check(html.includes('Avery Lin') && html.includes('Come to a meeting') && !html.includes('Top chapters'), 'data sections render their rows; an empty Leaderboard renders nothing')

  log('\nCaching')
  await get(origin, '/').then((r) => r.text())
  const before = fixture.count()
  res = await get(origin, '/')
  html = await res.text()
  check(res.status === 200 && fixture.count() === before, `a second read of home makes zero Content API requests (X-Backgold-Cache: ${res.headers.get('x-backgold-cache')})`)
  check(
    res.headers.get('x-backgold-page') === fixture.data.page('home', '').page.id,
    `home's stored copy still names its page (X-Backgold-Cache: ${res.headers.get('x-backgold-cache')}, X-BackGold-Page: ${res.headers.get('x-backgold-page')})`,
  )

  if (ON_KIT) {
    // Home draws a Donate frame, so it names the donate query names its frame
    // copies from the page's address: a request that carries one renders past
    // home's stored copy, its frame carries them and no other name from the
    // page's address, and it is never stored.
    const reads = (res.headers.get('x-backgold-reads-query') ?? '').split(',')
    check(
      ['amount', 'frequency', 'fund', 'email', 'ref', 'place', 'utm_source', 'utm_*'].every((name) => reads.includes(name)),
      `home, which draws a Donate frame, names the donate query names it reads (X-Backgold-Reads-Query: ${reads.join(',')})`,
    )
    const keyed = '/?amount=25&frequency=monthly&place=spring-mailer&utm_source=mailer&utm_id=fall&layout=wide&b=2'
    for (const read of ['first', 'second']) {
      res = await get(origin, keyed)
      html = await res.text()
      const frame = tags(html, 'iframe').find((t) => t.includes('/embed/d/df_general')) ?? ''
      const q = new URL(decode(/\ssrc="([^"]*)"/.exec(frame)?.[1] ?? 'about:blank')).searchParams
      check(
        res.headers.get('x-backgold-cache') === 'MISS' &&
          /no-store/.test(res.headers.get('cache-control') ?? '') &&
          q.get('amount') === '25' &&
          q.get('frequency') === 'monthly' &&
          q.get('place') === 'spring-mailer' &&
          q.get('utm_source') === 'mailer' &&
          q.get('utm_id') === 'fall' &&
          q.get('layout') === 'form' &&
          !q.has('b'),
        `the ${read} read of ${keyed} renders (not home's copy), no-store, its Donate frame carrying the page's donate names and nothing else (${q})`,
      )
    }
    res = await get(origin, '/?utm_source=mailer')
    html = await res.text()
    const bare = new URL(decode(/\ssrc="([^"]*)"/.exec(tags(html, 'iframe').find((t) => t.includes('/embed/d/df_general')) ?? '')?.[1] ?? 'about:blank')).searchParams
    check(res.headers.get('x-backgold-cache') === 'MISS' && bare.get('utm_source') === 'mailer' && !bare.has('amount'), `a mailer's utm_source alone reaches the frame too, and the bare home's stored copy was never overwritten (${bare})`)
    res = await get(origin, '/')
    html = await res.text()
    check(res.headers.get('x-backgold-cache') === 'HIT' && !/embed\/d\/df_general\?[^"]*amount=/.test(html), 'the bare home is still served from its stored copy, its frame with no amount')
  }

  // A list page keys the edge cache by its cursor; any other query, and a
  // cursor the api would not accept, share the bare path's entry.
  await get(origin, olderHref).then((r) => r.text())
  const beforePages = fixture.count()
  res = await get(origin, `${olderHref}&utm_source=newsletter`)
  html = await res.text()
  check(
    res.headers.get('x-backgold-cache') === 'HIT' && fixture.count() === beforePages && html.includes('Quarry Road Association'),
    `the Older page is its own edge-cache entry, served again with another query beside the cursor (X-Backgold-Cache: ${res.headers.get('x-backgold-cache')})`,
  )
  await get(origin, '/endorsements').then((r) => r.text())
  for (const path of ['/endorsements?utm_source=newsletter', '/endorsements?cursor=not-a-cursor']) {
    res = await get(origin, path)
    html = await res.text()
    check(
      res.headers.get('x-backgold-cache') === 'HIT' && html.includes('Maple Hollow Neighbors Council') && !html.includes('Quarry Road Association'),
      `${path} is served the bare list's cached first page (X-Backgold-Cache: ${res.headers.get('x-backgold-cache')})`,
    )
  }

  const bad = await get(origin, '/api/backgold/webhook', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-BackGold-Signature': `t=${Math.floor(Date.now() / 1000)},v1=${'0'.repeat(64)}` },
    body: JSON.stringify({ id: 'evt_bad', type: 'content.published', created_at: new Date().toISOString(), data: { site_domain_id: 'cd_8f2a', content_version: 999 } }),
  })
  assertNoSecrets(await bad.text(), 'bad webhook answer')
  check(bad.status === 401, `a badly signed webhook is 401 (got ${bad.status})`)
  const afterBad = fixture.count()
  html = await get(origin, '/').then((r) => r.text())
  check(fixture.count() === afterBad && html.includes('Keep more of what you earn.'), 'the bad webhook changed nothing')

  const version = fixture.bump('Freeze the levy, post every check.')
  const good = await signedWebhook(origin, version, WEBHOOK_SECRET)
  check(good.status === 204, `a correctly signed webhook with version ${version} is 204 (got ${good.status})`)
  const afterGood = fixture.count()
  res = await get(origin, '/')
  html = await res.text()
  check(fixture.count() > afterGood, `the next home read fetches fresh (${fixture.count() - afterGood} Content API request(s))`)
  check(html.includes('Freeze the levy, post every check.'), 'the next home read shows the new content')
  assertNoSecrets(html, 'home after the webhook')

  // Astro answers a POST with no Content-Type (or a form type) from no origin with 403, so revalidate is sent as JSON.
  const revalidate = (bearer) =>
    get(origin, '/api/backgold/revalidate', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${bearer}` } })
  res = await revalidate('not-the-secret')
  check(res.status === 401, `revalidate with the wrong bearer is 401 (got ${res.status})`)
  res = await revalidate(WEBHOOK_SECRET)
  check(res.status === 204, `revalidate with the webhook secret is 204 (got ${res.status})`)
  const afterRevalidate = fixture.count()
  await get(origin, '/').then((r) => r.text())
  check(fixture.count() > afterRevalidate, 'after revalidate the next read asks BackGold for the version again')
}

/**
 * An organization at the blog base `news` (newsBaseData), on both templates:
 * the list at /news with the intro page's sections above it, an entry at
 * /news/<slug> with its breadcrumb, the links to the list (the Blog section's,
 * the featured post's, the menu's), the feed, the sitemap, and nothing at
 * /blog.
 */
/**
 * The starter's /auth/ routes: a visitor signing in on a site that reads with
 * a key, through the portal's door and back, redeeming the code with the
 * secret key (BACKGOLD_SECRET_KEY, the one previews use), then a gated entry read signed out
 * and signed in, progress saved, and signed out.
 */
async function checkPartnerVisitor(origin, fixture) {
  log('\nVisitors signing in on a key-mode site (/auth/)')
  const exchange = (headers) =>
    fetch(`${fixture.origin}/api/content/v1/visitor/exchange`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify({ code: ACADEMY_CODE }) })
  let res = await exchange({ Authorization: `Bearer ${SITE_KEY}` })
  check(res.status === 403 && (await res.json()).code === 'SECRET_KEY_REQUIRED', `the fixture refuses a code with a publishable key (${res.status})`)
  res = await exchange({ Authorization: `Bearer ${SECRET_KEY}`, Origin: 'https://www.example.org' })
  check(res.status === 403 && (await res.json()).code === 'SERVER_ONLY', `and one sent with a browser's Origin (${res.status})`)
  res = await exchange({ Authorization: `Bearer ${SECRET_KEY}`, 'Sec-Fetch-Site': 'cross-site' })
  check(res.status === 403 && (await res.json()).code === 'SERVER_ONLY', `and one sent with Sec-Fetch-Site (${res.status})`)
  res = await exchange({ Authorization: `Bearer ${SECRET_KEY}` })
  check(res.status === 200 && (await res.json()).token === ACADEMY_TOKEN, `but takes one from Node's own fetch, whose Sec-Fetch-Mode alone passes (${res.status})`)

  res = await get(origin, `/auth/sign-in?${new URLSearchParams({ to: '/some-path', title: 'T' })}`)
  const door = new URL(res.headers.get('location') ?? '', 'https://portal.invalid')
  const back = new URL(door.searchParams.get('return') ?? '', 'https://return.invalid')
  check(
    res.status === 302 &&
      door.origin === 'https://giving.backgold.dev' &&
      door.pathname === '/site-signin' &&
      door.searchParams.get('site') === fixture.data.site.id &&
      door.searchParams.get('title') === 'T' &&
      back.origin === origin &&
      back.pathname === '/auth/visitor' &&
      back.searchParams.get('to') === '/some-path',
    `/auth/sign-in goes to the portal's door with the site, the title and return=<SITE_URL>/auth/visitor?to=<path> (${res.status}, ${door.href})`,
  )

  res = await get(origin, `/auth/visitor?code=${ACADEMY_CODE}&to=%2Fsome-path`)
  const cookie = res.headers.getSetCookie().find((c) => c.startsWith('bg_visitor=')) ?? ''
  check(
    res.status === 302 && res.headers.get('location') === '/some-path' && cookie.startsWith(`bg_visitor=${ACADEMY_TOKEN};`) && /HttpOnly/i.test(cookie) && /SameSite=Lax/i.test(cookie),
    `/auth/visitor redeems the code with the secret key, sets the HttpOnly cookie and goes on to the path (${res.status}, ${res.headers.get('location')}, ${cookie})`,
  )
  res = await get(origin, '/auth/visitor?code=not-the-code&to=%2Fsome-path')
  const expired = await res.text()
  check(res.status === 400 && expired.includes('That sign-in link has expired') && expired.includes('href="/auth/sign-in?to=%2Fsome-path"'), `a code the api will not redeem is the expired page, back to the door (${res.status})`)
  res = await get(origin, `/auth/visitor?code=${ACADEMY_CODE}&to=%2F%2Fevil.example`)
  await res.text()
  check(res.status === 302 && res.headers.get('location') === '/', `and \`to\` never names another host (${res.headers.get('location')})`)

  const gatedAt = `/blog/${GATED_SLUG}`
  res = await get(origin, gatedAt)
  let html = await res.text()
  const signInLink = `href="${`/auth/sign-in?${new URLSearchParams({ to: gatedAt, title: 'The members briefing' })}`.replace(/&/g, '&amp;')}"`
  check(res.status === 200 && html.includes('The members briefing') && !html.includes(GATED_BODY) && html.includes(signInLink), 'signed out, a gated entry is its teaser with a way to sign in')
  const signedInCookie = { Cookie: `bg_visitor=${ACADEMY_TOKEN}` }
  res = await get(origin, gatedAt, { headers: signedInCookie })
  html = await res.text()
  check(
    res.status === 200 && html.includes(GATED_BODY) && plain(html).includes('Signed in as Robin.') && /private|no-store/.test(res.headers.get('cache-control') ?? '') && res.headers.get('x-backgold-cache') !== 'HIT',
    `signed in (the cookie), it reads the body, names the visitor and is never cached (${res.headers.get('cache-control')})`,
  )

  const progress = (headers) =>
    get(origin, '/auth/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: origin, ...headers },
      body: JSON.stringify({ course: 'reading-the-budget', lesson: 'the-levy-line', position_seconds: 72 }),
    })
  res = await progress(signedInCookie)
  const saved = await res.json()
  check(res.status === 200 && saved.progress?.position_seconds === 72 && typeof saved.course?.total === 'number', `POST /auth/progress with the cookie saves through the api and answers its JSON (${res.status}, ${JSON.stringify(saved)})`)
  check(fixture.state.progress.at(-1)?.lesson === 'the-levy-line', 'and the api was told')
  res = await progress({})
  check(res.status === 401 && (await res.json()).code === 'VISITOR_REQUIRED', `without the cookie, 401 (${res.status})`)
  res = await progress({ ...signedInCookie, Origin: 'https://evil.example' })
  check(res.status === 403, `from another site, 403 (${res.status})`)

  res = await get(origin, '/auth/sign-out?to=%2Fsome-path', { headers: signedInCookie })
  const cleared = res.headers.getSetCookie().find((c) => c.startsWith('bg_visitor=')) ?? ''
  check(res.status === 302 && res.headers.get('location') === '/some-path' && /(Max-Age=0|Expires=Thu, 01 Jan 1970)/i.test(cleared), `/auth/sign-out clears the cookie and goes on to the path (${res.status}, ${cleared})`)
}

async function checkNewsBase(origin, fixture) {
  log('\nAn organization at /news')
  let res = await get(origin, '/news')
  let html = await res.text()
  const h1s = tags(html, 'h1')
  const firstRow = html.indexOf('The levy, explained')
  check(
    res.status === 200 &&
      h1s.length === 1 &&
      plain(/<h1\b[^>]*>([\s\S]*?)<\/h1>/.exec(html)?.[1] ?? '') === 'From the party' &&
      html.includes('Announcements and the occasional argument.') &&
      html.includes('Open books, line by line'),
    `/news lists the posts under the intro page's Hero, its headline the one <h1> (got ${res.status}, ${h1s.length} <h1>)`,
  )
  check(
    html.includes('Hear it from us first') && firstRow !== -1 && html.indexOf('From the party') < firstRow && html.indexOf('Hear it from us first') < firstRow,
    "the intro page's sections, its Hero then its call to action, are drawn above the list",
  )
  check(fixture.state.seen.some((s) => s.path === '/pages/news'), 'it read the intro page, GET /pages/news')
  const crumbs = jsonLdBlocks(html).map((b) => JSON.parse(b)).flat().find((t) => t['@type'] === 'BreadcrumbList')
  check(
    crumbs?.itemListElement?.[1]?.name === 'News' && crumbs.itemListElement[1].item === `${origin}/news`,
    `the list's breadcrumb is News at ${origin}/news (${JSON.stringify(crumbs?.itemListElement?.[1] ?? null)})`,
  )
  if (ON_KIT) {
    check(/<form class="list-search"[^>]*action="\/news"/.test(html), 'the "Search news" box sends ?q= to /news')
    res = await get(origin, '/news?q=levy')
    html = await res.text()
    check(res.status === 200 && plain(html).includes('1 result for ‘levy’') && html.includes('The levy, explained'), `/news?q=levy searches the posts (got ${res.status})`)
  }

  res = await get(origin, '/news/levy-explained')
  html = await res.text()
  check(res.status === 200 && /<h1[^>]*>The levy, explained<\/h1>/.test(html), `an entry renders at /news/<slug> (got ${res.status})`)
  const entryCrumbs = jsonLdBlocks(html).map((b) => JSON.parse(b)).flat().find((t) => t['@type'] === 'BreadcrumbList')
  check(
    entryCrumbs?.itemListElement?.[1]?.name === 'News' && entryCrumbs.itemListElement[1].item === `${origin}/news`,
    "the entry's breadcrumb goes back to News at /news",
  )
  // The nonprofit template names the list as the header menu does (the fixture's link to it says Blog).
  const crumbWord = NONPROFIT ? 'Blog' : 'News'
  if (ON_KIT) check(new RegExp(`<nav class="crumbs"[^>]*>\\s*<a href="/news"[^>]*>${crumbWord}</a>`).test(html), `the entry page links back to ${crumbWord} at /news`)

  res = await get(origin, '/')
  html = await res.text()
  check(
    res.status === 200 && (ON_KIT ? /<a href="\/news"[^>]*>All news<\/a>/ : /<a href="\/news"[^>]*>All posts<\/a>/).test(html) && !html.includes('href="/blog'),
    `home's Blog section links ${ON_KIT ? '"All news"' : '"All posts"'} to /news, and nothing on home points at /blog`,
  )
  check(!html.includes('facebook-domain-verification'), 'home draws no Meta domain-verification tag for a site without one')
  res = await get(origin, '/kitchen-sink')
  html = await res.text()
  check(res.status === 200 && html.includes('href="/news/levy-explained"') && !html.includes('href="/blog'), 'the featured post (ContentPost) links /news/<slug>')

  for (const path of ['/blog', '/blog/levy-explained', '/blog/feed.xml']) {
    res = await get(origin, path)
    await res.text()
    check(res.status === 404, `${path} is a 404 on an organization at /news (got ${res.status})`)
  }
  if (ON_KIT) {
    res = await get(origin, '/no-such-page')
    html = await res.text()
    check(res.status === 404 && /<a class="button button-quiet" href="\/news"[^>]*>Read the news<\/a>/.test(html), 'the 404 offers Read the news at /news')
  }

  for (const path of ['/feed.xml', '/news/feed.xml']) {
    res = await get(origin, path)
    const feed = await res.text()
    check(
      res.status === 200 &&
        wellFormedXml(feed) &&
        feed.includes(`<link rel="self" type="application/atom+xml" href="${origin}/feed.xml"/>`) &&
        feed.includes(`<link rel="alternate" type="text/html" href="${origin}/news"/>`) &&
        feed.includes(`${origin}/news/levy-explained`),
      `${path} is the merged feed: its self link ${origin}/feed.xml, its page /news, its entries under /news (got ${res.status})`,
    )
  }
  res = await get(origin, '/sitemap.xml')
  const sitemap = await res.text()
  check(res.status === 200 && sitemap.includes(`${origin}/news/levy-explained`) && !sitemap.includes('/blog'), 'the sitemap lists the posts under /news')
}

async function checkSetup(origin) {
  log('\nUnconfigured site')
  const res = await get(origin, '/')
  const html = await res.text()
  check(res.status === 200 && html.includes('BACKGOLD_SITE_KEY'), 'with no site key the setup page renders and names BACKGOLD_SITE_KEY')
  check(/no-store/.test(res.headers.get('cache-control') ?? ''), 'the setup page is never cached')
  assertNoSecrets(html, 'setup page')
}

/** A GET with its own Host header (fetch will not send one). */
function getWithHost(origin, path, host) {
  const { hostname, port } = new URL(origin)
  return new Promise((resolveGet, reject) => {
    const req = httpRequest({ hostname, port, path, method: 'GET', headers: { Host: host } }, (res) => {
      let body = ''
      res.setEncoding('utf8')
      res.on('data', (chunk) => (body += chunk))
      res.on('end', () => resolveGet({ status: res.statusCode, cache: res.headers['x-backgold-cache'], body }))
    })
    req.on('error', reject)
    req.end()
  })
}

// ── Build id and Lighthouse ──────────────────────────────────────────────────

/** The build id @backgold/astro's integration baked into the built Worker (its options module). */
function builtId(siteDir) {
  for (const file of filesUnder(join(siteDir, 'dist/server'))) {
    const id = /["']?buildId["']?\s*:\s*["']([^"']*)["']/.exec(readFileSync(file, 'utf8'))?.[1]
    if (id !== undefined) return id
  }
  throw new Error('No buildId in the built Worker')
}

/** The Chrome at CHROME_BIN, for what `why` names, or a failure that says why there is none. */
function chromeBin(why) {
  const chrome = process.env.CHROME_BIN
  if (!chrome) throw new CheckFailed(`${why} needs Chrome: set CHROME_BIN to a Chrome or Chromium executable (the starter-template CI image sets it)`)
  try {
    accessSync(chrome, fsConstants.X_OK)
  } catch {
    throw new CheckFailed(`${why} needs Chrome: CHROME_BIN=${chrome} is not an executable file`)
  }
  return chrome
}

/**
 * A headless Chrome driven over the DevTools protocol with node's own
 * WebSocket, every https request blocked so it reads only the Worker and the
 * fixture api. `open(url, scheme)` loads a page with the system's colour
 * scheme (`light` or `dark`) and reduced motion emulated;
 * `evaluate(expression)` is the expression's value there, awaited.
 */
async function headlessChrome(chrome) {
  const profile = mkdtempSync(join(work, 'chrome-'))
  const child = spawn(
    chrome,
    ['--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'],
    { stdio: ['ignore', 'ignore', 'pipe'], detached: true },
  )
  children.add(child)
  try {
    const endpoint = await new Promise((resolveEndpoint, reject) => {
      let output = ''
      const timer = setTimeout(() => reject(new Error(`Chrome opened no DevTools port in 30 seconds\n${output}`)), 30000)
      child.stderr.on('data', (chunk) => {
        output += chunk
        const found = /DevTools listening on (ws:\/\/\S+)/.exec(output)
        if (found) {
          clearTimeout(timer)
          resolveEndpoint(found[1])
        }
      })
      child.once('exit', (code) => {
        clearTimeout(timer)
        reject(new Error(`Chrome exited with ${code}\n${output}`))
      })
    })
    const socket = new WebSocket(endpoint)
    await new Promise((opened, failed) => {
      socket.onopen = opened
      socket.onerror = () => failed(new Error(`could not connect to Chrome at ${endpoint}`))
    })
    let nextId = 1
    const pending = new Map()
    const waiting = []
    /** Every address the page asked for (Network.requestWillBeSent), in order, for `requested()`. */
    const requested = []
    socket.onmessage = ({ data }) => {
      const message = JSON.parse(data)
      if (message.method === 'Network.requestWillBeSent') requested.push(message.params.request.url)
      if (message.id !== undefined && pending.has(message.id)) {
        const { done, failed } = pending.get(message.id)
        pending.delete(message.id)
        if (message.error) failed(new Error(`Chrome: ${message.error.message}`))
        else done(message.result)
        return
      }
      const waiter = waiting.find((w) => w.method === message.method && w.sessionId === message.sessionId)
      if (waiter) {
        waiting.splice(waiting.indexOf(waiter), 1)
        waiter.done(message.params)
      }
    }
    const send = (method, params = {}, sessionId) =>
      new Promise((done, failed) => {
        const id = nextId++
        pending.set(id, { done, failed })
        socket.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }))
      })
    const next = (method, sessionId, seconds) =>
      new Promise((done, failed) => {
        const waiter = { method, sessionId, done }
        waiting.push(waiter)
        setTimeout(() => {
          if (!waiting.includes(waiter)) return
          waiting.splice(waiting.indexOf(waiter), 1)
          failed(new Error(`Chrome sent no ${method} in ${seconds} seconds`))
        }, seconds * 1000)
      })
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
    await send('Page.enable', {}, sessionId)
    await send('Network.enable', {}, sessionId)
    await send('Network.setBlockedURLs', { urls: ['https://*'] }, sessionId)
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }, sessionId)
    return {
      /** The viewport's width in CSS pixels (phones below 768 emulate a mobile device). */
      async width(width) {
        await send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 768 }, sessionId)
      },
      async open(url, scheme) {
        await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }, { name: 'prefers-reduced-motion', value: 'reduce' }] }, sessionId)
        const loaded = next('Page.loadEventFired', sessionId, 60)
        await send('Page.navigate', { url }, sessionId)
        await loaded
      },
      /** The whole page as a PNG at `file`. */
      async shot(file) {
        const { cssContentSize } = await send('Page.getLayoutMetrics', {}, sessionId)
        const { data } = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: cssContentSize.width, height: cssContentSize.height, scale: 1 } }, sessionId)
        writeFileSync(file, Buffer.from(data, 'base64'))
      },
      /** The addresses the page asked for since the last call (every frame, script, style, font, image and fetch). */
      requested() {
        return requested.splice(0)
      },
      async clearCookies() {
        await send('Network.clearBrowserCookies', {}, sessionId)
      },
      async evaluate(expression) {
        const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, sessionId)
        if (exceptionDetails) throw new Error(`in the page: ${exceptionDetails.exception?.description ?? exceptionDetails.text}`)
        return result.value
      },
      async close() {
        socket.close()
        await killTree(child)
      },
    }
  } catch (error) {
    await killTree(child)
    throw error
  }
}

/**
 * Runs after the configured checks, against the same Worker, as it is left:
 * the webhook moved the content version to 185 and revalidate made the Worker
 * re-read it, so home is cached under that version (the last check read it)
 * and the entry page is not: it renders cold, reading the fixture api while
 * Lighthouse loads it. Nothing is warmed first; a cold entry page must score.
 */
async function checkLighthouse(origin, chrome, fixture) {
  log(`\nLighthouse ${LIGHTHOUSE_VERSION} (each category must be at least ${LIGHTHOUSE_MIN})`)
  // On the candidate template, its starter home too (Hero · sunburst, Countdown · tiles).
  for (const path of ['/', '/blog/levy-explained', ...(CANDIDATE ? ['/candidate-home'] : [])]) {
    const report = join(work, `lighthouse${path.replace(/\W+/g, '-')}.json`)
    const before = fixture.count()
    await runAsync(
      'npx',
      [
        '--yes',
        `lighthouse@${LIGHTHOUSE_VERSION}`,
        `${origin}${path}`,
        '--chrome-flags=--headless=new --no-sandbox',
        '--only-categories=performance,accessibility,seo',
        '--output=json',
        `--output-path=${report}`,
        '--quiet',
      ],
      work,
      // Lighthouse's launcher finds Chrome through CHROME_PATH (the CLI has no
      // chrome-path option); without it, it searches the system and fails on an
      // image whose Chromium is not on a standard path.
      { CHROME_PATH: chrome },
    )
    log(`  the fixture api answered ${fixture.count() - before} request(s) while Lighthouse loaded ${path}`)
    const { categories } = JSON.parse(readFileSync(report, 'utf8'))
    const scores = ['performance', 'accessibility', 'seo'].map((name) => [name, Math.round((categories[name]?.score ?? 0) * 100)])
    log(`  ${path}: ${scores.map(([name, score]) => `${name} ${score}`).join(', ')}`)
    for (const [name, score] of scores) check(score >= LIGHTHOUSE_MIN, `${path} ${name} is ${score} (at least ${LIGHTHOUSE_MIN})`)
  }
}


// ── The kitchen sink, checked section by section ─────────────────────────────

const decode = (html) =>
  html
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')

/** Each `data-type` section of a page and its markup, in page order. */
function sectionsOf(html) {
  const main = html.slice(html.indexOf('<main'), html.lastIndexOf('</main>'))
  const starts = [...main.matchAll(/<section\b[^>]*\bdata-type="([^"]+)"/g)]
  return starts.map((m, i) => ({ type: m[1], html: main.slice(m.index, starts[i + 1]?.index ?? main.length) }))
}

/**
 * The kitchen sink's events as the EventsList shows them: in each event's own
 * zone with its short name, daylight and standard time alike, so a UTC
 * evening lands on the zone's day; a zone Intl rejects falls back to UTC.
 */
const EVENT_WHEN = {
  evt_1: 'Thursday, October 15, 2026 at 6:00 PM CDT',
  evt_2: 'Saturday, October 17, 2026 at 9:00 AM CDT',
  evt_3: 'Monday, October 19, 2026 at 7:00 PM CDT',
  evt_4: 'Wednesday, January 13, 2027 at 6:30 PM CST',
  evt_5: 'Thursday, October 22, 2026 at 11:00 PM UTC',
}

/** The text a data section must show for each of its rows, by block type. */
const literal = (value) => typeof value === 'string' && value !== '' && !value.startsWith('auto:')
const ROW_TEXT = {
  Issues: (i) => [i.title],
  StatCards: (i) => (literal(i.value) ? [i.value, i.label] : []),
  QuoteStrip: (i) => [i.quote],
  Map: (i) => [i.region],
  MovementMap: (i) => (literal(i.value) ? [i.value, i.label] : []),
  MovementTicker: (i) => (literal(i.value) ? [i.value, i.label] : []),
  EventsList: (i) => [i.title, EVENT_WHEN[i.id]],
  Collection: (i) => [i.title],
  ContentPost: (i) => [i.title],
  PlatformPlanks: (i) => [i.title, ...(i.planks ?? []).map((p) => p.headline)],
  CandidateRoster: (i) => [i.name],
  TeamGrid: (i) => [i.name ?? i.role],
  Progress: (i) => [`$${Math.round(i.raised_cents / 100).toLocaleString('en-US')}`],
  VoterTools: (i) => [i.label],
  SampleBallot: (i) => [i.name ?? i.office],
  Scorecard: (i) => [i.bill ?? i.name],
  // The offer's name and the program's first benefit; prices are the template's own words over the *_cents columns.
  Membership: (i) => [i.name, ...(i.benefits ?? []).slice(0, 1)],
  Faq: (i) => [i.question],
  Comparison: (i) => [i.issue, i.us, i.them, i.them2],
  Stories: (i) => [i.title],
  // Sections batch 3: the Hero's words are its rotating layout's and the
  // ladder's rungs QuickDonate's ladder layout's; the defaults draw neither.
  Hero: () => [],
  QuickDonate: () => [],
  ShareKit: (i) => [i.network, i.text],
  Financials: (i) => [i.category, i.amount],
  // About's credential rows are its portrait and books layouts' words; the default draws none.
  About: () => [],
  Services: (i) => [i.name],
  CaseStudies: (i) => [i.title],
  Resources: (i) => [i.title],
  Pathways: (i) => [i.title],
  Portfolio: (i) => [i.title],
  // The kit layout lists the downloads; talks, appearances and mentions are the speaker and press layouts'.
  MediaKit: (i) => (i.kind === 'asset' ? [i.title] : []),
  Booking: (i) => [i.name],
  Classroom: (i) => [i.title],
  // Each place's name, address (`location`) and label; a placed one's pin is drawn in the browser.
  Locations: (i) => [i.name, i.location, i.label],
  Countdown: () => [],
  Leaderboard: () => [],
  SocialFeed: () => [],
  PetitionDistricts: (i) => [...i.districts.flatMap((d) => [`${i.label_kind === 'ward' ? 'Ward' : 'District'} ${d.label}`, d.few ? 'Fewer than 10' : d.count.toLocaleString('en-US')]), 'Elsewhere'],
  PetitionRecruiters: (i) => [i.name, `${i.count.toLocaleString('en-US')} ${i.count === 1 ? 'signer' : 'signers'}`],
  PetitionOfficials: (i) => [...i.officials.flatMap((o) => [o.name, o.title, o.stance && (o.source_label ?? 'Source')]), i.event?.name, i.event?.label],
  Blog: () => [],
}
/**
 * Data blocks whose rows the Content API never carries (their live rows stay
 * in BackGold); the starter renders nothing for them rather than an empty shell.
 */
const ALWAYS_EMPTY = ['Leaderboard', 'SocialFeed']

async function checkKitchenSink(origin, kitchen, disclaimer) {
  log('\nKitchen sink: one section of every type, made by the api projection')
  const res = await get(origin, '/kitchen-sink')
  const html = await res.text()
  check(res.status === 200, `GET /kitchen-sink is 200 (got ${res.status})`)
  check(tags(html, 'h1').length === 1, `it has exactly one <h1> (found ${tags(html, 'h1').length})`)
  check(html.includes(disclaimer), 'it shows the disclaimer')

  const rendered = sectionsOf(html)
  const types = Object.entries(kitchen.blocks).filter(([type, spec]) => spec.role !== 'chrome' && !kitchen.conventionSections.has(type))
  const failures = []
  for (const [type, spec] of types) {
    const section = kitchen.sections.find((s) => s.type === type)
    if (!section) {
      failures.push(`${type}: the projection made no section`)
      continue
    }
    const found = rendered.filter((r) => r.type === type)
    if (ALWAYS_EMPTY.includes(type)) {
      if (found.length !== 0 || section.data?.items.length !== 0) failures.push(`${type}: expected no rows and no section`)
      continue
    }
    if (found.length !== 1) {
      failures.push(`${type}: ${found.length} sections rendered`)
      continue
    }
    const markup = found[0].html
    const text = decode(markup.replace(/<script\b[\s\S]*?<\/script>/g, ' ').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ')
    const bad = /\b(undefined|null|NaN)\b|\[object Object\]/.exec(text) ?? /="(undefined|null|NaN|\[object Object\])"/.exec(markup)
    if (bad) failures.push(`${type}: renders the literal ${JSON.stringify(bad[0])}`)
    const heading = section.copy.heading ?? section.copy.title ?? section.copy.headline
    if (heading && !text.includes(heading)) failures.push(`${type}: heading ${JSON.stringify(heading)} missing`)

    if (spec.role === 'compliance') {
      const frames = tags(markup, 'iframe')
      const own = /<(form|input|button|select|textarea)\b/.exec(markup)
      if (own) failures.push(`${type}: renders a <${own[1]}> of its own`)
      if (section.embed?.iframe) {
        // A template on the kit asks the frame to wear the site: the same address with its layout and look appended.
        // A Petition on a template that draws its text beside the sheet also asks the frame to collapse the text.
        const extra = type === 'Petition' && DRAWS_PETITION_TEXT ? '&amp;text=collapsed' : ''
        if (frames.length !== 1 || !carriesFrame(frames[0], section.embed.iframe, '[a-z_]+', extra)) failures.push(`${type}: expected one iframe of ${section.embed.iframe}, found ${frames.length}`)
        if (type === 'Petition') {
          // The petition's text after the sheet (and the frame told to collapse
          // its copy), or neither. The asks are the page's Issues band's and the
          // legal note the frame's: the page draws neither.
          const at = markup.indexOf('data-petition-text')
          const prose = decode(KITCHEN_PETITION.text_html.replace(/<[^>]*>/g, ''))
          if (DRAWS_PETITION_TEXT) {
            if (at === -1 || !text.includes(prose)) failures.push("Petition: expected the petition's text beside the sheet")
            if (at !== -1 && markup.indexOf('<iframe') > at) failures.push('Petition: expected the sheet before the text in the page, so a phone reads the heading, the sheet, then the text')
            if (!/What you(’|')re signing/i.test(text)) failures.push('Petition: expected the "What you’re signing" line over the text')
            const repeated = ['Vote in public', 'This petition asks for a public vote and nothing else.'].filter((w) => text.includes(w))
            if (repeated.length) failures.push(`Petition: draws the asks or the legal note on the page (${JSON.stringify(repeated)})`)
          } else if (at !== -1 || /[?&;]text=/.test(frames[0] ?? '')) {
            failures.push('Petition: draws the petition text or sends text= on a template that does not')
          }
        }
      } else if (section.embed?.mount) {
        const mount = Object.entries(section.embed.mount).every(([name, value]) => markup.includes(value === '' ? ` ${name}` : `${name}="${value}"`))
        if (frames.length !== 0 || !mount || !markup.includes(`src="${section.embed.script}"`)) failures.push(`${type}: expected its mount container and script`)
      } else if (frames.length !== 0) {
        failures.push(`${type}: has no embed but renders an iframe`)
      }
      continue
    }

    // A Hero with its capture on frames BackGold's form below its words (on
    // the kit, through ModuleFrame as a card wearing the site).
    if (type === 'Hero') {
      const frames = tags(markup, 'iframe')
      const want = section.embed?.iframe ? 1 : 0
      if (frames.length !== want || (want && !carriesFrame(frames[0], section.embed.iframe, 'card'))) {
        failures.push(`Hero: expected ${want} iframe(s)${want ? ` of ${section.embed.iframe}` : ''}, found ${frames.length}`)
      }
      if (!want) failures.push('Hero: the kitchen sink hero has its capture on, so it must carry an embed')
    }

    const rowText = ROW_TEXT[type]
    // A component must show every column. The starter draws the kit-only
    // types through DefaultSection, which shows the heading and the row
    // fields it knows, not each column the kit's component draws.
    const plainFallback = !ON_KIT && kitchen.kitOnly.has(type)
    if (section.data && !rowText && !plainFallback) {
      failures.push(`${type}: a data block with no row rule in starter-e2e.mjs ROW_TEXT`)
      continue
    }
    if (!plainFallback && rowText) {
      for (const item of section.data?.items ?? []) {
        for (const want of rowText(item)) if (want && !text.includes(want)) failures.push(`${type}: row text ${JSON.stringify(want)} missing`)
      }
    }
  }
  check(failures.length === 0, `every non-chrome block type renders as its projection says (${types.length} types)${failures.length ? `:\n      ${failures.join('\n      ')}` : ''}`)
  check(rendered.length === types.length - ALWAYS_EMPTY.length, `no section renders twice or unasked (${rendered.length} sections)`)
  if (ON_KIT) {
    // Three places with coordinates, numbered, and one listed with no pin, its directions to its address; showVenue adds nothing on a site bound to no event.
    const places = rendered.find((r) => r.type === 'Locations')?.html ?? ''
    check(
      [...places.matchAll(/\bdata-n="(\d+)"/g)].map((m) => m[1]).join(',') === '1,2,3' &&
        (places.match(/<li class="loc-row"/g) ?? []).length === 4 &&
        /<div class="loc-map"[^>]*data-locations-map/.test(places) &&
        !/>Venue</.test(places) &&
        /<a class="text-link" href="https:\/\/hotels\.example\.org\/plaza-tower"[^>]*>Book a room<span class="visually-hidden"[^>]*>: Plaza Tower Hotel<\/span><\/a>/.test(places) &&
        places.includes('href="https://www.google.com/maps/dir/?api=1&amp;destination=31.7593%2C-106.4895"') &&
        places.includes('href="https://www.google.com/maps/dir/?api=1&amp;destination=300%20Kansas%20Street%2C%20El%20Paso%2C%20TX%2079901"'),
      'Locations: three pinned places numbered 1 to 3 beside the map with directions to each, the row link in its own words, the fourth listed with no pin and directions to its address, and no venue on a site bound to no event',
    )
  }
}

/**
 * The starter's /every-section (each template section it draws, with rows)
 * and /every-section-empty (the same with headings alone, which draws none),
 * and the notice /preview puts after a type the starter has no component for.
 */
async function checkEverySection(origin) {
  log('\nThe starter’s own components for the template sections')
  const res = await get(origin, '/every-section')
  const html = await res.text()
  check(res.status === 200, `GET /every-section is 200 (got ${res.status})`)
  const rendered = sectionsOf(html)
  check(
    rendered.map((r) => r.type).join() === EVERY_SECTION.map((s) => s.type).join(),
    `it draws each of its ${EVERY_SECTION.length} sections once, in order (${rendered.length} drawn)`,
  )
  const failures = []
  EVERY_SECTION.forEach((section, i) => {
    const markup = rendered[i].html
    const text = plain(markup)
    const levels = [...markup.matchAll(/<h([1-6])\b/g)].map((m) => Number(m[1]))
    if (!decode(markup).includes(`>${section.copy.heading}</h2>`)) failures.push(`${section.id}: heading missing`)
    if (levels.some((level, n) => level > (levels[n - 1] ?? 1) + 1)) failures.push(`${section.id}: heading levels skip (${levels.join(' ')})`)
    if (/<(form|input|select|textarea)\b/.test(markup)) failures.push(`${section.id}: draws a form of its own`)
    if (section.id === 'Financials-report') return
    for (const row of section.data?.items ?? []) {
      for (const want of ROW_TEXT[section.type](row)) if (want && !text.includes(want)) failures.push(`${section.id}: row text ${JSON.stringify(want)} missing`)
    }
  })
  check(failures.length === 0, `each with its heading and its rows, its headings in order and no form of its own${failures.length ? `:\n      ${failures.join('\n      ')}` : ''}`)

  const words = (type) => plain(rendered.find((r) => r.type === type).html)
  const markup = (type) => decode(rendered.find((r) => r.type === type).html)
  check(['$2,500', '$4,500/mo', '15% of spend', '3-month minimum'].every((w) => words('Services').includes(w)), 'Services: prices and terms as typed')
  const meetings = EVERY_SECTION.find((s) => s.type === 'Booking').data.items
  check(
    meetings.every((m) => markup('Booking').includes(`href="${m.url}"`)) && words('Booking').includes('Free') && words('Booking').includes('$250') && words('Booking').includes('15 min · Video call'),
    'Booking: each meeting type links to its BackGold booking page, with its length, place and price',
  )
  check(
    ['$19.71 a month', '$25 a year', '$500 once, for life'].every((w) => words('Membership').includes(w)) && /<a class="button" href="[^"]*\/join"/.test(markup('Membership')),
    'Membership: every price to the cent, and the join page’s link',
  )
  check(/href="[^"]*\/donate\?amount=50"/.test(markup('QuickDonate')) && /href="[^"]*\/donate\?frequency=monthly"/.test(markup('QuickDonate')), 'QuickDonate: each amount, and monthly, handed to the donate page')
  const faq = jsonLdBlocks(rendered.find((r) => r.type === 'Faq').html).flatMap((block) => JSON.parse(block)).find((block) => block['@type'] === 'FAQPage')
  check(faq?.mainEntity.length === 4 && /<details class="faq-item" open/.test(markup('Faq')), 'Faq: the first answer open, and the questions as FAQPage data')
  const report = plain(rendered.at(-1).html)
  check(
    ['Third quarter 2026', 'July 1, 2026 to September 30, 2026', 'Amended', '$18,400.50', '-$1,200', 'The books were reviewed by two members.', '$4,125', 'Not tracked', 'Second quarter 2026'].every((w) => report.includes(w)) && !report.includes('A typed row'),
    'Financials from the treasurer’s report: the newest statement as published, the older one listed, no typed row',
  )

  const empty = await (await get(origin, '/every-section-empty')).text()
  const left = sectionsOf(empty).map((s) => s.type)
  check(empty.includes('<h1>Every section, empty</h1>') && left.length === 0, `with headings alone every one draws nothing${left.length ? ` (drawn: ${left.join(', ')})` : ''}`)

  const notice = 'No component for InventedType: add src/components/sections/InventedType.astro'
  const draft = await (await get(origin, `/preview?bg_preview=${PREVIEW_TOKEN}&path=/`)).text()
  check(draft.split(notice).length === 2 && draft.split('No component for').length === 2, '/preview names the one type the starter has no component for, and no frame')
  const published = await (await get(origin, '/kitchen-sink')).text()
  check(!published.includes('No component for'), 'a published page carries no such notice')
}

/**
 * /petition-sections, /petition-sections-empty and /movement-frames
 * (starterSections): the petition's three sections drawn from their rows with
 * no frame, though each is sent one; the movement sections' frames; and a
 * section's anchor id.
 */
async function checkStarterSections(origin, fixture, chrome) {
  log('\nThe starter’s petition sections, movement frames and anchor ids')
  const res = await get(origin, '/petition-sections')
  const html = await res.text()
  const drawn = sectionsOf(html)
  check(
    res.status === 200 && drawn.map((s) => s.type).join() === 'PetitionDistricts,PetitionRecruiters,PetitionOfficials,PetitionOfficials,PetitionOfficials' && tags(html, 'iframe').length === 0,
    `/petition-sections draws its five petition sections and no iframe (${res.status}, ${drawn.length} drawn)`,
  )
  const [districts, recruiters, officials, pastEvent, quiet] = drawn.map((s) => ({ html: s.html, text: plain(s.html) }))

  const bars = [...districts.html.matchAll(/<li([^>]*)>([\s\S]*?)<\/li>/g)].map(([, attributes, row]) => ({
    few: /districts-few/.test(attributes),
    words: plain(row),
    width: /class="districts-bar"[^>]*style="width:([\d.]+)%"/.exec(row)?.[1] ?? null,
  }))
  const counts = DRIVE_DISTRICTS.districts
  check(
    bars.length === counts.length && bars.every((bar, i) => bar.words.startsWith(`District ${i + 1}`) && (counts[i].few || (bar.words.includes(`${counts[i].count} signers`) && bar.width === ((counts[i].count / 520) * 100).toFixed(1)))),
    'PetitionDistricts: every district in the city’s order, its count in words beside a bar scaled to the largest',
  )
  const few = bars.filter((_, i) => counts[i].few)
  check(
    few.length === 2 && few.every((bar) => bar.few && bar.width === null && bar.words.includes('Fewer than 10')) && districts.text.includes('once it has ten signers'),
    'PetitionDistricts: a district under ten signers says so in words, its mark with no width of its own',
  )
  check(districts.text.includes('2,350 of 3,413 live in Pine Valley.') && districts.text.includes('Elsewhere 1,063'), 'PetitionDistricts: how many are placed, and how many live elsewhere')
  check(
    DRIVE_RECRUITERS.every((r) => recruiters.text.includes(`${r.rank} ${r.name} brought ${r.count} ${r.count === 1 ? 'signer' : 'signers'}`)),
    'PetitionRecruiters: each neighbor by name as sent, with how many they brought, the most first',
  )

  const standings = (markup) => [...markup.matchAll(/<h[34]\b[^>]*data-stance="(\w+)"[^>]*>([\s\S]*?)<\/h[34]>/g)].map(([, key, inside]) => `${key}: ${plain(inside)}${/<path d="[^"]+"/.test(inside) ? ' + shape' : ''}`)
  check(
    standings(officials.html).join('; ') === 'supports: 3 support + shape; opposes: 2 oppose + shape; unsaid: 6 have not said + shape',
    `PetitionOfficials: three groups, each marked with a shape and words (${standings(officials.html).join('; ')})`,
  )
  const positions = DRIVE_OFFICIALS.officials.filter((o) => o.stance)
  check(
    positions.every((o) => new RegExp(`<a href="${o.source_url}"[^>]*>${o.source_label ?? 'Source'}<span class="visually-hidden"> for ${o.name}`).test(officials.html)) && (officials.html.match(/example\.org\/minutes/g) ?? []).length === positions.length,
    'PetitionOfficials: every position with the link it rests on, and no link for an official who has not said',
  )
  check(
    officials.text.includes('Public Safety Committee: ALPR contract renewal') && /at 1:00 PM CST|at 2:00 PM CDT/.test(officials.text) && officials.html.includes('href="https://app.backgold.com/e/pine-valley/public-safety-committee"'),
    'PetitionOfficials: the next event in its own time zone, with the link to its page',
  )
  check(
    !quiet.html.includes('data-petition-event') && standings(quiet.html).join() === 'unsaid: 1 has not said + shape',
    'PetitionOfficials: no event when showHearing is off, and a position with no source is not marked',
  )
  const levels = [...html.matchAll(/<h([1-6])\b/g)].map((m) => Number(m[1]))
  check(levels.filter((l) => l === 1).length === 1 && levels.every((l, i) => l <= (levels[i - 1] ?? 0) + 1), `one <h1>, and no heading level skipped (${levels.join(' ')})`)

  check(/<section id="who-signed"[^>]*data-type="PetitionDistricts"/.test(html), 'a section’s anchor id is its id')
  check(!/<section[^>]*\bid=/.test(recruiters.html) && !html.includes('onclick='), 'an anchor id BackGold would not accept is left off')

  const empty = await get(origin, '/petition-sections-empty')
  const nothing = await empty.text()
  check(empty.status === 200 && sectionsOf(nothing).length === 0 && !nothing.includes('Who has signed') && tags(nothing, 'iframe').length === 0, 'with nothing to show yet, none of the three draws anything, heading and frame included')

  const moving = await (await get(origin, '/movement-frames')).text()
  const sections = sectionsOf(moving)
  const framed = [
    ['movement-map/lp_sections/map', 'Cameras on our streets', 'the-map'],
    ['movement-ticker/lp_sections/ticker', 'Live from the movement', 'the-feed'],
    ['movement-ticker/lp_sections/ticker-untitled', 'Live activity', null],
  ]
  check(sections.length === 5, `/movement-frames draws its five movement sections (${sections.length} drawn)`)
  check(
    framed.every(([address, title], i) => {
      const [frame, ...more] = tags(sections[i].html, 'iframe')
      return more.length === 0 && frame?.includes(`src="https://api.backgold.com/embed/${address}"`) && frame.includes(`title="${title}"`)
    }),
    'MovementMap and MovementTicker with an embed place BackGold’s frame, titled with the section’s heading or a plain name',
  )
  // The text a framed section writes, its scripts and styles aside.
  const written = framed.map((_, i) => plain(sections[i].html.replace(/<style\b[\s\S]*?<\/style>/g, '')))
  check(written.every((words) => words === '') && framed.every((_, i) => !/<h[1-6]\b|<a\b/.test(sections[i].html)), `and write no heading, figure or source of their own beside it (${JSON.stringify(written)})`)
  check(framed.every(([, , id], i) => (/<section\b[^>]*\sid="([^"]*)"/.exec(sections[i].html)?.[1] ?? null) === id), 'a framed section carries its anchor id')
  const [mapFigures, tickerFigures] = sections.slice(3).map((s) => s.html)
  check(
    [mapFigures, tickerFigures].every((markup) => tags(markup, 'iframe').length === 0 && plain(markup).includes('17 Counties with cameras') && !markup.includes('auto:') && !markup.includes('Counted live')) &&
      mapFigures.includes('>Cameras on our streets</h2>') && plain(mapFigures).includes('Mapped') && mapFigures.includes('href="https://www.openstreetmap.org"') && !mapFigures.includes('Plate readers') &&
      tickerFigures.includes('>Live from the movement</h2>'),
    'with no embed, each draws its heading and the figures the organization wrote, the map its source too, with no live figure or legend row among them',
  )

  if (!chrome) return log('  (no CHROME_BIN: how far off the event is was not read in a browser)')
  const browser = await headlessChrome(chrome)
  try {
    await browser.open(`${origin}/petition-sections`, 'light')
    const cards = await browser.evaluate(`[...document.querySelectorAll('[data-petition-event]')].map((card) => card.hidden ? 'hidden' : card.querySelector('[data-petition-event-soon]').textContent)`)
    check(cards.length === 2 && /^in 2[456] days$/.test(cards[0]) && cards[1] === 'hidden', `in the browser, the event says how far off it is, and one whose day is past is taken away (${cards.join(', ')})`)
    const marks = await browser.evaluate(`[...document.querySelectorAll('.districts-few .districts-bar')].map((bar) => bar.getBoundingClientRect().width)`)
    check(marks.length === 2 && marks.every((width) => width === 10), `the small districts' marks are one length (${marks.join(', ')})`)
    for (const width of [375, 1280]) {
      await browser.width(width)
      const wide = await browser.evaluate('document.documentElement.scrollWidth')
      check(wide <= width, `/petition-sections fits a ${width}px screen (${wide}px)`)
    }
  } finally {
    await browser.close()
  }
}

// ── The starter's courses ────────────────────────────────────────────────────

/** The preview link of a course whose title is being edited (GET /preview/:token, an entry's draft). */
const COURSE_PREVIEW_TOKEN = 'tok_e2e_course'
const courseDraft = (course, areas) => ({ entry: { ...courseEntry(course), title: 'Reading the Budget, Revised', body: { markdown: '' }, fields: {} }, areas })

/** A handout, as the api lists a lesson's or a course's `materials`. */
const HANDOUT = { title: 'Budget worksheet', url: 'https://api.backgold.com/api/media-files/med_worksheet.pdf', file_name: 'worksheet.pdf', content_type: 'application/pdf', size_bytes: 184320 }

/**
 * The starter's organization teaches: the fixture's courses (the budget
 * course with a workbook, and a handout for each of its lessons), one with no
 * lessons yet and one free lesson on YouTube, beside a page at /join. Any
 * other template's data is returned as it is.
 */
function withStarterCourses(data) {
  if (TEMPLATE_NAME !== 'astro-starter') return data
  const open = { publish_at: '2026-09-05T12:00:00.000Z', updated_at: '2026-09-05T12:00:00.000Z', hero: null, access: 'public', locked: false, lock: null, progress: null, body: { markdown: '' }, materials: [] }
  const lesson = { id: 'les_welcome', slug: 'welcome', title: 'Welcome', summary: null, url: '/courses/first-look/welcome', hero: null, duration_seconds: null, position: 1, access: 'public', locked: false, lock: null, completed: false, completed_at: null, position_seconds: null }
  const courses = [
    {
      ...ACADEMY_COURSE,
      hero: { url: 'https://api.backgold.com/api/media-files/med_course-cover' },
      materials: [{ ...HANDOUT, title: 'Course workbook' }],
      handouts: [HANDOUT, { ...HANDOUT, title: 'Not a link', url: 'javascript:alert(1)' }],
    },
    { ...ACADEMY_MEMBERS_COURSE, materials: [] },
    { ...open, id: 'crs_soon', slug: 'coming-soon', title: 'Coming Soon', summary: 'The first lesson is being filmed.', url: '/courses/coming-soon', lesson_count: 0, total_seconds: null, lessons: [] },
    // A slug this site asks no lessons for (src/lib/courses.ts).
    { ...open, id: 'crs_dotted', slug: 'budget-v2.0', title: 'The Budget, Second Edition', summary: 'The new edition of the budget course.', url: '/courses/budget-v2.0', lesson_count: 0, total_seconds: null, lessons: [] },
    // The video the Content API's own example names.
    { ...open, id: 'crs_first', slug: 'first-look', title: 'A First Look', summary: null, url: '/courses/first-look', lesson_count: 1, total_seconds: null, lessons: [lesson], imported: 'https://www.youtube.com/watch?v=pV7c4Lh2TmQ' },
  ]
  const home = data.pages[0]
  const join = { ...home, id: 'lp_join', slug: 'join', title: 'Join', url: '/join', is_home: false, takes_donations: false }
  return {
    ...withCourseEntries(data, courses),
    courses,
    pages: [...data.pages, join],
    page: (slug, headline) => {
      if (slug !== 'join') return data.page(slug, headline)
      const every = data.page('every-section', headline)
      return { ...every, page: { ...every.page, id: 'lp_join', slug, title: 'Join', url: '/join' }, sections: EVERY_SECTION.filter((s) => s.type === 'Membership') }
    },
  }
}

/**
 * The starter's courses both ways a site on it runs: on a site key, signing
 * visitors in through its own /auth/ routes, and as BackGold hosts it
 * (first-party, on a Worker of its own against the same fixture), through
 * @backgold/astro's /_backgold/ routes with no key.
 */
async function checkStarterCourses(origin, fixture, chrome) {
  await checkCoursePages(origin, fixture, { hosted: false })
  const hosted = await startFirstPartyWorker(join(work, 'site'), fixture, 'courses')
  try {
    await checkCoursePages(hosted.origin, fixture, { hosted: true })
  } finally {
    await killTree(hosted.child)
  }
  check(!readFileSync(join(work, 'wrangler-courses.log'), 'utf8').includes(WEBHOOK_SECRET), 'no secret reached the hosted Worker’s log')
  if (chrome) await checkCourseLook(origin, fixture, chrome)
}

/** The syllabus, a lesson, the locked lessons' doors and saved progress in the HTML alone, signed out and signed in. */
async function checkCoursePages(origin, fixture, { hosted }) {
  log(`\nThe starter’s courses, ${hosted ? 'as BackGold hosts it (/_backgold/)' : 'on site keys (/auth/)'}`)
  const base = hosted ? '/_backgold' : '/auth'
  const back = hosted ? 'return' : 'to'
  const signInTo = (path, title) => `${base}/sign-in?${new URLSearchParams({ [back]: path, title })}`
  const linked = (html, href) => html.includes(`href="${href.replace(/&/g, '&amp;')}"`)
  const read = async (path, reader = get) => {
    const res = await reader(origin, path)
    const html = await res.text()
    return { status: res.status, html, words: plain(html.slice(html.indexOf('<main'), html.lastIndexOf('</main>'))), cache: res.headers.get('cache-control') ?? '', edge: res.headers.get('x-backgold-cache') }
  }
  const unstored = (page) => /no-store/.test(page.cache) && page.edge === null
  const levy = lessonAt('the-levy-line')
  const notes = 'Where each dollar of the levy lands.'

  // The other set of routes answers 404, so a page that linked to it would strand the visitor.
  const other = await get(origin, `${hosted ? '/auth' : '/_backgold'}/sign-in`)
  check(other.status === 404, `${hosted ? '/auth/' : '/_backgold/'} answers 404 here (${other.status})`)

  let page = await read(courseAt)
  check(page.status === 200 && /<h1[^>]*>Reading the Budget<\/h1>/.test(page.html) && tags(page.html, 'h1').length === 1, `a course's page is its syllabus, the course its one <h1> (${page.status})`)
  const hrefs = ACADEMY_COURSE.lessons.map((l) => l.url)
  check(hrefs.every((href) => linked(page.html, href)), 'with a link to every lesson')
  check(['Free · 5:00', 'Sign in to open · 7:00', 'For members · 7:00', '3 lessons · 19 min'].every((w) => page.words.includes(w)), 'each with what it takes to open it and its length')
  check(linked(page.html, signInTo(courseAt, 'Reading the Budget')) && !/<progress\b/.test(page.html) && !page.words.includes('Course workbook'), 'signed out, a way to sign in, no progress, and no materials of a course not open to them')
  for (const href of [...hrefs, '/courses', ...ACADEMY_MEMBERS_COURSE.lessons.map((l) => l.url)]) {
    const { status } = await read(href)
    check(status === 200, `${href} is 200 (${status})`)
  }
  page = await read(lessonAt('no-such-lesson'))
  check(page.status === 404, `a lesson the course does not have is the 404 (${page.status})`)

  page = await read('/courses/coming-soon')
  check(page.status === 200 && page.words.includes('The first lesson is being filmed.') && page.words.includes('No lessons published yet.') && page.words.includes('0 lessons'), 'a course with no lessons says so')
  check(!/class="lesson-list"|<progress\b|class="button"/.test(sectionsOf(page.html).find((s) => s.type === 'Course').html) && !/\b(undefined|null|NaN)\b/.test(page.words), 'and draws no empty list, no bar and no button')

  page = await read('/courses/budget-v2.0')
  check(page.status === 200 && tags(page.html, 'h1').length === 1 && /<h1[^>]*>The Budget, Second Edition<\/h1>/.test(page.html) && page.words.includes('The new edition of the budget course.') && !/class="lesson-list"/.test(page.html), `a course whose slug its lessons cannot be read by is drawn as its entry, with one <h1> (${page.status})`)

  page = await read(lessonAt('where-the-money-goes'))
  const sources = tags(page.html, 'source')
  check(page.status === 200 && /<h1[^>]*>Where the money goes<\/h1>/.test(page.html) && tags(page.html, 'h1').length === 1 && page.words.includes(notes) && page.words.includes('Lesson 1 of 3 · 5:00'), 'the free lesson opens for anyone, with its notes')
  check(new RegExp(`<link rel="canonical" href="[^"]*${lessonAt('where-the-money-goes')}"`).test(page.html), 'its canonical address is the one under its course')
  check(
    sources.length === 3 && /size=720"/.test(sources[0]) && /media="\(max-width: 48rem\)"/.test(sources[0]) && /size=1080"/.test(sources[1]) && /goes\.mp4"/.test(sources[2]),
    'its player has the small copy for a phone, the large one, then the original',
  )
  check(page.words.includes('Budget worksheet (PDF, 180 KB)') && !page.html.includes('javascript:') && !page.words.includes('Not a link'), 'its materials are listed, an unsafe address left out')
  check(/<a [^>]*rel="next"/.test(page.html) && linked(page.html, levy) && !/<a [^>]*rel="prev"/.test(page.html), 'the first lesson has a next and no previous')
  check(!/<form\b[^>]*data-finish/.test(page.html), 'signed out, there is nothing to mark')
  page = await read(lessonAt('where-the-money-goes'))
  check(page.edge === 'HIT', `and its page is a stored one (X-Backgold-Cache: ${page.edge})`)

  page = await read(levy)
  check(page.status === 200 && page.words.includes('Sign in to open this lesson') && linked(page.html, signInTo(levy, 'The levy line, in Reading the Budget')), 'a locked lesson is a page with its door, back to the lesson after signing in')
  check(!/<video\b|\.mp4/.test(page.html) && !page.words.includes(notes) && !page.words.includes('Budget worksheet'), 'and not its video, notes or materials')
  check(/<a [^>]*rel="prev"/.test(page.html) && /<a [^>]*rel="next"/.test(page.html), 'the middle lesson has a previous and a next')
  page = await read(lessonAt('asking-at-the-hearing'))
  check(page.words.includes(`This lesson is for members of ${ACADEMY_ORG}.`) && linked(page.html, '/join') && !/<form\b|\$\d/.test(page.html.slice(page.html.indexOf('class="tile lesson-door"'), page.html.indexOf('class="lesson-side"'))), 'a members lesson leads to the page about joining, with no form or price of its own')
  check(/<a [^>]*rel="prev"/.test(page.html) && !/<a [^>]*rel="next"/.test(page.html), 'the last lesson has a previous and no next')

  const door = await get(origin, signInTo(levy, 'The levy line'))
  check(door.status === 302 && new URL(door.headers.get('location')).pathname === '/site-signin', `the door's link goes to BackGold's sign-in (${door.status})`)
  const landed = await get(origin, `${base}/visitor?${new URLSearchParams({ code: ACADEMY_CODE, [back]: levy })}`)
  check(landed.status === 302 && landed.headers.get('location').replace('#signed-in', '') === levy && landed.headers.getSetCookie().some((c) => c.startsWith(`bg_visitor=${ACADEMY_TOKEN};`)), `and comes back to the lesson signed in (${landed.headers.get('location')})`)

  page = await read(levy, signedIn)
  check(page.html.includes('the-levy-line.mp4#t=72"') && page.words.includes('Picks up at 1:12, where you stopped.') && page.words.includes(notes), 'signed in, the lesson opens where the visitor stopped, with no script')
  check(unstored(page), `and is never stored (${page.cache}, X-Backgold-Cache: ${page.edge})`)
  check(page.words.includes('1 of 3 lessons finished') && /<form method="post" action="[^"]*" data-finish="false" hidden/.test(page.html) && page.html.includes(`action="${base}/progress"`), 'with the visitor’s progress and Mark as finished')
  page = await read(lessonAt('asking-at-the-hearing'), signedIn)
  check(page.words.includes('Join to open this lesson') && page.words.includes('You are signed in as Robin.') && linked(page.html, `${base}/sign-out?${new URLSearchParams({ [back]: lessonAt('asking-at-the-hearing') })}`), 'a members lesson stays locked for them, naming who is signed in and the way out')

  // The form as the page without script sends it: every hidden field of the one on show.
  page = await read(levy, signedIn)
  const form = /<form\b[^>]*data-finish="true"[^>]*>([\s\S]*?)<\/form>/.exec(page.html)[1]
  const fields = new URLSearchParams([...form.matchAll(/name="([^"]+)" value="([^"]*)"/g)].map((m) => [m[1], decode(m[2])]))
  const post = (headers, body = fields) => get(origin, `${base}/progress`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: origin, ...headers }, body: body.toString() })
  let res = await post({ Cookie: COOKIE })
  check(res.status === 303 && res.headers.get('location') === levy, `Mark as finished saves without script and comes back to the lesson (${res.status}, ${res.headers.get('location')})`)
  const saved = fixture.state.progress.at(-1)
  check(saved.course === 'reading-the-budget' && saved.lesson === 'the-levy-line' && saved.completed === true, `BackGold was told (${JSON.stringify(saved)})`)
  page = await read(levy, signedIn)
  check(page.words.includes('2 of 3 lessons finished') && /data-finish="true" hidden/.test(page.html) && !page.words.includes('Picks up at'), 'and the lesson reads finished')
  check(page.words.includes('This lesson · Finished · 7:00'), 'in words in the list of lessons too, where it is the one being read')
  page = await read(courseAt, signedIn)
  check(page.words.includes('2 of 3 lessons finished') && page.words.split('Finished ·').length === 3 && /<progress max="3" value="2"/.test(page.html), 'as does the syllabus, on both lessons')
  check(unstored(page) && page.words.includes('Course workbook (PDF, 180 KB)'), `which is never stored, and lists the course's own materials (${page.cache}, X-Backgold-Cache: ${page.edge})`)
  page = await read(courseAt)
  check(!/<progress\b/.test(page.html) && !page.words.includes('Finished') && !page.words.includes('Robin'), 'and no one else sees it')

  res = await post({})
  check(res.status === 303 && res.headers.get('location').startsWith(`${base}/sign-in?`), `without the cookie the form leads to the sign-in door (${res.headers.get('location')})`)
  res = await post({ Cookie: COOKIE, Origin: 'https://evil.example' })
  check(res.status === 403, `and one from another site is refused (${res.status})`)
  res = await post({ Cookie: COOKIE }, new URLSearchParams({ ...Object.fromEntries(fields), return: '//evil.example/' }))
  check(res.status === 303 && res.headers.get('location') === '/', `its way back never leaves the site (${res.headers.get('location')})`)
  if (!hosted) {
    // Neither body below is ever finished, so an answer shows the route did not wait for it.
    const unfinished = (headers, start) =>
      new Promise((done, failed) => {
        const { hostname, port } = new URL(origin)
        const req = httpRequest({ hostname, port, path: '/auth/progress', method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: origin, ...headers } }, (answer) => {
          done(answer.statusCode)
          answer.resume()
          req.destroy()
        })
        req.on('error', failed)
        req.setTimeout(15000, () => req.destroy(new Error('no answer while the body was unfinished')))
        req.write(start)
      })
    const told = fixture.state.progress.length
    const declared = await unfinished({ 'Content-Length': '1000000' }, 'course=reading-the-budget')
    check(declared === 413, `a body whose Content-Length is over 2048 is refused before it is read (${declared})`)
    const endless = await unfinished({ 'Transfer-Encoding': 'chunked', Cookie: COOKIE }, `course=${'a'.repeat(4000)}`)
    check(endless === 413 && fixture.state.progress.length === told, `and one with no length is read no further than that (${endless})`)
  }
  // The lesson goes back as it was, for what reads the fixture next.
  res = await signedIn(origin, `${base}/progress`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin }, body: JSON.stringify({ course: 'reading-the-budget', lesson: 'the-levy-line', completed: false }) })
  const undone = await res.json()
  check(res.status === 200 && undone.course.completed === 1, `the script's JSON undoes it and is answered with the course's progress (${JSON.stringify(undone.course)})`)

  page = await read('/courses/first-look/welcome', signedIn)
  const frame = tags(page.html, 'iframe').find((t) => t.includes('youtube')) ?? ''
  check(/youtube-nocookie\.com\/embed\/pV7c4Lh2TmQ\?[^"]*enablejsapi=1/.test(frame) && /\bdata-youtube\b/.test(frame), `a lesson on YouTube plays in its player, which says where it stopped (${frame})`)

  if (!hosted) {
    page = await read(`/preview?bg_preview=${COURSE_PREVIEW_TOKEN}&path=${courseAt}`)
    check(page.status === 200 && /<h1[^>]*>Reading the Budget, Revised<\/h1>/.test(page.html) && hrefs.every((href) => linked(page.html, href)), 'a course’s draft previews as its syllabus: the draft’s title over the published lessons')
  }

  page = await read(`/blog/${GATED_SLUG}`)
  check(linked(page.html, signInTo(`/blog/${GATED_SLUG}`, 'The members briefing')), 'a gated entry’s sign-in link works here too')
  const kitchen = sectionsOf((await read('/kitchen-sink')).html)
  const pinned = (type) => kitchen.find((s) => s.type === type)?.html ?? ''
  check(/<h2[^>]*>Reading the Budget<\/h2>/.test(pinned('Course')) && /<h2[^>]*>Where the money goes<\/h2>/.test(pinned('Lesson')), 'on a page, the Course and Lesson sections draw the course they were given, under an <h2>')
}

/** The same pages in Chrome at 1280 and 375: nothing scrolls sideways, and the lesson's script saves in place. */
async function checkCourseLook(origin, fixture, chrome) {
  log('\nThe starter’s courses in Chrome at 1280 and 375')
  if (SHOTS) mkdirSync(SHOTS, { recursive: true })
  const browser = await headlessChrome(chrome)
  try {
    for (const width of [1280, 375]) {
      await browser.width(width)
      await browser.clearCookies()
      const look = async (path, name) => {
        await browser.open(`${origin}${path}`, 'light')
        const over = await browser.evaluate('document.documentElement.scrollWidth - window.innerWidth')
        check(over <= 0, `${width}: ${name} has no horizontal scroll (${over}px over)`)
        if (SHOTS) await browser.shot(join(SHOTS, `${name}-${width}.png`))
      }
      await look(courseAt, 'course-signed-out')
      await look(lessonAt('where-the-money-goes'), 'lesson-free')
      await look(lessonAt('the-levy-line'), 'lesson-locked-sign-in')
      await look(lessonAt('asking-at-the-hearing'), 'lesson-locked-members')
      await browser.open(`${origin}/auth/visitor?code=${ACADEMY_CODE}&to=${encodeURIComponent(courseAt)}`, 'light')
      await look(courseAt, 'course-signed-in')
      await look(lessonAt('the-levy-line'), 'lesson-signed-in')
      const press = (finish) => browser.evaluate(`(async () => {
        const [button, other] = ['${finish}', '${!finish}'].map((v) => document.querySelector('[data-finish="' + v + '"] button'))
        button.focus()
        button.click()
        for (let i = 0; i < 100 && other.closest('form').hidden; i++) await new Promise((r) => setTimeout(r, 50))
        const said = (from) => ['[data-lesson-here]', '[data-course-progress]'].map((part) => from.querySelector(part).textContent.replace(/\\s+/g, ' ').trim()).join(' | ')
        const reloaded = new DOMParser().parseFromString(await (await fetch(location.href)).text(), 'text/html')
        const row = document.querySelector('[data-lesson-here]')
        return { said: said(document), server: said(reloaded), marked: row.classList.contains('lesson-finished'), stayed: window.__stayed === true, live: document.querySelectorAll('main :is([aria-live], [role="status"], [role="alert"])').length, swapped: button.closest('form').hidden && !other.closest('form').hidden, focus: document.activeElement === other, count: document.querySelector('[data-count]').textContent, bar: document.querySelector('[data-course-progress] progress').value }
      })()`)
      await browser.evaluate('window.__stayed = true')
      const done = await press(true)
      check(done.swapped && done.focus && done.count === '2 of 3 lessons finished' && done.bar === 2 && fixture.state.progress.at(-1)?.completed === true, `${width}: Mark as finished saves in place, moves the count and keeps the focus (${JSON.stringify(done)})`)
      check(done.stayed && done.marked && done.said.startsWith('✓The levy lineThis lesson · Finished · 7:00 | ') && done.said === done.server, `${width}: the lesson's row reads finished with no reload, in the words a reload has (${done.said})`)
      const undone = await press(false)
      check(undone.swapped && undone.focus && undone.count === '1 of 3 lessons finished' && fixture.state.progress.at(-1)?.completed === false, `${width}: and its undo puts it back (${JSON.stringify(undone)})`)
      check(undone.stayed && !undone.marked && undone.said.startsWith('2The levy lineThis lesson · 7:00 | ') && undone.said.endsWith('7 min left') && undone.said === undone.server, `${width}: its row and what is left of the course with it (${undone.said})`)
      check(done.live === 0 && undone.live === 0, `${width}: and the change is said by the focus alone, with no live region to repeat it`)
    }
  } finally {
    await browser.close()
  }
}

/**
 * The starter's conventions: the candidate forum's page, program and
 * registration at /events/candidate-forum (the fixture answers its
 * convention read with the contract's example), a plain event beside it, and
 * the phases; then the same site bound to that event (/__site-event), with
 * the convention's pages at its own addresses and the organization's pages
 * made of Convention sections. Unbound again, the site is what it was.
 */
async function checkStarterConvention(origin, fixture, chrome) {
  const path = '/events/candidate-forum'
  const control = (to) => fetch(`${fixture.origin}${to}`, { method: 'POST' })
  const republish = async () => {
    const hook = await signedWebhook(origin, fixture.bump(fixture.state.headline), WEBHOOK_SECRET)
    if (hook.status !== 204) throw new Error(`the webhook answered ${hook.status}`)
  }
  const read = async (to) => {
    const res = await get(origin, to)
    const html = await res.text()
    const main = html.slice(html.indexOf('<main'), html.lastIndexOf('</main>'))
    return {
      status: res.status,
      html,
      main,
      words: plain(main),
      h1: [...main.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => plain(m[1])).join(' | '),
      title: plain(/<title>([\s\S]*?)<\/title>/.exec(html)?.[1] ?? ''),
      canonical: /<link rel="canonical" href="([^"]*)"/.exec(html)?.[1]?.replace(origin, ''),
      noindex: /<meta name="robots" content="noindex"/.test(html),
      unstored: /no-store/.test(res.headers.get('cache-control') ?? '') && res.headers.get('x-backgold-cache') !== 'HIT',
      location: res.headers.get('location'),
      types: sectionsOf(html).map((s) => s.type),
    }
  }
  const linked = (page, href) => page.main.includes(`href="${href}"`)
  const frameOf = (page) => /<iframe[^>]*data-bg-embed[^>]*src="([^"]+)"/.exec(page.main)?.[1]?.replace(/&amp;/g, '&') ?? ''
  const inOrder = (page) => [...page.main.matchAll(/<h([1-6])\b/g)].map((m) => Number(m[1])).every((level, i, all) => level <= (all[i - 1] ?? 0) + 1)
  const event = 'Harlow County candidate forum'
  const held = fixture.data.events.conventions['candidate-forum']
  const look = async (browser, width, to, name) => {
    await browser.width(width)
    await browser.open(`${origin}${to}`, 'light')
    const over = await browser.evaluate('document.documentElement.scrollWidth - window.innerWidth')
    check(over <= 0, `${width}: ${name} has no horizontal scroll (${over}px over)`)
    if (SHOTS) await browser.shot(join(SHOTS, `convention-${name}-${width}.png`))
  }

  log('\nThe starter’s convention page (/events/candidate-forum)')
  let page = await read(path)
  check(page.status === 200 && page.unstored && page.h1 === event, `${path} is the convention's page, its name the one <h1>, never stored (${page.status}, ${page.h1})`)
  check(page.canonical === path && page.title.startsWith(event) && !page.noindex && /<meta name="description" content="October 14, 2026 · Harlow Civic Hall"/.test(page.html), `its head has its title, its day and its own address (${page.title}, ${page.canonical})`)
  check(
    page.types.join() === 'ConventionHero,ConventionFacts,ConventionPackages,ConventionAddOns,ConventionProgram,ConventionSpeakers,ConventionSponsors,ConventionRegister' && inOrder(page),
    `each part it holds is drawn once, its headings in order (${page.types.join(', ')})`,
  )
  check(page.words.includes('$75 · Early price until Sep 30') && page.words.includes('then $100 after Sep 30') && page.words.includes('12 left'), 'it prints the price, how long it lasts, the next one and what is left')
  check(page.words.includes('88 registered') && page.words.includes('12 seats left') && page.words.includes('Get directions'), 'the facts count who has registered and the seats left, with directions')
  check(new RegExp(`<a href="${path}\\.ics"[^>]*>Add to calendar</a>`).test(sectionsOf(page.html).find((s) => s.type === 'ConventionFacts')?.html ?? ''), 'and link its calendar file')
  const offers = Object.fromEntries([...page.main.matchAll(/<td\b[^>]*data-package="([^"]+)"[^>]*>([\s\S]*?)<\/td>/g)].map((m) => [m[1], m[2]]))
  check(offers.ett_7c2?.includes(`href="${path}/register?package=ett_7c2"`) && /Choose<span[^>]*> Dinner seat</.test(offers.ett_7c2), 'a package on sale has Choose, naming it, to the registration')
  check(plain(offers.ett_7c3 ?? '') === 'Sold by access code Register with your code' && !offers.ett_7c3.includes('package='), 'one sold by access code shows no price and nothing to choose')
  check(
    /<table[^>]*role="table"/.test(page.main) && tags(page.main, 'th').filter((t) => t.includes('scope="row"')).length === 5 && /<th scope="row"[^>]*>Receptions<\/th>\s*<td[^>]*>Not included<\/td>\s*<td[^>]*>Included<\/td>/.test(page.main),
    'the comparison is a table: a row for each thing a seat includes, in words',
  )
  check(page.words.includes('Reception before dinner') && page.words.includes('Included in Host committee · With a package or on its own') && page.words.includes('31 left'), 'the add-on says what includes it, how it is sold and what is left')
  check(page.words.includes('Reception with the candidates') && page.words.includes('Main hall · Dana Whitfield') && linked(page, `${path}/program`), 'the program is outlined, with the whole of it at /program')
  check(page.words.includes('Rail Street Hardware') && page.words.includes('$1,000') && page.words.includes('Included seats × 8') && linked(page, held.convention.sponsors.purchase_url), 'the sponsors are thanked, and a sponsorship leads to BackGold’s page for it')
  check(linked(page, `${path}/register`) && !/<(form|iframe|input)\b/.test(page.main), 'Register leads to the registration, and the page has no form or frame of its own')

  page = await read(`${path}/program`)
  check(page.status === 200 && page.unstored && page.h1 === 'The program, day by day' && page.canonical === `${path}/program` && inOrder(page), `/program is the whole program, never stored (${page.status}, ${page.h1})`)
  check(page.words.includes('Every candidate on the county ballot, five minutes each.') && page.words.includes('Chairs the county party and its rules committee.') && /<time datetime="2026-10-17T22:30:00.000Z">\d/.test(page.main), 'each session with its time and description, then the speakers in full')
  page = await read(`${path}/register?package=ett_7c2`)
  check(page.status === 200 && page.unstored && page.noindex && page.h1 === 'Register', `/register is the registration, never stored or indexed (${page.status}, ${page.h1})`)
  check(frameOf(page) === `https://secure.backgold.com/embed/e/pine-valley/candidate-forum?package=ett_7c2` && page.words.includes('Your package: Dinner seat · $75') && !/<(form|input)\b/.test(page.main), `it is BackGold's frame, opened on the package the address names (${frameOf(page)})`)
  page = await read(`${path}/register?package=ett_not_this_event`)
  check(frameOf(page) === 'https://secure.backgold.com/embed/e/pine-valley/candidate-forum' && !page.words.includes('Your package'), 'a package it does not list is dropped')

  page = await read('/events/gotv-dinner')
  check(page.status === 200 && page.types.length === 0 && frameOf(page).includes('/embed/e/pine-valley/gotv-dinner'), 'an event that is no convention keeps its plain page and frame')
  for (const to of ['/events/gotv-dinner/program', '/events/gotv-dinner/register', '/events/no-such-event/register', '/packages']) {
    page = await read(to)
    check(page.status === 404, `${to} is the 404 (${page.status})`)
  }

  const phase = (name) => control(`/__convention?phase=${name}`)
  try {
    fixture.data.events.conventions['candidate-forum'] = 'fail'
    page = await read(path)
    check(page.status === 200 && page.types.length === 0 && frameOf(page).includes('/embed/e/pine-valley/candidate-forum') && page.unstored, `a failed convention read draws the event's plain page, not stored (${page.status})`)
    page = await read(`${path}/register`)
    check(page.status === 404, `and /register is the 404 (${page.status})`)
    fixture.data.events.conventions['candidate-forum'] = held

    await phase('announced')
    page = await read(path)
    check(page.words.includes('Registration opens August 1, 2026') && !page.main.includes(`${path}/register`) && !/closed/i.test(page.words) && !page.words.includes('12 left') && !page.words.includes('seats left') && !page.words.includes('31 left'), 'before sales it says when registration opens, offers none, counts nothing left and never says closed')
    page = await read(`${path}/register`)
    check(frameOf(page) === '' && page.words.includes('Registration opens August 1, 2026') && page.words.includes('The packages') && !page.words.includes('Choose'), 'and /register lists the packages with no frame')
    await control('/__convention?shape=announced')
    page = await read(path)
    check(page.words.includes('Registration is not open yet') && !/registration (has )?closed/i.test(page.words), 'with no day to give it says registration is not open yet, though every package reads closed')
    await control('/__convention?shape=full')
    await phase('sold_out')
    page = await read(path)
    check(page.words.includes('Sold out') && page.words.includes('See what is left') && !page.main.includes(`class="button" href="${path}/register"`), 'sold out, it says so, and leads to what is left')
    await phase('during')
    page = await read(path)
    check(page.types.indexOf('ConventionProgram') < page.types.indexOf('ConventionFacts') && linked(page, `${path}/register`), 'under way, the program comes first and registration is still open')
    await phase('after')
    page = await read(path)
    check(page.words.includes('This convention has ended.') && !page.words.includes('$') && !page.main.includes(`${path}/register`) && page.words.includes('Rail Street Hardware'), 'over, it says so, with no price and no registration, and keeps its thanks')
    check(!page.main.includes('.ics"'), 'and offers no calendar file')
  } finally {
    fixture.data.events.conventions['candidate-forum'] = held
    await control('/__convention?shape=full')
    await phase('on_sale')
  }

  log('\nThe starter as a convention site (site.event: the candidate forum)')
  const unbound = (await read('/')).html
  const ALL = ['ConventionHero', 'ConventionFacts', 'ConventionPackages', 'ConventionProgram', 'ConventionSpeakers', 'ConventionSponsors', 'ConventionRegister', 'ConventionPages']
  const own = fixture.data.page
  const base = own('home', fixture.state.headline)
  // A page of the eight sections (at their plain layouts, or the fuller ones) on whatever site is asked, and two pages for "Before you go".
  const sectionsPage = (slug, fuller) => ({
    ...base,
    page: { ...base.page, id: `lp_${slug}`, slug, title: 'Every convention section', url: `/${slug}`, is_home: false },
    sections: ALL.map((type) => ({ id: `${slug}-${type}`, type, band: 'plain', bleed: 'full', variant: fuller[type] ?? null, copy: type === 'ConventionFacts' || type === 'ConventionHero' ? {} : { heading: `Own words for ${type}` }, media: {}, links: [], options: {} })),
  })
  const unwrite = withWrittenPages(fixture, { PageResponse: base }, [
    { slug: 'hotel-and-travel', title: 'Hotel and travel', description: 'The room block and the airport.' },
    { slug: 'questions', title: 'Questions', description: null },
  ])
  const written = fixture.data.page
  const made = {
    'convention-sections': sectionsPage('convention-sections', {}),
    'convention-sections-full': sectionsPage('convention-sections-full', { ConventionPackages: 'full', ConventionProgram: 'full', ConventionSpeakers: 'grid', ConventionRegister: 'frame' }),
  }
  fixture.data.page = (slug, headline) => made[slug] ?? written(slug, headline)
  const pages = fixture.data.pages
  fixture.data.pages = [...pages, ...Object.values(made).map(({ page: { id, slug, title, url } }) => ({ ...pages[0], id, slug, title, url, is_home: false }))]
  try {
    await republish()
    page = await read('/convention-sections')
    check(page.status === 200 && page.types.length === 0 && page.h1 === 'Every convention section', `on a site bound to no event the eight Convention sections draw nothing (${page.types.join(', ')})`)

    await control('/__site-event?slug=candidate-forum')
    await republish()
    page = await read('/')
    check(page.status === 200 && page.unstored && page.h1 === event && page.title === event && page.canonical === '/', `/ is the convention's page, never stored (${page.status}, ${page.title}, ${page.canonical})`)
    check(['/packages', '/program', '/sponsors', '/register', '/register?package=ett_7c2'].every((to) => linked(page, to)) && !/\/events\/candidate-forum(?!\.ics")/.test(page.main), 'its links are the site’s own addresses, the event’s calendar file the one address under /events/ it links')
    check(linked(page, `${path}.ics`), 'and its facts link that calendar file')
    check(page.words.includes('Before you go') && page.words.includes('Hotel and travel The room block and the airport.') && linked(page, '/questions'), 'it lists the pages the organization wrote')
    for (const [to, h1, words] of [
      ['/packages', 'Choose a package', 'Reception before dinner'],
      ['/program', 'The program, day by day', 'Every candidate on the county ballot'],
      ['/speakers', 'Who is speaking', 'Chairs the county party'],
      ['/sponsors', 'With thanks to', 'Included seats × 8'],
      ['/register', 'Register', 'Harlow Civic Hall'],
    ]) {
      page = await read(to)
      check(page.status === 200 && page.unstored && page.h1 === h1 && page.words.includes(words) && page.canonical === to && page.noindex === (to === '/register') && inOrder(page) && page.title.endsWith(` · ${event}`), `${to} is its own page, never stored (${page.status}, ${page.h1}, ${page.title})`)
    }
    check(frameOf(page).startsWith('https://secure.backgold.com/embed/e/pine-valley/candidate-forum'), 'and /register is BackGold’s frame')
    for (const [from, to] of [[path, '/'], [`${path}/register?package=ett_7c2`, '/register?package=ett_7c2'], [`${path}/program`, '/program']]) {
      page = await read(from)
      check(page.status === 302 && page.location === to, `${from} leads to ${to} (${page.status} ${page.location})`)
    }
    page = await read('/events/gotv-dinner')
    check(page.status === 200 && frameOf(page).includes('gotv-dinner'), 'another event keeps its page')

    page = await read('/convention-sections')
    check(page.types.join() === ALL.join() && page.h1 === event && inOrder(page), `bound, each of the eight sections draws, the hero the page's <h1> (${page.types.join(', ')})`)
    check(page.unstored && !page.noindex && (await read('/convention-sections')).unstored, 'a page made of them is never stored, read twice, and is indexed')
    check(ALL.slice(2).every((type) => page.words.includes(`Own words for ${type}`)) && page.words.includes('$75 · Early price until Sep 30') && page.words.includes('Hotel and travel'), 'each under the organization’s own heading, with the event’s facts')
    page = await read('/convention-sections-full?package=ett_7c2')
    check(page.words.includes('Add to your registration') && page.words.includes('Every candidate on the county ballot') && page.words.includes('Chairs the county party') && frameOf(page).endsWith('?package=ett_7c2'), 'the fuller layouts draw the add-ons, every session, the biographies and the registration frame')
    check(page.noindex && page.unstored, 'and the page that holds the registration frame is never indexed or stored')

    // A Convention section outside a page's own: in a list's intro page, and in the areas of an entry, a list and a term.
    const { entryAreas, entries } = fixture.data
    const entryAt = `/blog/${entries.post[0].slug}`
    const termAt = `/blog/tag/${entries.post.flatMap((e) => e.terms).find((term) => term.taxonomy === 'tag').slug}`
    const facts = (to) => to.html.includes('data-type="ConventionFacts"')
    try {
      for (const to of ['/blog', entryAt, termAt]) {
        page = await read(to)
        check(page.status === 200 && !page.unstored && !facts(page), `${to}, with no Convention section, is stored as on any site`)
      }
      made.blog = { ...sectionsPage('blog', {}), sections: made['convention-sections'].sections.filter((s) => s.type === 'ConventionFacts') }
      fixture.data.pages = [...fixture.data.pages, { ...pages[0], id: 'lp_blog', slug: 'blog', title: 'Blog', url: '/blog', is_home: false }]
      await republish()
      page = await read('/blog')
      check(page.types.join() === 'ConventionFacts' && page.unstored && (await read('/blog')).unstored, `a list whose intro page holds one draws it and is never stored (${page.types.join(', ')})`)
      check(!(await read(termAt)).unstored, 'and a list without the intro is stored still')
      delete made.blog
      fixture.data.pages = fixture.data.pages.filter((p) => p.slug !== 'blog')
      const held = { top_banner: [], sidebar: [], above_footer: [{ key: 'the-facts', label: 'The facts', from: null, until: null, sections: made['convention-sections'].sections.filter((s) => s.type === 'ConventionFacts') }] }
      fixture.data.entryAreas = held
      fixture.data.listAreas = held
      await republish()
      for (const to of ['/blog', entryAt, termAt]) {
        page = await read(to)
        check(page.status === 200 && facts(page) && page.unstored && (await read(to)).unstored, `${to}, with one in an area, draws it and is never stored`)
      }
    } finally {
      delete made.blog
      fixture.data.pages = fixture.data.pages.filter((p) => p.slug !== 'blog')
      fixture.data.entryAreas = entryAreas
      delete fixture.data.listAreas
    }

    await control('/__convention-pages?pages=on')
    await republish()
    page = await read('/')
    check(page.h1 === event && page.words.includes('What happens each day') && page.words.includes('Questions about the weekend') && !page.types.includes('ConventionSpeakers'), 'a home the organization made answers in place of the convention’s page')
    check(page.unstored && (await read('/register')).noindex, 'never stored, and its own /register, made of the frame, is never indexed')
    await control('/__convention-pages?pages=off')

    await control('/__convention?shape=announced')
    await control('/__convention?signup=on')
    await republish()
    for (const to of ['/', '/register']) {
      page = await read(to)
      check(
        frameOf(page).startsWith(`${fixture.origin}/embed/convention-signup/`) && page.html.split('/embed/convention-signup/').length === 2 && page.words.includes('Registration is not open yet') && !page.html.includes('/embed/e/') && !/<(form|input)\b/.test(page.main),
        `before sales ${to} draws the organization's sign-up, BackGold's frame, once on the page, and no registration`,
      )
    }
    if (chrome) {
      if (SHOTS) mkdirSync(SHOTS, { recursive: true })
      const browser = await headlessChrome(chrome)
      try {
        for (const width of [1280, 375]) await look(browser, width, '/', 'site-announced')
      } finally {
        await browser.close()
      }
    }

    await control('/__convention?signup=off')
    await control('/__convention?shape=full')
    await phase('on_sale')
    await control('/__convention?shape=thin')
    await republish()
    page = await read('/')
    check(page.status === 200 && page.types.join() === 'ConventionHero,ConventionFacts,ConventionPackages,ConventionPages,ConventionRegister' && !['/packages', '/program', '/speakers', '/sponsors'].some((to) => linked(page, to)), `with one package and nothing else, the home links no page it does not have (${page.types.join(', ')})`)
    const missing = []
    for (const to of ['/packages', '/program', '/speakers', '/sponsors']) missing.push((await read(to)).status)
    check(missing.every((status) => status === 404) && (await read('/register')).status === 200, `and only its registration exists beside it (${missing.join(', ')})`)
    await control('/__convention?shape=full')

    await control('/__site-event?slug=no-such-event')
    await republish()
    page = await read('/')
    check(page.status === 200 && page.h1 === 'This convention’s page is not open yet.' && page.noindex && page.unstored, `while its event has no public page, / says so, never indexed (${page.status}, ${page.h1})`)
    page = await read('/packages')
    check(page.status === 404, `and /packages is the 404 (${page.status})`)
  } finally {
    fixture.data.page = written
    fixture.data.pages = pages
    unwrite()
    await control('/__convention-pages?pages=off')
    await control('/__convention?signup=off')
    await control('/__convention?shape=full')
    await phase('on_sale')
    await control('/__site-event?slug=')
    await republish()
  }
  check((await read('/')).html === unbound, 'unbound again, / is the home page it was, byte for byte')

  if (!chrome) return
  if (SHOTS) mkdirSync(SHOTS, { recursive: true })
  const browser = await headlessChrome(chrome)
  fixture.data.events.fields = { 'candidate-forum': { image_url: 'https://api.backgold.com/api/media-files/med_forum' } }
  await republish()
  try {
    for (const width of [1280, 375]) {
      await look(browser, width, path, 'page')
      const table = await browser.evaluate(`(() => {
        const box = (el) => el.getBoundingClientRect()
        const cells = (i) => [...document.querySelectorAll('.packages-table [style*="--package: ' + i + '"]')].map(box)
        const [first, second] = [cells(0), cells(1)]
        return { beside: first.every((c, i) => c.right <= second[i].left + 1 && Math.abs(c.top - second[i].top) < 1), stacked: Math.max(...first.map((c) => c.bottom)) <= Math.min(...second.map((c) => c.top)), choose: box(document.querySelector('.package-offer .button')).height }
      })()`)
      check((width === 1280 ? table.beside : table.stacked) && table.choose >= 40, `${width}: the packages are ${width === 1280 ? 'side by side' : 'one after the other, each whole'} (${JSON.stringify(table)})`)
      await look(browser, width, `${path}/program`, 'program')
      await look(browser, width, `${path}/register?package=ett_7c2`, 'register')
    }
  } finally {
    await browser.close()
    delete fixture.data.events.fields
    await republish()
  }
}

/**
 * The starter's store: /store, a department's shelf and its filters, a
 * listing, a collection, and their 404s. Every figure on them is the live
 * read's, made for each view, and no page is stored: the fixture's live
 * answers are changed between two views and put back. With a Chrome, the cart:
 * Add to cart (with the questions a listing asks), the header's count, and the
 * hand-over to BackGold's checkout.
 */
async function checkStarterStore(origin, fixture, chrome) {
  log("\nThe starter's store: the shop, a department, a listing, a collection, live prices and the cart")
  const { live } = fixture.data.store
  const checkoutUrl = 'https://secure.backgold.com/s/pine-valley/checkout'
  const main = (html) => html.slice(html.indexOf('<main'), html.indexOf('</main>'))
  const cardsOf = (html) => [...main(html).matchAll(/<article class="card product-card"[\s\S]*?<a href="\/store\/([^"]+)"/g)].map((m) => m[1]).join()
  const card = (html, slug) => plain(main(html).split('<article ').find((part) => part.includes(`href="/store/${slug}"`))?.split('</article>')[0] ?? '')
  const view = async (path) => {
    const res = await get(origin, path)
    return { status: res.status, html: await res.text(), control: res.headers.get('cache-control') ?? '', cache: res.headers.get('x-backgold-cache'), reads: res.headers.get('x-backgold-reads-query') ?? '' }
  }
  const unstored = (page) => /no-store/.test(page.control) && page.cache !== 'HIT'

  let page = await view('/store')
  check(page.status === 200 && tags(page.html, 'h1').length === 1 && /<h1>Store<\/h1>/.test(page.html) && unstored(page), `/store is 200 with one <h1>, never stored (${page.status}, ${page.control}, ${page.cache})`)
  check(cardsOf(page.html) === 'pine-valley-tee,yard-sign,window-decal,knit-beanie,chapter-cap,torch-pin,county-handbook', `it lists the seven listings, newest first (${cardsOf(page.html)})`)
  check(/Only a few left/.test(card(page.html, 'yard-sign')) && /Sold out/.test(card(page.html, 'window-decal')) && /In stock/.test(card(page.html, 'pine-valley-tee')), 'a card gives its availability as words')
  check(/\$20 /.test(card(page.html, 'knit-beanie')) && !/\$25/.test(card(page.html, 'knit-beanie')), `a card's price is the live one, not the catalog's (${card(page.html, 'knit-beanie')})`)
  check(/Apparel 3/.test(plain(main(page.html))) && !/Posters/.test(main(page.html)) && /href="\/collections\/fall-drop"/.test(main(page.html)), 'it links the departments with something in them, and the collections')
  check(!/store-filters/.test(page.html), 'the whole store has no filters')
  const cart = tags(page.html, 'a').find((tag) => tag.includes('data-cart='))
  check(!!cart && /\bhidden\b/.test(cart) && cart.includes('data-cart="pine-valley"') && cart.includes(`href="${checkoutUrl}"`), `the header's Cart link waits hidden, bound for BackGold's checkout (${cart})`)
  check(!(await view('/')).html.includes('data-cart='), 'a page that is not the store carries no Cart link')
  check(new RegExp(`<link rel="canonical" href="${origin}/store"`).test(page.html) && page.html.includes('data-backgold-disclaimer'), 'its canonical is /store, and the legal line stays')

  const shelf = '/store/departments/apparel'
  page = await view(shelf)
  check(page.status === 200 && cardsOf(page.html) === 'pine-valley-tee,knit-beanie,chapter-cap' && /href="\/store\/departments\/tees"/.test(page.html), `a department shows what is in it and under it (${page.status}, ${cardsOf(page.html)})`)
  check(page.html.includes(`<a href="${shelf}?attr=fit:Unisex" rel="nofollow">Unisex <span class="muted">2</span></a>`) && page.html.includes(`<a href="${shelf}?attr=union:true" rel="nofollow">Yes `) && !/Clear filters/.test(page.html), 'its filters are links, each with its count')
  check(page.reads.split(',').includes('attr') && unstored(page), `it names attr as a query it reads, and is never stored (${page.reads}, ${page.control})`)
  const seen = fixture.state.seen.length
  page = await view(`${shelf}?attr=fit:Unisex&attr=union:true&attr=Not%20A%20Key:x`)
  const asked = fixture.state.seen.slice(seen).filter((r) => r.path === '/products').map((r) => new URLSearchParams(r.search).getAll('attr')).filter((attr) => attr.length > 0)
  check(page.status === 200 && cardsOf(page.html) === 'pine-valley-tee,chapter-cap' && asked.every((attr) => attr.join('&') === 'fit:Unisex&union:true'), `the filters reach the catalog read, a malformed one dropped (${cardsOf(page.html)}, asked ${JSON.stringify(asked)})`)
  check(page.html.includes(`<a href="${shelf}?attr=union:true" rel="nofollow" aria-current="true">Unisex `) && page.html.includes(`<a href="${shelf}">Clear filters</a>`), 'a chosen value is current and its link drops it, and all can be cleared')
  const again = await view(`${shelf}?attr=fit:Unisex&attr=union:true&attr=Not%20A%20Key:x`)
  check(unstored(page) && unstored(again) && cardsOf((await view(shelf)).html) === 'pine-valley-tee,knit-beanie,chapter-cap', `a filtered shelf is never stored, and never answers the bare one (${page.cache}, ${again.cache})`)
  page = await view(`${shelf}?attr=fit:Fitted&attr=union:true`)
  check(page.status === 200 && cardsOf(page.html) === '' && /Nothing in Apparel matches these filters/.test(page.html) && /aria-current="true">Fitted <span class="muted">0</.test(page.html), 'filters nothing matches say so, and can still be turned off')
  page = await view(`${shelf}?attr=fit:Unisex&cursor=${Buffer.from('2026-10-01T00:00:00.000Z|1').toString('base64url')}`)
  check(cardsOf(page.html) === 'chapter-cap' && page.html.includes(`<a href="${shelf}?attr=fit:Unisex">First page</a>`), 'a later page keeps the filters')

  page = await view('/store/pine-valley-tee')
  check(page.status === 200 && tags(page.html, 'h1').length === 1 && /<h1[^>]*>Pine Valley tee<\/h1>/.test(page.html) && unstored(page), `a listing's page is 200 with its name as the one <h1>, never stored (${page.status}, ${page.control})`)
  const words = plain(main(page.html))
  check(/\$25 was \$30/.test(words) && /In stock/.test(words) && /Ships to you/.test(words) && /L · Only a few left/.test(words), `it has the live price and the live compare-at price, the availability, and the items to choose from (${words.slice(0, 260)})`)
  check(/Fabric 100% cotton/.test(words) && /Colors Navy, Gold/.test(words) && /Union printed Yes/.test(words) && !/Care/.test(words), 'its details leave a blank one out')
  check(/href="\/collections\/fall-drop"/.test(main(page.html)) && cardsOf(page.html) === 'yard-sign,knit-beanie', `the related listings are under the collection they share (${cardsOf(page.html)})`)
  const product = (html) => jsonLdBlocks(html).map((block) => JSON.parse(block)).flat().find((o) => o['@type'] === 'Product')
  const data = product(page.html)
  check(data?.url === `${origin}/store/pine-valley-tee` && data.offers.length === 3 && data.offers.every((o) => o.price === '25.00' && o.priceCurrency === 'USD') && data.offers[2].availability === 'https://schema.org/LimitedAvailability' && data.offers[2].gtin12 === '012345678905' && data.brand.name === 'Fenwick Print Co.', `it carries Product data with an Offer for each item (${JSON.stringify(data)?.slice(0, 200)})`)
  check(/<form\b[^>]*\bhidden\b[^>]*data-buy/.test(page.html) && page.html.includes('href="https://secure.backgold.com/s/pine-valley/pine-valley-tee"') && (main(page.html).match(/A purchase is a political contribution to /g) ?? []).length === 2, "with scripts off the button is the listing's page on BackGold, and a contribution is said to be one beside either button")
  const decal = main((await view('/store/window-decal')).html)
  check(/Sold out/.test(plain(decal)) && !/data-buy|secure\.backgold\.com/.test(decal), 'a listing that is sold out says so and has no button')
  const book = plain(main((await view('/store/county-handbook')).html))
  check(!/political contribution|Ships|Pick up/.test(book), 'a download that is no contribution says nothing about shipping or contributions')

  page = await view('/collections/fall-drop')
  check(page.status === 200 && /<h1>Fall drop<\/h1>/.test(page.html) && /Collection · 3 items/.test(page.html) && cardsOf(page.html) === 'knit-beanie,pine-valley-tee,yard-sign' && /<strong>Choose it at checkout\.<\/strong>/.test(page.html) && unstored(page), `a collection keeps its own order and words, never stored (${page.status}, ${cardsOf(page.html)})`)
  for (const path of ['/store/no-such-listing', '/store/departments/posters', '/store/departments/no-such-department', '/collections/no-such-collection', '/store/a/b']) {
    const missing = await view(path)
    check(missing.status === 404 && missing.html.includes('Page not found'), `${path} is the 404 (got ${missing.status})`)
  }

  // The live answers move with no new content version; the next view has them.
  const { prd_beanie: beanie, prd_sign: sign, prd_tee: tee } = live
  const store = fixture.data.store
  try {
    live.prd_beanie = { ...beanie, items: [{ ...beanie.items[0], price_cents: 1850, availability: 'out' }] }
    page = await view('/store')
    check(/\$18\.50 Sold out/.test(card(page.html, 'knit-beanie')), `a price and an availability that moved without a publish are on the next view of the shop (${card(page.html, 'knit-beanie')})`)
    page = await view('/store/knit-beanie')
    check(/\$18\.50/.test(plain(main(page.html))) && product(page.html).offers[0].price === '18.50' && product(page.html).offers[0].availability === 'https://schema.org/OutOfStock', "and of the listing's page, its Product data included")
    check(/\$18\.50 Sold out/.test(card((await view('/collections/fall-drop')).html, 'knit-beanie')), "and of the collection's")
    delete live.prd_sign
    page = await view('/store/yard-sign')
    check(/Not available right now/.test(plain(main(page.html))) && !/\$15|data-buy/.test(main(page.html)) && !product(page.html).offers, 'a listing the live answer leaves out is not available, with no price and no button')
    live.prd_sign = { ...sign, questions: [{ label: 'Email', type: 'email', required: true, options: null, placeholder: null, help: null, body: null, allow_other: false, scope: 'order' }] }
    page = await view('/store/yard-sign')
    check(!/<form\b[^>]*data-buy/.test(page.html) && />Buy this item</.test(page.html) && !/type="email"/.test(main(page.html)), "a listing that asks for contact details is bought on BackGold's page")
    live.prd_tee = 'fail'
    page = await view('/store')
    check(page.status === 200 && /We could not read the prices just now/.test(page.html) && !/class="price/.test(main(page.html)), 'when the live read fails the shop still draws, with no old price')
    page = await view('/store/pine-valley-tee')
    check(page.status === 200 && /We could not read the price just now/.test(page.html) && !/class="price/.test(main(page.html)) && />See the price and buy</.test(page.html) && !product(page.html).offers, "and a listing's page links to its price on BackGold")
    Object.assign(live, { prd_beanie: beanie, prd_sign: sign, prd_tee: tee })
    // A page the organization publishes at /store is a stored one, with the Cart link.
    const { page: written, pages } = fixture.data
    const republish = async () => {
      await fetch(`${fixture.origin}/__bump`, { method: 'POST' })
      await get(origin, '/api/backgold/revalidate', { method: 'POST', headers: { Authorization: `Bearer ${WEBHOOK_SECRET}` } })
    }
    try {
      const joined = written('join')
      fixture.data.pages = [...pages, { ...pages.find((p) => p.slug === 'join'), id: 'lp_store', slug: 'store', title: 'Our store', url: '/store' }]
      fixture.data.page = (slug, headline) => (slug === 'store' ? { ...joined, page: { ...joined.page, id: 'lp_store', slug, title: 'Our store', url: '/store' } } : written(slug, headline))
      await republish()
      page = await view('/store')
      check(/<h1>Our store<\/h1>/.test(page.html) && page.html.includes('data-cart=') && (await view('/store')).cache === 'HIT', 'a page of their own at /store has the Cart link, and is stored')
      fixture.state.failing = (path) => path === '/products'
      await republish()
      for (let time = 0; time < 2; time++) {
        page = await view('/store')
        check(page.status === 200 && !page.html.includes('data-cart=') && unstored(page), `when the catalog cannot be read it draws without the link, and is not stored (${page.status}, ${page.control}, ${page.cache})`)
      }
      fixture.state.failing = null
      check((await view('/store')).html.includes('data-cart='), 'and the next view has it again')
    } finally {
      fixture.state.failing = null
      Object.assign(fixture.data, { page: written, pages })
      await republish()
    }
    // An api with no catalog answers every store read with a 404.
    fixture.data.store = null
    await fetch(`${fixture.origin}/__bump`, { method: 'POST' })
    await get(origin, '/api/backgold/revalidate', { method: 'POST', headers: { Authorization: `Bearer ${WEBHOOK_SECRET}` } })
    for (const path of ['/store', '/store/pine-valley-tee', shelf, '/collections/fall-drop']) {
      page = await view(path)
      check(page.status === 404 && !page.html.includes('data-cart='), `with no catalog, ${path} is the 404 and there is no Cart link (got ${page.status})`)
    }
  } finally {
    Object.assign(live, { prd_beanie: beanie, prd_sign: sign, prd_tee: tee })
    fixture.data.store = store
    await fetch(`${fixture.origin}/__bump`, { method: 'POST' })
    await get(origin, '/api/backgold/revalidate', { method: 'POST', headers: { Authorization: `Bearer ${WEBHOOK_SECRET}` } })
  }
  if (!chrome) return

  const linesOf = (href) => (href.includes('#cart=') ? JSON.parse(Buffer.from(href.split('#cart=')[1], 'base64url').toString('utf8')) : null)
  const browser = await headlessChrome(chrome)
  try {
    const cartNow = `(() => { const link = document.querySelector('.cart-link'); return { href: link.getAttribute('href'), hidden: link.hidden, count: link.querySelector('[data-cart-count]').textContent, label: link.getAttribute('aria-label'), status: document.querySelector('[data-status]')?.textContent ?? '', kept: localStorage.getItem('gg-cart:pine-valley') } })()`
    await browser.open(`${origin}/store/pine-valley-tee`, 'light')
    let at = await browser.evaluate(cartNow)
    check(at.hidden && at.href === checkoutUrl, 'with nothing in the cart the Cart link is hidden')
    check(await browser.evaluate(`!document.querySelector('form[data-buy]').hidden && document.querySelector('[data-buy-link]').hidden`), 'the script puts Add to cart in place of the link')
    await browser.evaluate(`(() => { const form = document.querySelector('form[data-buy]'); form.querySelector('[value="itm_tee_m"]').click(); form.elements.quantity.value = '2'; form.requestSubmit() })()`)
    at = await browser.evaluate(cartNow)
    check(!at.hidden && at.count === '2' && at.label === 'Cart, 2 items' && /^2 added to your cart/.test(at.status), `Add to cart says so, and the header counts it (${JSON.stringify(at)})`)
    const tees = { variant_id: 'itm_tee_m', product_slug: 'pine-valley-tee', product_name: 'Pine Valley tee', variant_name: 'M', unit_price_cents: 2500, quantity: 2, photo_url: `${fixture.origin}/media/store/prd_tee.jpg`, needs_shipping: true }
    check(at.href.startsWith(`${checkoutUrl}#cart=`) && JSON.stringify(linesOf(at.href)) === JSON.stringify([tees]), `the Cart link carries the line to BackGold's checkout after the # (${JSON.stringify(linesOf(at.href))})`)

    await browser.open(`${origin}/store/torch-pin`, 'light')
    await browser.evaluate(`(() => {
      const form = document.querySelector('form[data-buy]')
      form.elements.quantity.value = '2'
      form.elements.quantity.dispatchEvent(new Event('input', { bubbles: true }))
      form.requestSubmit()
    })()`)
    at = await browser.evaluate(cartNow)
    check(at.count === '2' && at.status === '', 'a question that needs an answer holds the line back')
    await browser.evaluate(`(() => {
      const form = document.querySelector('form[data-buy]')
      const fill = (field, value) => { field.value = value; field.dispatchEvent(new Event('change', { bubbles: true })) }
      form.querySelectorAll('[data-units] [data-question="Engraving"] input').forEach((field, i) => fill(field, ['ALDER', 'FENWICK'][i]))
      fill(form.querySelector('[data-question="Chapter"] select'), 'Other')
      fill(form.querySelector('[data-question="Chapter"] [data-other-words]'), 'Marlow')
      form.requestSubmit()
    })()`)
    at = await browser.evaluate(cartNow)
    const pin = linesOf(at.href)?.[1]
    check(at.count === '4' && pin?.variant_id === 'itm_pin' && JSON.stringify(pin.answers) === JSON.stringify({ order: { Chapter: 'Marlow' }, units: [{ Engraving: 'ALDER' }, { Engraving: 'FENWICK' }] }), `its answers go with the line, one engraving for each pin (${JSON.stringify(pin)})`)

    const followed = await browser.evaluate(`(async () => {
      window.addEventListener('click', (event) => event.preventDefault())
      const go = document.querySelector('[data-status] a')
      const before = go.getAttribute('href')
      go.click()
      const kept = localStorage.getItem('gg-cart:pine-valley')
      const href = go.getAttribute('href')
      await new Promise((done) => setTimeout(done, 50))
      return { before, href, kept, hidden: document.querySelector('.cart-link').hidden }
    })()`)
    check(linesOf(followed.href)?.length === 2 && followed.before === followed.href && followed.kept === null && followed.hidden, `following Check out hands both lines over and forgets them here (${JSON.stringify({ ...followed, before: undefined, href: undefined })})`)

    // Whatever else wrote to the cart's key, a shopper can still buy.
    const pinLine = { ...tees, variant_id: 'itm_pin', answers: { order: { Chapter: 'Marlow', Junk: 7 }, units: 'ALDER' } }
    const junk = [null, 7, 'x', [], {}, { variant_id: 'itm_cap' }, { ...tees, variant_id: 'itm_cap', quantity: '2' }, { ...tees, variant_id: 'itm_cap', quantity: 1.5 }, { ...tees, variant_id: 'itm_cap', quantity: -1 }, { ...tees, variant_id: 9 }, { ...tees, quantity: 1, photo_url: 4, extra: true }, pinLine]
    for (const stored of ['{', '{"a":1}', 'null', JSON.stringify(junk)]) {
      await browser.evaluate(`localStorage.setItem('gg-cart:pine-valley', ${JSON.stringify(stored)})`)
      await browser.open(`${origin}/store/pine-valley-tee`, 'light')
      await browser.evaluate(`(() => { const form = document.querySelector('form[data-buy]'); form.querySelector('[value="itm_tee_m"]').click(); form.elements.quantity.value = '2'; form.requestSubmit() })()`)
      at = await browser.evaluate(cartNow)
      const whole = stored.startsWith('[')
      const want = whole ? [{ ...tees, quantity: 3, photo_url: null }, { ...pinLine, answers: { order: { Chapter: 'Marlow' } } }] : [tees]
      check(/added to your cart/.test(at.status) && at.count === (whole ? '5' : '2') && JSON.stringify(linesOf(at.href)) === JSON.stringify(want), `with ${stored.slice(0, 12)} stored as the cart, Add to cart still adds, and only well-shaped lines are handed over (${JSON.stringify(linesOf(at.href))})`)
    }
    // A line kept with answers of the wrong shape takes more of the same item.
    await browser.open(`${origin}/store/torch-pin`, 'light')
    await browser.evaluate(`(() => {
      const form = document.querySelector('form[data-buy]')
      form.querySelector('[data-units] [data-question="Engraving"] input').value = 'BIRCH'
      form.requestSubmit()
    })()`)
    at = await browser.evaluate(cartNow)
    const more = linesOf(at.href)?.[1]
    check(more?.quantity === 3 && JSON.stringify(more.answers.units) === '[{"Engraving":"BIRCH"}]', `and more of an item stored with junk answers goes on its line (${JSON.stringify(more)})`)
  } finally {
    await browser.close()
  }
}

/**
 * The starter's volunteer pages: the list and a shift's page, drawn from GET
 * /shifts, with nothing printed that moves without a publish (read in Chrome,
 * which writes it in from GET /shifts/live), BackGold's frame as the sign-up,
 * and a shift kept for some people showing who it is for and the way in.
 */
async function checkStarterVolunteer(origin, fixture, chrome) {
  log('\nThe starter’s volunteer pages: the shifts, a shift’s page with BackGold’s sign-up, a locked shift, what is stored')
  const { shifts } = fixture.data
  const at = (slug) => shifts.find((s) => s.slug === slug)
  const read = async (path, init) => {
    const res = await get(origin, path, init)
    const html = await res.text()
    return { status: res.status, cache: res.headers.get('x-backgold-cache'), control: res.headers.get('cache-control') ?? '', html, main: html.slice(html.indexOf('<main'), html.indexOf('</main>')) }
  }
  // Every status line is there, and empty; no count is anywhere else.
  const unsaid = (main) => {
    const lines = [...main.matchAll(/<p class="shift-status"[^>]*>([^<]*)</g)].map((m) => m[1])
    return lines.length > 0 && lines.every((words) => words === '') && !/spots? left|\d signed up|waitlist/i.test(plain(main))
  }
  const shiftFrames = (html) => tags(html, 'iframe').filter((t) => t.includes('/embed/shift/'))

  // The list, in the feed's two pages.
  const first = shifts.slice(0, STARTER_SHIFTS_PAGE)
  const rest = shifts.slice(STARTER_SHIFTS_PAGE)
  let page = await read('/volunteer')
  check(page.status === 200 && tags(page.html, 'h1').length === 1 && /<link rel="canonical" href="[^"]*\/volunteer"/.test(page.html) && !/name="robots"[^>]*noindex/.test(page.html), `/volunteer is 200 with one <h1>, its canonical address, indexed (got ${page.status})`)
  const order = [...page.main.matchAll(/href="\/volunteer\/([^"]+)"/g)].map((m) => m[1])
  check(order.join() === first.map((s) => s.slug).join(), `it lists the feed's page of shifts in its order, each linking to its page (${order.join()})`)
  check(tags(page.main, 'time').length === first.length * 2 && page.main.includes(`datetime="${first[0].starts_at}"`) && /\d:00 [AP]M to/.test(plain(page.main)) && /M[DS]T/.test(plain(page.main)), "each with its start and end as <time>, in the shift's own zone")
  check(page.html.includes('data-bg-area="above_footer"'), '/volunteer carries the areas of a page that holds events')
  check(unsaid(page.main), 'and prints no count and no state, which move without a publish')
  check(new RegExp(`data-shifts-live="${fixture.origin.replace(/[.]/g, '\\.')}/api/content/v1/shifts/live" data-key="${SITE_KEY}"`).test(page.html) && !page.html.includes(SECRET_KEY), "the browser is given the api's live address and the publishable key, never the secret one")
  page = await read('/volunteer')
  check(page.cache === 'HIT', `/volunteer is stored (${page.cache})`)
  const next = /href="(\/volunteer\?cursor=[^"]+)"[^>]*rel="next"/.exec(page.main)?.[1]
  const later = [await read(next), await read(next)]
  check(
    later.every((p) => p.status === 200 && p.cache !== 'HIT' && p.control.includes('no-store') && rest.every((s) => p.main.includes(`href="/volunteer/${s.slug}"`) === (s.slug !== 'last-canvass'))),
    'More shifts is the next page, without the shift that has ended, and it is never stored',
  )
  check(plain(later[0].main).includes('Sign in to sign up') && plain(later[0].main).includes('For members'), 'a shift kept for some people says who it is for')
  check((await read('/volunteer?cursor=junk')).status === 404, 'a cursor the feed did not give is the 404')

  // A shift's page.
  const open = at('north-precinct-doors')
  page = await read(`/volunteer/${open.slug}`)
  let frames = shiftFrames(page.main)
  check(page.status === 200 && page.html.includes(`>${open.title}</h1>`) && tags(page.html, 'h1').length === 1, `a shift's page is 200 with its title as the one <h1> (got ${page.status})`)
  check(
    frames.length === 1 && frames[0].includes('data-bg-embed') && frames[0].includes(`src="${open.signup_embed.iframe.replace('https://api.backgold.com', fixture.origin)}"`) && !/<(form|input|select|textarea)\b/.test(page.main),
    `its sign-up is BackGold's frame, at the feed's address, and no form of the site's own (${frames})`,
  )
  check(page.main.includes('<p>Bring water and good shoes.</p>') && page.main.includes('<p>First-timers walk with a captain.</p>') && page.main.includes('Alder Grange Hall') && page.main.includes('href="/events/door-knock"'), 'with its place, its notes and the event it belongs to')
  check(unsaid(page.main), 'and no count or state in it')
  page = await read(`/volunteer/${open.slug}`)
  check(page.cache === 'HIT', `a shift's page is stored (${page.cache})`)
  page = await read('/volunteer/last-canvass')
  check(page.status === 200 && /class="shift-status"[^>]*>Ended</.test(page.main) && shiftFrames(page.main).length === 0, 'a shift past its end, on a page past the first of the feed, says Ended and has no sign-up')
  const bare = shifts.find((s) => !s.signup_embed)
  page = await read(`/volunteer/${bare.slug}`)
  check(page.status === 200 && shiftFrames(page.main).length === 0 && page.main.includes(`href="${bare.signup_url}"`), 'a shift with no frame links to its sign-up page on BackGold')

  // Kept for some people.
  const kept = at('captains-night')
  const keptAt = `/volunteer/${kept.slug}`
  const signedIn = { headers: { Cookie: `bg_visitor=${ACADEMY_TOKEN}` } }
  page = await read(keptAt)
  const signIn = `href="${`/auth/sign-in?${new URLSearchParams({ to: keptAt, title: kept.title })}`.replace(/&/g, '&amp;')}"`
  check(page.status === 200 && page.main.includes('people signed in with Pine Valley Liberty') && page.main.includes(signIn) && shiftFrames(page.main).length === 0, 'signed out, a shift kept for people signed in says so, with the way in and no frame')
  page = await read(keptAt, signedIn)
  check(page.status === 200 && !page.main.includes('shift-lock') && page.main.includes('The county office') && page.main.includes(`href="${kept.signup_url}"`) && /no-store/.test(page.control) && page.cache !== 'HIT', `signed in, it opens, signs up on BackGold's page, and is never stored (${page.control})`)
  page = await read('/volunteer/members-canvass', signedIn)
  check(page.main.includes('members of Pine Valley Liberty') && plain(page.main).includes('Signed in as Robin.') && page.main.includes('href="/auth/sign-out?') && shiftFrames(page.main).length === 0, 'signed in and not a member, a members’ shift says who it is for, who is signed in, and the way out')
  page = await read(keptAt)
  check(page.main.includes('shift-lock') && !page.main.includes('The county office'), 'and the next visitor is shown the lock')

  // Not the site's.
  for (const path of ['/volunteer/no-such-shift', '/volunteer/cancel/a-token', `/volunteer/${open.slug}/calendar.ics`]) {
    page = await read(path)
    check(page.status === 404 && page.html.includes('Page not found') && page.cache !== 'HIT', `${path} is the 404 (got ${page.status})`)
  }
  check(!fixture.state.seen.some((r) => r.search.includes('signup_module')), 'the starter never asks for a rendered sign-up card')

  if (!chrome) return log('  (no Chrome: what the browser writes in is not checked)')
  let browser = await headlessChrome(chrome)
  const before = { ...open }
  try {
    const statuses = async (path) => {
      await browser.open(`${origin}${path}`, 'light')
      return browser.evaluate(`new Promise((done) => { const t = Date.now(); (function look() { const all = [...document.querySelectorAll('[data-shift]')]; if (all.some((n) => n.textContent) || Date.now() - t > 5000) setTimeout(() => done(all.map((n) => n.textContent).join(' | ')), 100); else setTimeout(look, 50) })() })`)
    }
    let said = await statuses('/volunteer')
    check(said === '7 of 12 spots left | Full, with a waitlist | 2 signed up | Full', `in Chrome each shift says where it stands (${said})`)
    // People sign up: nothing is published, and the same stored page says so to the next visitor (a browser keeps the counts 30 seconds).
    Object.assign(open, { signed_up: 12, state: 'full' })
    await browser.close()
    browser = await headlessChrome(chrome)
    said = await statuses('/volunteer')
    check(said.startsWith('Full | ') && (await read('/volunteer')).cache === 'HIT', `a shift that fills says so on the stored page, with no publish (${said})`)
    said = await statuses(`/volunteer/${open.slug}`)
    check(said === 'Full', `and on its own (${said})`)
    for (const width of [375, 1280]) {
      await browser.width(width)
      for (const path of ['/volunteer', `/volunteer/${open.slug}`, keptAt]) {
        await browser.open(`${origin}${path}`, 'light')
        const wide = await browser.evaluate('document.documentElement.scrollWidth')
        check(wide <= width, `${path} does not scroll sideways at ${width} (${wide})`)
      }
    }
  } finally {
    Object.assign(open, before)
    await browser.close()
  }
}

/**
 * The starter's calendar files, an event type's page (the events page
 * with its first list, the one with the tabs, narrowed), the news list's search, and /live
 * in each state. The stream is left as it was found.
 */
async function checkStarterEvents(origin, fixture, chrome) {
  log("\nThe starter's event types, calendar files, news search and live page")
  const view = async (path) => {
    const res = await get(origin, path)
    const html = await res.text()
    const main = html.slice(html.indexOf('<main'), html.lastIndexOf('</main>'))
    return {
      status: res.status, html, main, text: plain(main),
      h1: tags(html, 'h1').length === 1 ? plain(/<h1\b[^>]*>([\s\S]*?)<\/h1>/.exec(html)[1]) : null,
      title: plain(/<title>([\s\S]*?)<\/title>/.exec(html)?.[1] ?? ''),
      canonical: /<link rel="canonical" href="([^"]*)"/.exec(html)?.[1],
      control: res.headers.get('cache-control') ?? '', cache: res.headers.get('x-backgold-cache'), headers: res.headers,
    }
  }

  const republish = async () => {
    const hook = await signedWebhook(origin, fixture.bump(fixture.state.headline), WEBHOOK_SECRET)
    if (hook.status !== 204) throw new CheckFailed(`the webhook answered ${hook.status}`)
  }

  // Calendar files. Each line is at most 75 bytes; a folded one is read back whole.
  const calendar = async (path) => {
    const res = await get(origin, path)
    const body = await res.text()
    const lines = body.split('\r\n')
    const whole = body.replace(/\r\n /g, '')
    const events = whole.split('BEGIN:VEVENT\r\n').slice(1).map((part) => Object.fromEntries(part.split('\r\nEND:VEVENT')[0].split('\r\n').map((line) => [line.slice(0, line.indexOf(':')), line.slice(line.indexOf(':') + 1)])))
    const formed = lines[0] === 'BEGIN:VCALENDAR' && lines.at(-2) === 'END:VCALENDAR' && lines.at(-1) === '' && !/[^\r]\n/.test(body) && lines.every((line) => Buffer.byteLength(line) <= 75) && whole.split('END:VEVENT').length - 1 === events.length
    return { status: res.status, type: res.headers.get('content-type') ?? '', file: res.headers.get('content-disposition') ?? '', formed, folds: lines.some((line) => line.startsWith(' ')), name: /\r\nX-WR-CALNAME:([^\r]*)/.exec(whole)?.[1], events }
  }
  const slugs = fixture.data.events.upcoming.map((e) => new URL(e.url).pathname.slice(1))
  const all = await calendar('/events.ics')
  check(all.status === 200 && /^text\/calendar/.test(all.type) && all.file.includes('filename="events.ics"') && all.formed && /. events$/.test(all.name ?? ''), `/events.ics is a well-formed calendar file, named for the site (${all.status}, ${all.type}, ${all.name})`)
  check(all.events.map((e) => e.URL).sort().join() === slugs.map((slug) => `${origin}/events/${slug}`).sort().join(), `it holds every upcoming event, each linking to its page on this site (${all.events.length} of ${slugs.length})`)
  const rally = all.events.find((e) => e.UID?.startsWith('evt_s2@'))
  check(all.folds && rally?.SUMMARY === 'Rally for open books\\; speakers\\, music and a potluck supper — bring a dish\\, a neighbor and a chair' && rally.LOCATION === 'Courthouse lawn\\, Fenwick', `commas and semicolons are escaped, and a long line is folded (${rally?.SUMMARY})`)
  const one = await calendar('/events/gotv-dinner.ics')
  const dinner = one.events[0]
  check(
    one.status === 200 && /^text\/calendar/.test(one.type) && one.formed && one.events.length === 1 && dinner.SUMMARY === 'Get-out-the-vote dinner' && dinner.DTSTART === '20261101T183000Z' && /^\d{8}T\d{6}Z$/.test(dinner.DTEND) && dinner.DTEND > dinner.DTSTART && dinner.LOCATION?.startsWith('Fenwick Union Depot') && dinner.URL === `${origin}/events/gotv-dinner`,
    `/events/gotv-dinner.ics is that one event (${one.status}, ${JSON.stringify(dinner)})`,
  )
  const fields = fixture.data.events.fields
  try {
    fixture.data.events.fields = { ...fields, 'gotv-dinner': { title: 'Dinner\u0000 and\u0007\tdancing\r\nall\u001b night\u007f\u0085', venue: 'The\u0001 Depot', address: '1\u000b Main\u000c St' } }
    await fetch(`${fixture.origin}/__bump`, { method: 'POST' })
    await get(origin, '/api/backgold/revalidate', { method: 'POST', headers: { Authorization: `Bearer ${WEBHOOK_SECRET}` } })
    const odd = await calendar('/events/gotv-dinner.ics')
    check(odd.formed && odd.events[0]?.SUMMARY === 'Dinner and dancing\\nall night' && odd.events[0].LOCATION === 'The Depot\\, 1 Main St', `control characters are dropped from a calendar file, its line breaks escaped (${JSON.stringify(odd.events[0])})`)
  } finally {
    fixture.data.events.fields = fields
    await fetch(`${fixture.origin}/__bump`, { method: 'POST' })
    await get(origin, '/api/backgold/revalidate', { method: 'POST', headers: { Authorization: `Bearer ${WEBHOOK_SECRET}` } })
  }
  check((await view('/events/no-such-event.ics')).status === 404, 'a calendar file for no event is a 404')
  let page = await view('/events/gotv-dinner')
  check(/<a href="\/events\/gotv-dinner\.ics">Add to calendar<\/a>/.test(page.main), "an event's page links its calendar file")

  // The events page and a type's.
  const lists = (html) => sectionsOf(html).filter((s) => s.type === 'EventsList').map((s) => s.html)
  const titlesOf = (list) => [...list.matchAll(/<h3 class="event-title">([\s\S]*?)<\/h3>/g)].map((m) => plain(m[1]))
  const tabsOf = (html) => [...(/<nav class="event-tabs"[\s\S]*?<\/nav>/.exec(html)?.[0] ?? '').matchAll(/<a href="([^"]*)"([^>]*)>([^<]*)<\/a>/g)].map((m) => `${m[2].includes('aria-current="page"') ? '*' : ''}${m[3]} ${m[1]}`).join(', ')
  page = await view('/events')
  const first = lists(page.html)
  check(page.status === 200 && tabsOf(first[0]) === '*All /events, Meetings /events/meeting, Volunteer /events/volunteer, Fundraisers /events/fundraiser', `/events has a tab for each type with an upcoming event, All current (${tabsOf(first[0])})`)
  check(page.html.split('class="event-tabs"').length === 2 && page.html.split('href="/events.ics"').length === 2 && first[0].includes('<a href="/events.ics">Add every event to your calendar</a>'), 'the tabs and the link to the whole calendar are on its first list alone')
  check((await view('/events')).cache === 'HIT', 'and the page is stored')
  try {
    fixture.state.failing = (path, query) => path === '/events' && query.get('limit') === '1'
    await republish()
    for (let time = 0; time < 2; time++) {
      page = await view('/events')
      check(page.status === 200 && titlesOf(lists(page.html)[0]).length > 0 && !/class="event-tabs"/.test(page.html) && /no-store/.test(page.control) && page.cache !== 'HIT', `when the types cannot be read the list draws without its tabs, and the page is not stored (${page.status}, ${page.control}, ${page.cache})`)
    }
  } finally {
    fixture.state.failing = null
  }
  check(tabsOf((await view('/events')).html).startsWith('*All /events, '), 'and the next view has them again')
  const issues = await view('/issues')
  check(lists(issues.html).length > 0 && !/class="event-tabs"|events\.ics/.test(issues.html), 'an events list on another page has neither')
  page = await view('/events/volunteer')
  const narrowed = lists(page.html)
  const volunteering = ['Door-knock Saturday in Alder County', 'New member night', 'How to run a fundraiser']
  check(
    page.status === 200 && narrowed.length === 3 && titlesOf(narrowed[0]).join() === volunteering.join() && narrowed.slice(1).every((list, i) => titlesOf(list).join() === titlesOf(first[i + 1]).join()),
    `/events/volunteer is the events page, the list with the tabs holding that type's events and the others as they were (${page.status}, ${JSON.stringify(narrowed.map(titlesOf))})`,
  )
  check(tabsOf(narrowed[0]) === 'All /events, Meetings /events/meeting, *Volunteer /events/volunteer, Fundraisers /events/fundraiser', `its tab is current (${tabsOf(narrowed[0])})`)
  check(page.h1 === 'Events' && page.title === 'Volunteer · Events' && page.canonical === `${origin}/events/volunteer` && page.headers.get('x-backgold-page') === 'lp_events', `one <h1>, its own title and canonical address, counted as the events page (${page.h1}, ${page.title}, ${page.canonical})`)
  const asked = fixture.state.seen.filter((s) => s.path === '/events').map((s) => new URLSearchParams(s.search)).filter((s) => s.get('type') === 'volunteer').map((s) => s.get('limit')).sort()
  check(asked.join() === '50', `it read GET /events?type=volunteer once, the list's limit of 80 held to the 50 a read answers (${asked})`)
  page = await view('/events/fundraiser')
  check(page.status === 200 && page.title === 'Fundraisers · Events' && titlesOf(lists(page.html)[0]).join() === 'Get-out-the-vote dinner', `/events/fundraiser is the type's page, though an event has that slug (${page.title})`)
  page = await view('/events/rally')
  check(page.status === 200 && page.h1?.startsWith('Rally for open books'), `/events/rally is the event with that slug, the type having none coming up (${page.status}, ${page.h1})`)
  for (const path of ['/events/debate', '/events/no-such-type', '/events/live']) {
    page = await view(path)
    check(page.status === 404, `${path} (a type with nothing coming up, no such type, no event) is a 404 (got ${page.status})`)
  }

  // The menus on a type's page follow the events page; a convention site's calendar names the home for its own event.
  const menu = fixture.data.menus.primary
  const only = { id: 'nav_events_only', label: 'Host an event', kind: 'page', target: { kind: 'page', slug: 'issues' }, url: '/issues', external: false, header_button: false, shows_on: { rule: 'only_pages', pages: [{ id: 'lp_events', url: '/events' }] }, children: [] }
  try {
    fixture.data.menus.primary = { ...menu, items: [...menu.items, only] }
    await republish()
    const shown = []
    for (const path of ['/events', '/events/volunteer', '/events/gotv-dinner', '/blog']) shown.push((await view(path)).html.includes('>Host an event</a>'))
    check(shown.join() === 'true,true,false,false', `a link that shows only on the events page shows on a type's page too, and nowhere else (${shown})`)
  } finally {
    fixture.data.menus.primary = menu
  }
  try {
    await fetch(`${fixture.origin}/__site-event?slug=candidate-forum`, { method: 'POST' })
    await republish()
    const bound = await calendar('/events.ics')
    const urls = Object.fromEntries(bound.events.map((e) => [e.UID.split('@')[0], e.URL]))
    check(bound.formed && urls.evt_w1 === `${origin}/` && urls.evt_w3 === `${origin}/events/gotv-dinner`, `on a convention site the calendar names the home for its own event, and another's page as anywhere (${urls.evt_w1}, ${urls.evt_w3})`)
    const own = await calendar('/events/candidate-forum.ics')
    check(own.status === 200 && own.formed && own.events[0]?.URL === `${origin}/`, `and so does the event's own file (${own.status}, ${own.events[0]?.URL})`)
  } finally {
    await fetch(`${fixture.origin}/__site-event?slug=`, { method: 'POST' })
    await republish()
  }

  // The news list's search.
  const cardsOf = (main) => [...main.matchAll(/<h2 class="card-title">\s*<a[^>]*>([^<]*)<\/a>/g)].map((m) => decode(m[1]))
  const box = (main) => /<form class="news-search"[\s\S]*?<\/form>/.exec(main)?.[0] ?? ''
  const unstored = (p) => /no-store/.test(p.control) && p.cache !== 'HIT'
  const list = await view('/blog')
  check(
    /<form class="news-search" role="search" method="get" action="\/blog">/.test(box(list.main)) && /<label for="news-search">Search blog<\/label>/.test(box(list.main)) && /<input id="news-search" type="search" name="q"/.test(box(list.main)) && list.headers.get('x-backgold-reads-query') === 'q' && !/no-store/.test(list.control),
    `the news list has a labeled search box, a plain GET form, and names q as a query it reads (${list.headers.get('x-backgold-reads-query')})`,
  )
  for (let time = 0; time < 2; time++) {
    page = await view('/blog?q=%20the%20')
    check(page.status === 200 && page.text.includes('2 posts match ‘the’.') && cardsOf(page.main).length === 2 && !/class="pager"/.test(page.main) && box(page.main).includes('value="the"') && unstored(page), `/blog?q=the lists the two posts that match, with no pager, and is not stored (${page.status}, ${cardsOf(page.main)}, ${page.control}, ${page.cache})`)
  }
  check(fixture.state.seen.some((s) => s.path === '/entries/post' && new URLSearchParams(s.search).get('q') === 'the'), 'it read GET /entries/post?q=the')
  page = await view('/blog?q=levy%2C+explained')
  check(page.text.includes('1 post matches ‘levy, explained’.') && cardsOf(page.main).join() === 'The levy, explained', `one match says so (${cardsOf(page.main)})`)
  page = await view('/blog?q=zz%3Cb%3E')
  check(page.status === 200 && page.text.includes('No posts match ‘zz<b>’.') && cardsOf(page.main).length === 0 && unstored(page), 'a search nothing matches says so, its words escaped')
  const searches = () => fixture.state.seen.filter((s) => new URLSearchParams(s.search).has('q')).length
  const before = searches()
  for (const path of ['/blog?q=x', `/blog?q=${'a'.repeat(81)}`]) {
    page = await view(path)
    check(cardsOf(page.main).join() === cardsOf(list.main).join() && !page.main.includes('news-found') && unstored(page) && searches() === before, `${path.slice(0, 12)} (not 2 to 80 characters) is the list, not stored, and asks BackGold for no search`)
  }
  page = await view('/blog?q=')
  check(cardsOf(page.main).join() === cardsOf(list.main).join() && !page.main.includes('news-found') && searches() === before, 'an empty search is the list')
  page = await view('/blog')
  check(!page.main.includes('news-found') && cardsOf(page.main).join() === cardsOf(list.main).join(), 'the list at its own address is still the list')
  const term = fixture.data.entries.post.flatMap((e) => e.terms).find((t) => t.taxonomy === 'tag')
  page = await view(`/blog/tag/${term.slug}`)
  check(page.status === 200 && box(page.main).includes('action="/blog"'), `a tag's list has the box too, sending to the news list (${page.status})`)
  for (const path of ['/endorsements', '/newsletters']) check(box((await view(path)).main) === '', `${path}, which has no search, has no box`)

  // /live, as the stream moves. Revalidate drops the Worker's held answer.
  const found = fixture.state.live
  const to = async (status) => {
    fixture.state.live = status
    const res = await get(origin, '/api/backgold/revalidate', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${WEBHOOK_SECRET}` } })
    await res.text()
    if (res.status !== 204) throw new CheckFailed(`revalidate answered ${res.status}`)
  }
  const frames = (p) => tags(p.main, 'iframe').map((tag) => decode(/\bsrc="([^"]*)"/.exec(tag)?.[1] ?? ''))
  const watch = `https://www.youtube.com/watch?v=${LIVE_VIDEO}`
  const browser = chrome ? await headlessChrome(chrome) : null
  // The header's links to /live, one in each of its two menus, each with whether it is its menu's last and current.
  const watchLinks = (p) => [...(/<header class="site-header[\s\S]*?<\/header>/.exec(p.html)?.[0] ?? '').matchAll(/<a href="\/live"([^>]*)>([^<]*)<\/a><\/li><\/ul><\/nav>/g)].map((m) => `${m[2]}${m[1].includes('aria-current="page"') ? ' (current)' : ''}`).join(', ')
  const noWatchLink = (p) => !/<a href="\/live"/.test(/<header[\s\S]*?<\/header>/.exec(p.html)[0])
  const look = async (name, form) => {
    if (!browser) return
    for (const width of [375, 1280]) {
      await browser.width(width)
      await browser.open(`${origin}/live`, 'light')
      const seen = await browser.evaluate(`(() => {
        const time = document.querySelector('time[data-local-time]')
        const own = time && new Intl.DateTimeFormat('en-US', ${JSON.stringify(form ?? {})}).format(new Date(time.dateTime))
        return { over: document.documentElement.scrollWidth - innerWidth, said: time?.textContent ?? null, own }
      })()`)
      check(seen.over <= 0 && seen.said === seen.own, `${width}: /live ${name} has no sideways scroll, its time on the reader's clock (${JSON.stringify(seen)})`)
    }
  }
  try {
    await to('off')
    page = await view('/live')
    check(page.status === 200 && page.h1 === 'Not live right now' && page.text.includes('goes live, the stream plays here.') && frames(page).length === 0 && page.title.startsWith('Watch Live · ') && page.canonical === `${origin}/live`, `/live with nothing on says so, with no player (${page.status}, ${page.h1}, ${page.title})`)
    const videos = [...new Set([...page.main.matchAll(/href="(\/videos\/[^"]+)"/g)].map((m) => m[1]))]
    check(videos.join(' ') === '/videos/ask-the-treasurer /videos/reading-the-levy /videos/the-budget-hearing' && !page.main.includes('All videos'), `and has the three newest videos, and no link to a list BackGold names no address for (${videos.join(' ')})`)
    check(noWatchLink(page) && noWatchLink(await view('/')), 'and no header links to it')
    await look('off')
    check((await view('/live')).cache === 'HIT', 'and the page is stored')
    try {
      fixture.state.failing = (path) => path === '/entries/video'
      await republish()
      for (let time = 0; time < 2; time++) {
        page = await view('/live')
        check(page.status === 200 && page.h1 === 'Not live right now' && !page.main.includes('href="/videos/') && /no-store/.test(page.control) && page.cache !== 'HIT', `when the videos cannot be read /live still draws, and is not stored (${page.status}, ${page.control}, ${page.cache})`)
      }
    } finally {
      fixture.state.failing = null
    }
    check((await view('/live')).main.includes('href="/videos/ask-the-treasurer"') && (await view('/live')).cache === 'HIT', 'and once they can, the page is whole and stored again')

    await to('live')
    page = await view('/live')
    check(page.cache === 'MISS' && page.h1 === 'Live from the levy hearing' && page.title.startsWith('Live now: Live from the levy hearing · '), `live, it renders afresh under the stream's title (${page.cache}, ${page.title})`)
    check(frames(page).join(' ') === `https://www.youtube.com/embed/${LIVE_VIDEO}?autoplay=1&rel=0 https://www.youtube.com/live_chat?v=${LIVE_VIDEO}&embed_domain=127.0.0.1`, `its frames are YouTube's player and chat, and no other (${frames(page).join(' ')})`)
    check(new RegExp(`Live now, since <time datetime="${liveStream('live').started_at}"[^>]*>\\d{1,2}:\\d{2}\\s[AP]M UTC</time>`).test(page.main) && page.main.includes(`href="${watch}"`), 'it says since when, in UTC without script, and links to YouTube')
    check((await view('/live')).cache === 'HIT', 'and the live page is stored')
    check(watchLinks(page) === 'Watch Live (current), Watch Live (current)', `the header's menu ends with Watch Live, current here (${watchLinks(page)})`)
    const home = await view('/')
    check(home.cache === 'MISS' && watchLinks(home) === 'Watch Live, Watch Live', `and on every page, home rendered afresh for it (${home.cache}, ${watchLinks(home)})`)
    try {
      fixture.data.menus.primary = { ...menu, items: [{ ...only, label: 'Our stream', url: '/live', shows_on: { rule: 'every_page' } }, ...menu.items] }
      await republish()
      const own = (await view('/')).html
      check(own.split('<a href="/live"').length === 3 && !own.includes('Watch Live'), "a menu with its own link to /live keeps that one alone")
    } finally {
      fixture.data.menus.primary = menu
      await republish()
    }
    await look('live', { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' })

    await to('upcoming')
    page = await view('/live')
    check(page.h1 === 'Thursday night live: the levy vote' && frames(page).length === 0 && page.title.startsWith('Next live: ') && page.main.includes(`<a class="live-still" href="${watch}"`), `upcoming, it has the stream's picture and title, with no player (${page.h1})`)
    check(/Next live: <time datetime="[^"]+T23:30:00\.000Z"[^>]*>[A-Z][a-z]+day, [A-Z][a-z]+ \d{1,2} at 11:30\sPM UTC<\/time>/.test(page.main), 'and when it starts, in UTC without script')
    check(noWatchLink(page) && noWatchLink(await view('/')), 'the header has no Watch Live before the stream starts')
    await look('upcoming', { weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' })
  } finally {
    await browser?.close()
    await to(found)
  }
}

/**
 * /membership-offers: a benefit is printed only with an offer that includes
 * it, in the starter's one component and the kit's three layouts; a free tier
 * reads "Free", never $0; and the offer the organization marked is the
 * starter's set-apart tile and the tiers layout's filled card, whose button,
 * read in Chrome, stands out from it.
 */
async function checkMembershipOffers(origin, chrome) {
  log('\nMembership offers with their own benefits')
  const res = await get(origin, '/membership-offers')
  const html = await res.text()
  check(res.status === 200, `GET /membership-offers is 200 (got ${res.status})`)
  const drawn = sectionsOf(html).filter((s) => s.type === 'Membership')
  check(drawn.length === 6, `it draws its six Membership sections (${drawn.length} drawn)`)
  const [ownCard, ownTiers, ownCompare, sharedCard, sharedTiers, sharedCompare] = drawn.map((s) => s.html)
  /** How many times a section prints each benefit. */
  const printed = (markup) => OWN_BENEFITS.map((benefit) => plain(markup).split(benefit).length - 1).join()
  // The kit's card layout names the free tier and prices the paid ones; every other drawing has a price for each.
  const priced = PARTY ? [ownTiers, ownCompare, sharedTiers, sharedCompare] : drawn.map((s) => s.html)
  check(priced.every((s) => /\bFree\b/.test(plain(s))) && drawn.every((s) => !/\$0(?!\d)/.test(plain(s.html))), 'the free tier reads "Free", and nothing reads $0')
  if (!PARTY) {
    check([ownCard, ownTiers, ownCompare].every((s) => printed(s) === '3,2,1'), 'differing lists: each offer’s tile has its own benefits, and no other')
    check([sharedCard, sharedTiers, sharedCompare].every((s) => printed(s) === '1,1,1'), 'one list: printed once for the program')
    const tiles = ownCard.split(/(?=<li class="tile)/).slice(1)
    check(
      tiles.map((tile) => /^<li class="tile tile-featured"/.test(tile) && /<span class="badge"[^>]*>Where we hope you start<\/span>/.test(tile)).join() === 'false,false,true' && !/tile-featured|class="badge"/.test(sharedCard),
      'the tile of the offer the organization marked is set apart, with its label in a badge; with none marked, no tile is',
    )
    return
  }
  check(printed(ownCard) === '3,2,1' && printed(sharedCard) === '1,1,1', 'card: each offer’s own benefits under its name when they differ, one list when they do not')
  const least = [...ownCard.matchAll(/<p class="ms-line"[^>]*>([\s\S]*?)<\/p>/g)].map((m) => plain(m[1])).join('; ')
  check(least === '$10 /mo a month; $120 /yr a year' && plain(ownCard).includes('3 ways to join: Friend, Member and Sustainer'), `card: the least price is a paid offer’s, and the free tier is one of the ways to join (${least})`)
  const cards = ownTiers.split(/(?=<li class="ms-tier)/).slice(1)
  check(cards.map(printed).join(' ') === '1,0,0 1,1,0 1,1,1', 'tiers: each card has its own benefits, and no other')
  check(
    cards.map((card) => /^<li class="[^"]*\bms-tier-featured\b/.test(card) && plain(card).includes('Where we hope you start')).join() === 'false,false,true' && plain(ownTiers).split('Where we hope you start').length === 2,
    'tiers: the offer the organization marked is the filled card, with its label',
  )
  check(printed(sharedTiers) === '3,3,3' && /<li class="ms-tier ms-tier-featured"[^>]*>(?:(?!<li).)*Member</s.test(sharedTiers), 'tiers: with one list every card has it, and with no offer marked the middle of three is filled')
  const cells = (markup) => [...markup.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)].map((m) => (plain(m[1]).endsWith('Not included') ? 0 : plain(m[1]) === 'Included' ? 1 : '?')).join('')
  check(cells(ownCompare) === '111011001' && cells(sharedCompare) === '111111111', `compare: a cell is checked only where the offer includes the benefit, and the others say "Not included" (${cells(ownCompare)}, ${cells(sharedCompare)})`)
  const browser = await headlessChrome(chrome)
  try {
    for (const scheme of ['light', 'dark']) {
      await browser.open(`${origin}/membership-offers`, scheme)
      const { words, edge } = await browser.evaluate(`(() => {
        const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
        const light = (color) => {
          pen.clearRect(0, 0, 1, 1)
          pen.fillStyle = color
          pen.fillRect(0, 0, 1, 1)
          const [r, g, b] = [...pen.getImageData(0, 0, 1, 1).data].map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
          return 0.2126 * r + 0.7152 * g + 0.0722 * b
        }
        const ratio = (a, b) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05)
        const card = document.querySelector('.ms-tier-featured')
        const button = getComputedStyle(card.querySelector('.ms-tier-join'))
        return { words: ratio(button.color, button.backgroundColor), edge: ratio(button.backgroundColor, getComputedStyle(card).backgroundColor) }
      })()`)
      check(words >= 4.5 && edge >= 3, `${scheme}: the filled card’s button stands out from the card (${edge.toFixed(2)}:1) and its words read on it (${words.toFixed(2)}:1)`)
    }
  } finally {
    await browser.close()
  }
}

// ── The party boards' data drawings ──────────────────────────────────────────

/** The markup of the page's section of `type` that contains `marker`. */
function sectionWith(html, type, marker) {
  return sectionsOf(html).find((s) => s.type === type && s.html.includes(marker))?.html ?? ''
}

/** Text with tags dropped and entities decoded, whitespace collapsed. */
const plain = (html) => decode(html.replace(/<script\b[\s\S]*?<\/script>/g, ' ').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim()

/**
 * Runs the page's live-counts script as a browser would after load, against
 * a stand-in document holding the page's `data-bg-live` slots, with the real
 * fetch (so it reads the fixture api). Returns each slot's id and text.
 */
async function runLiveScript(html) {
  const tag = /<script\b([^>]*\bdata-bg-live-api="[^"]*"[^>]*)>([\s\S]*?)<\/script>/.exec(html)
  if (!tag) throw new CheckFailed('the page has no live-counts script')
  const attributes = Object.fromEntries([...tag[1].matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1], decode(m[2])]))
  const slots = [...html.matchAll(/\bdata-bg-live="([^"]*)"/g)].map((m) => {
    const id = decode(m[1])
    const data = {}
    return { id, textContent: '', data, getAttribute: (name) => (name === 'data-bg-live' ? id : (data[name] ?? null)), setAttribute: (name, value) => (data[name] = value) }
  })
  const reads = []
  const document = {
    readyState: 'complete',
    currentScript: { getAttribute: (name) => attributes[name] ?? null },
    querySelectorAll: (selector) => (selector === '[data-bg-live]' ? slots : []),
    addEventListener: () => {},
  }
  runInNewContext(tag[2], {
    document,
    fetch: (...args) => {
      const read = fetch(...args)
      reads.push(read)
      return read
    },
    encodeURIComponent,
    isFinite,
  })
  await Promise.allSettled(reads)
  await new Promise((r) => setTimeout(r, 100))
  return { attributes, slots, reads: reads.length }
}

/**
 * Runs `body` as a module in the copy, where `server` is a vite server on the
 * copy's own astro and vite (no astro.config, so no adapter) that loads the
 * template's source, and returns what `body` prints as one `PROBE <json>` line.
 */
function probe(siteDir, name, body) {
  const file = join(siteDir, `${name}-probe.mjs`)
  writeFileSync(
    file,
    `import { createServer } from 'vite'
import { getViteConfig } from 'astro/config'
const config = await getViteConfig({ logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false }, ssr: { noExternal: ['@backgold/template-kit'] } }, { configFile: false, logLevel: 'silent' })({ command: 'serve', mode: 'test' })
const server = await createServer({ ...config, configFile: false })
try {
${body}
} finally {
  await server.close()
}
`,
  )
  const result = spawnSync('node', [file], { cwd: siteDir, encoding: 'utf8', env: process.env })
  rmSync(file, { force: true })
  const line = (result.stdout ?? '').split('\n').find((l) => l.startsWith('PROBE '))
  if (result.status !== 0 || !line) throw new Error(`the ${name} probe exited with ${result.status}\n${result.stdout}${result.stderr}`)
  return JSON.parse(line.slice(6))
}

// Renders LiveCounts.astro alone with Astro's container, with a first-party
// locals.backgold, and prints the markup.
const FIRST_PARTY_PROBE = `  const { experimental_AstroContainer } = await server.ssrLoadModule('astro/container')
  const { default: LiveCounts } = await server.ssrLoadModule('@backgold/template-kit/components/sections/EventsList/LiveCounts.astro')
  const container = await experimental_AstroContainer.create()
  const html = await container.renderToString(LiveCounts, { locals: { backgold: { firstParty: true, setup: null } } })
  console.log('PROBE ' + JSON.stringify(html))`

/**
 * First-party live counts, unit-level (the fixture api cannot answer on the
 * site's own origin): the script a first-party site writes asks the
 * same-origin path and carries no key, and run as a browser would it sends
 * no Authorization header.
 */
async function checkFirstPartyLive(siteDir) {
  log('\nFirst-party live counts (LiveCounts rendered alone, first-party locals)')
  const html = probe(siteDir, 'live-first-party', FIRST_PARTY_PROBE)
  const tag = /<script\b([^>]*\bdata-bg-live-api="[^"]*"[^>]*)>([\s\S]*?)<\/script>/.exec(html)
  check(tag !== null && /\bdata-bg-live-api="\/api\/content\/v1\/events\/live"/.test(tag[1]), 'first-party, the script asks the same-origin path /api/content/v1/events/live')
  check(!/data-bg-live-key/.test(tag[1]), 'and carries no key attribute')
  const slot = { textContent: '', getAttribute: (name) => (name === 'data-bg-live' ? 'evt_w1' : null), setAttribute: () => {} }
  const asked = []
  runInNewContext(tag[2], {
    document: {
      readyState: 'complete',
      currentScript: { getAttribute: (name) => (name === 'data-bg-live-api' ? '/api/content/v1/events/live' : null) },
      querySelectorAll: () => [slot],
      addEventListener: () => {},
    },
    fetch: (url, init) => {
      asked.push({ url, headers: init?.headers ?? {} })
      return Promise.resolve({ ok: true, json: () => Promise.resolve({ events: [{ id: 'evt_w1', going: 3, seats_left: null }] }) })
    },
    encodeURIComponent,
    isFinite,
  })
  await new Promise((r) => setTimeout(r, 50))
  check(
    asked.length === 1 && asked[0].url === '/api/content/v1/events/live?ids=evt_w1' && !Object.keys(asked[0].headers).some((h) => h.toLowerCase() === 'authorization') && slot.textContent === '3 going',
    `run as a browser would, it asks /api/content/v1/events/live?ids=evt_w1 with no Authorization header and fills the slot (${JSON.stringify(asked)}, "${slot.textContent}")`,
  )
}

/** The party template's own faces, as its src/template.ts gives them to the kit. */
const PARTY_FACES = {
  heading: 'Fraunces:ital,opsz,wght@0,9..144,500;0,9..144,600;0,9..144,800;1,9..144,500',
  body: 'Public+Sans:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400',
}

/**
 * First-party faces, unit-level (the Worker under test reads with a site key):
 * the kit's src/lib/fonts.ts, given the party's own faces (PARTY_FACES, as
 * templates/party/src/template.ts names them), names each theme file by its same-origin path, as a hosted
 * page does, with nothing to preconnect; a system face downloads nothing; a
 * face it cannot read keeps the template's own face for that slot alone.
 */
function checkFirstPartyFonts(siteDir, theme) {
  log('\nFirst-party faces (the kit\'s src/lib/fonts.ts alone, with the party\'s faces)')
  const fonts = probe(
    siteDir,
    'fonts-first-party',
    `  const { siteFonts } = await server.ssrLoadModule('@backgold/template-kit/lib/fonts')
  const own = ${JSON.stringify(PARTY_FACES)}
  const theme = ${JSON.stringify(theme)}
  const system = { ...theme, fonts: { ...theme.fonts, heading: { family: 'Georgia', stack: "Georgia,'Times New Roman',Times,serif", source: 'system', files: [] } } }
  const unreadable = { ...theme, fonts: { ...theme.fonts, heading: { ...theme.fonts.heading, stack: '"Roboto Slab"}body{color:red' } } }
  console.log('PROBE ' + JSON.stringify({ theme: siteFonts(theme, true, own), system: siteFonts(system, true, own), unreadable: siteFonts(unreadable, true, own) }))`,
  )
  const sources = (css) => [...css.matchAll(/src:url\(([^)]+)\)/g)].map((m) => m[1])
  const paths = [theme.fonts.heading, theme.fonts.body].flatMap((face) => face.files.map((file) => new URL(file.url).pathname))
  check(
    JSON.stringify(sources(fonts.theme.css)) === JSON.stringify(paths) && paths.every((p) => /^\/lp-runtime\/[0-9a-f]{64}\.woff2$/.test(p)) && fonts.theme.preconnects.length === 0 && fonts.theme.stylesheet === null,
    `first-party, every theme file loads from the site's own host at /lp-runtime/<hash>.woff2, as on a hosted page, with nothing preconnected (${paths.length} files)`,
  )
  check(
    fonts.system.css.startsWith(`:root{--site-font-heading:Georgia,'Times New Roman',Times,serif;--site-font-body:${theme.fonts.body.stack}}`) &&
      !fonts.system.css.includes('"Georgia"') &&
      sources(fonts.system.css).length === theme.fonts.body.files.length,
    'a system face sets its stack and downloads nothing',
  )
  check(
    !fonts.unreadable.css.includes('Roboto Slab') && !fonts.unreadable.css.includes('}body') &&
      fonts.unreadable.stylesheet === 'https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,500;0,9..144,600;0,9..144,800;1,9..144,500&display=swap' &&
      fonts.unreadable.css.includes(`--site-font-body:${theme.fonts.body.stack}`),
    `a face it cannot read keeps the template's own for that slot alone (heading from ${fonts.unreadable.stylesheet}; body the theme's)`,
  )
}

async function checkPartyBoards(origin, fixture) {
  log('\nParty boards: live counts, tickets, event types, news search, roster, seats')
  const liveReads = () => fixture.state.seen.filter((s) => s.path === '/events/live')

  // A6: the events page.
  const beforeLive = liveReads().length
  let res = await get(origin, '/events')
  let html = await res.text()
  check(res.status === 200 && tags(html, 'h1').length === 1, `GET /events is 200 with one <h1> (got ${res.status})`)
  check(liveReads().length === beforeLive, 'rendering /events reads no live counts on the server')
  const agenda = sectionWith(html, 'EventsList', 'class="agenda"')
  const cards = sectionWith(html, 'EventsList', 'class="ev-cards"')
  check(agenda !== '' && cards !== '', 'the events page draws its Agenda and its Cards sections')
  const slotIds = (markup) => [...markup.matchAll(/<(?:span|p)\b[^>]*\bdata-bg-live="([^"]+)"[^>]*><\/(?:span|p)>/g)].map((m) => m[1])
  const upcomingIds = fixture.data.events.upcoming.map((e) => e.id)
  check(
    JSON.stringify(slotIds(agenda)) === JSON.stringify(upcomingIds) && JSON.stringify(slotIds(cards)) === JSON.stringify(['evt_w1', 'evt_w3']),
    `each agenda row and card has an empty data-bg-live slot named by its event id (${slotIds(agenda).join(', ')} / ${slotIds(cards).join(', ')})`,
  )
  const liveScripts = html.split('data-bg-live-api=').length - 1
  check(liveScripts === 1, `the live-counts script is on the page once for three event sections (found ${liveScripts})`)
  const ran = await runLiveScript(html)
  check(
    ran.attributes['data-bg-live-api'] === `${fixture.origin}/api/content/v1/events/live` && ran.attributes['data-bg-live-key'] === SITE_KEY,
    "the script reads the api's /events/live with the publishable key",
  )
  const read = liveReads().at(-1)
  // The calendar's month adds its own events, after the agenda's and the cards'.
  const pageIds = [...upcomingIds, 'evt_c1', 'evt_c2', 'evt_c3']
  check(
    ran.reads === 1 && read && read.key === SITE_KEY && decodeURIComponent(read.search) === `?ids=${pageIds.join(',')}`,
    `run as a browser would, it asks once for every id on the page (${read ? decodeURIComponent(read.search) : 'no read'})`,
  )
  const filled = Object.fromEntries(upcomingIds.map((id) => [id, ran.slots.filter((s) => s.id === id).map((s) => s.textContent)]))
  check(
    filled.evt_w1.every((t) => t === '142 going') &&
      filled.evt_w3.every((t) => t === '88 going · 12 seats left') &&
      filled.evt_w2.every((t) => t === '') &&
      filled.evt_w4.every((t) => t === '') &&
      filled.evt_w1.length === 2 &&
      filled.evt_w3.length === 2,
    `it fills each slot: "142 going", "88 going · 12 seats left", and nothing for an event left out or with no one going (${JSON.stringify(filled)})`,
  )
  const numbers = Object.fromEntries(upcomingIds.map((id) => [id, ran.slots.find((s) => s.id === id)?.data ?? null]))
  check(
    JSON.stringify(numbers.evt_w1) === '{"data-going":"142"}' &&
      JSON.stringify(numbers.evt_w3) === '{"data-going":"88","data-capacity":"100"}' &&
      JSON.stringify(numbers.evt_w2) === '{}',
    `and writes the numbers on each slot it fills: data-going, and data-capacity where the event has seats (${JSON.stringify(numbers)})`,
  )
  const actions = (markup) => [...markup.matchAll(/<a class="button[^"]*" href="([^"]*)"[^>]*>\s*([^<]*?)\s*<span class="visually-hidden"[^>]*>: ([^<]*)<\/span>/g)].map((m) => [decode(m[3]), m[2], decode(m[1])])
  const agendaActions = Object.fromEntries(actions(agenda).map(([title, label, href]) => [title, `${label} ${href}`]))
  check(
    agendaActions['Get-out-the-vote dinner'] === 'Get tickets /events/gotv-dinner' &&
      agendaActions['Harlow County candidate forum'] === 'RSVP /events/candidate-forum' &&
      agendaActions['New member night'] === 'Details /events/new-member-night',
    `the agenda's buttons open each event's page on the site: Get tickets, RSVP, Details once registration closed (${JSON.stringify(agendaActions)})`,
  )
  check(
    actions(cards).some(([title, label, href]) => title === 'Get-out-the-vote dinner' && label === 'Get tickets' && href === '/events/gotv-dinner'),
    'the cards draw Get tickets on the event that sells tickets, to its page on the site',
  )
  const tabsOf = (markup) => [...(/<nav class="agenda-tabs[^"]*"[^>]*>([\s\S]*?)<\/nav>/.exec(markup)?.[1] ?? '').matchAll(/<a href="([^"]*)"([^>]*)>([^<]*)<\/a>/g)].map((m) => ({ href: m[1], current: /aria-current="page"/.test(m[2]), label: decode(m[3]) }))
  let tabs = tabsOf(agenda)
  check(
    JSON.stringify(tabs.map((t) => `${t.label} ${t.href}`)) === JSON.stringify(['All /events', 'Meetings /events/meeting', 'Volunteer /events/volunteer', 'Fundraisers /events/fundraiser']) && tabs[0].current && tabs.filter((t) => t.current).length === 1,
    `the agenda's type tabs: All (current), then each type with an upcoming event; no tab for Rallies (${tabs.map((t) => t.label).join(', ')})`,
  )
  check(!cards.includes('agenda-tabs'), 'the Cards section draws no tabs')
  // The rows open their events (C5): the title is each row's one link, stretched over the row, the button its own link beside it.
  const rows = [...agenda.matchAll(/<li class="event-row"[^>]*>([\s\S]*?)<\/li>/g)].map((m) => m[1])
  const titleLinks = rows.map((row) => /class="event-title"[^>]*><a class="event-link" href="([^"]*)"[^>]*>([^<]*)<\/a>/.exec(row))
  check(
    rows.length === upcomingIds.length &&
      titleLinks.every((m) => m !== null) &&
      JSON.stringify(titleLinks.map((m) => m[1])) === JSON.stringify(['/events/candidate-forum', '/events/door-knock', '/events/gotv-dinner', '/events/new-member-night']) &&
      rows.every((row) => (row.match(/<a\b/g) ?? []).length === 2 && !/<a\b(?:(?!<\/a>).)*<a\b/s.test(row)),
    `with buttons, each agenda row's title still links to the event's page (the row's one stretched link) beside its button, no link inside another (${titleLinks.map((m) => m?.[1]).join(', ')})`,
  )
  // The line under the agenda (A6, C5): the rows' one zone by name, their times without it, and every event as one calendar file.
  const times = [...agenda.matchAll(/<p class="event-meta"[^>]*>\s*<span[^>]*>([^<]*)<\/span>/g)].map((m) => m[1])
  check(
    /<p class="fine events-calendar-line[^"]*"[^>]*>\s*Times are Mountain Time\. <a class="text-link[^"]*" href="\/events\.ics"[^>]*>Add every event to your calendar<\/a>/.test(agenda) &&
      times.length > 0 &&
      times.every((t) => /^\d{1,2}:\d{2} [AP]M$/.test(t)),
    `under the agenda: "Times are Mountain Time." and Add every event to your calendar (/events.ics); the rows' times leave the zone off (${times.join(', ')})`,
  )
  check(!cards.includes('events-calendar-line'), 'the Cards section draws no calendar line')
  const icsRes = await get(origin, '/events.ics')
  const allIcs = await icsRes.text()
  const vevents = allIcs.split('BEGIN:VEVENT').length - 1
  check(
    icsRes.status === 200 &&
      /^text\/calendar/.test(icsRes.headers.get('content-type') ?? '') &&
      /^BEGIN:VCALENDAR\r\n/.test(allIcs) &&
      /\r\nX-WR-CALNAME:[^\r]+ events\r\n/.test(allIcs) &&
      vevents === upcomingIds.length &&
      /DTSTART:20261101T183000Z\r\n[\s\S]*?SUMMARY:Get-out-the-vote dinner\r\n[\s\S]*?URL:[^\r]*\/events\/gotv-dinner\r\nEND:VEVENT/.test(allIcs),
    `/events.ics is every upcoming event as one calendar file, each linking to its page (got ${icsRes.status}, ${vevents} events)`,
  )

  // Ruling 32: the Calendar, a month at a time.
  const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
  const now = calendarMonthOf(new Date())
  const monthAt = (offset) => {
    const d = new Date(Date.UTC(now.year, now.monthIndex + offset, 1))
    return { year: d.getUTCFullYear(), monthIndex: d.getUTCMonth(), param: `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}` }
  }
  const [prevMonth, thisMonth, nextMonth] = [monthAt(-1), monthAt(0), monthAt(1)]
  const lastDay = new Date(Date.UTC(now.year, now.monthIndex + 1, 0)).getUTCDate()
  /** The grid's days of the month, each with the event pages its chips open. */
  const gridDays = (markup) =>
    [...markup.matchAll(/<td\b([^>]*\bclass="cal-day[^"]*"[^>]*)>([\s\S]*?)<\/td>/g)].map((m) => ({
      day: Number(/class="cal-dn"[^>]*>(\d+)</.exec(m[2])?.[1]),
      today: /aria-current="date"/.test(m[1]),
      links: [...m[2].matchAll(/<a class="cal-chip" href="([^"]*)"/g)].map((l) => decode(l[1])),
    }))
  const monthLinks = (markup) => [...(/<nav class="cal-nav"[^>]*>([\s\S]*?)<\/nav>/.exec(markup)?.[1] ?? '').matchAll(/<a\b[^>]*href="([^"]*)"[^>]*>/g)].map((m) => decode(m[1]))
  const phoneOf = (markup) => (markup.includes('class="cal-phone"') ? markup.slice(markup.indexOf('class="cal-phone"')) : '')
  const calendarReads = () => fixture.state.seen.filter((s) => s.path === '/events' && new URLSearchParams(s.search).has('from'))

  check(/\bno-store\b/.test(res.headers.get('cache-control') ?? ''), `a page with a calendar is never stored by the edge (Cache-Control: ${res.headers.get('cache-control')})`)
  const cal = sectionWith(html, 'EventsList', 'class="cal"')
  check(cal !== '' && /<table class="cal-grid"/.test(cal) && tags(cal, 'th').length === 7, 'the events page draws its Calendar: a month grid of seven weekday columns')
  check(plain(cal).includes(`${MONTH_NAMES[thisMonth.monthIndex]} ${thisMonth.year}`), `with no ?month= it shows this month, ${MONTH_NAMES[thisMonth.monthIndex]} ${thisMonth.year}`)
  let days = gridDays(cal)
  const byDay = Object.fromEntries(days.map((d) => [d.day, d]))
  check(
    days.length === lastDay && days.filter((d) => d.today).length === 1 && days.find((d) => d.today)?.day === now.day,
    `every day of the month is a cell, and today (the ${now.day}th) is marked aria-current="date"`,
  )
  check(
    JSON.stringify(byDay[1]?.links) === JSON.stringify(['/events/chapter-supper']) &&
      JSON.stringify(byDay[27]?.links) === JSON.stringify(['/events/phone-bank-night']) &&
      (byDay[28]?.links ?? []).length === 0 &&
      (byDay[lastDay]?.links ?? []).includes('/events/month-end-mixer') &&
      !cal.includes('next-month-canvass'),
    "each event is a chip in its day in the event's own zone (the 28th's 02:00 UTC is the 27th in Denver), linking to /events/<slug>; next month's events are not here",
  )
  check(
    JSON.stringify(monthLinks(cal)) === JSON.stringify([`/events?month=${prevMonth.param}`, `/events?month=${nextMonth.param}`]),
    `the month arrows are addresses on the page: ?month=${prevMonth.param} and ?month=${nextMonth.param}, and no "This month" on this month (${monthLinks(cal).join(', ')})`,
  )
  const phone = phoneOf(cal)
  check(
    phone !== '' &&
      JSON.stringify(slotIds(phone)) === JSON.stringify(['evt_c1', 'evt_c2', 'evt_c3']) &&
      [...phone.matchAll(/class="event-title"[^>]*><a class="event-link" href="([^"]*)"/g)].map((m) => m[1]).join(' ') === '/events/chapter-supper /events/phone-bank-night /events/month-end-mixer',
    "on a phone the same month is the agenda's rows, each with its live slot and its title linking to /events/<slug>",
  )
  check(
    calendarReads().some((s) => {
      const q = new URLSearchParams(s.search)
      return q.get('from') === new Date(Date.UTC(now.year, now.monthIndex, 0)).toISOString().slice(0, 10) && q.get('to') === new Date(Date.UTC(now.year, now.monthIndex + 1, 1)).toISOString().slice(0, 10) && !q.has('type')
    }),
    'it read the month from GET /events?from=&to=, a day either side of the month',
  )
  tabs = tabsOf(cal)
  check(tabs.map((t) => t.href).join(' ') === '/events /events/meeting /events/volunteer /events/fundraiser' && tabs[0].current, "the calendar draws the agenda's type tabs, All current")

  res = await get(origin, `/events?month=${nextMonth.param}`)
  html = await res.text()
  const nextCal = sectionWith(html, 'EventsList', 'class="cal"')
  days = gridDays(nextCal)
  check(
    res.status === 200 && /\bno-store\b/.test(res.headers.get('cache-control') ?? '') && plain(nextCal).includes(`${MONTH_NAMES[nextMonth.monthIndex]} ${nextMonth.year}`),
    `/events?month=${nextMonth.param} shows ${MONTH_NAMES[nextMonth.monthIndex]} ${nextMonth.year}, never stored under the bare address`,
  )
  check(
    days.every((d) => !d.today) && JSON.stringify(days.find((d) => d.day === 15)?.links) === JSON.stringify(['/events/next-month-canvass']) && !nextCal.includes('month-end-mixer'),
    "there next month's event is on its day, and no day is today",
  )
  check(
    monthLinks(nextCal).join(' ') === `/events?month=${thisMonth.param} /events /events?month=${monthAt(2).param}`,
    `its arrows go back to ${thisMonth.param}, home to "This month" at /events, and on (${monthLinks(nextCal).join(', ')})`,
  )
  check(
    tabsOf(nextCal).map((t) => t.href).join(' ') === `/events?month=${nextMonth.param} /events/meeting?month=${nextMonth.param} /events/volunteer?month=${nextMonth.param} /events/fundraiser?month=${nextMonth.param}`,
    'each type tab keeps the month in view',
  )
  res = await get(origin, '/events?month=1999-01')
  html = await res.text()
  check(
    res.status === 200 && plain(sectionWith(html, 'EventsList', 'class="cal"')).includes(`${MONTH_NAMES[thisMonth.monthIndex]} ${thisMonth.year}`),
    'a ?month= out of reach (or not a month) shows this month',
  )

  res = await get(origin, '/events/volunteer')
  html = await res.text()
  const typedAgenda = sectionWith(html, 'EventsList', 'class="agenda"')
  tabs = tabsOf(typedAgenda)
  check(
    res.status === 200 &&
      plain(typedAgenda).includes('Door-knock Saturday in Alder County') &&
      plain(typedAgenda).includes('New member night') &&
      !plain(typedAgenda).includes('Harlow County candidate forum') &&
      !plain(typedAgenda).includes('Get-out-the-vote dinner'),
    `/events/volunteer draws the agenda with the volunteer events from GET /events?type=volunteer (got ${res.status})`,
  )
  check(tabs.find((t) => t.current)?.label === 'Volunteer', 'and marks the Volunteer tab current')
  const typedCal = sectionWith(html, 'EventsList', 'class="cal"')
  check(
    typedCal.includes('/events/phone-bank-night') && !typedCal.includes('/events/chapter-supper') && tabsOf(typedCal).find((t) => t.current)?.label === 'Volunteer',
    "there the calendar's month is the volunteer events, its Volunteer tab current",
  )
  check(
    fixture.state.seen.some((s) => s.path === '/events' && new URLSearchParams(s.search).has('from') && new URLSearchParams(s.search).get('type') === 'volunteer'),
    'it read the month with GET /events?from=&to=&type=volunteer',
  )
  check(plain(sectionWith(html, 'EventsList', 'class="ev-cards"')).includes('Harlow County candidate forum'), 'the Cards section there keeps its baked rows')
  check(/<link rel="canonical" href="[^"]*\/events\/volunteer"/.test(html) && tags(html, 'h1').length === 1, '/events/volunteer is its own canonical address, with one <h1>')
  check(
    res.headers.get('x-backgold-page') === 'lp_events' && !res.headers.has('x-backgold-entry'),
    `/events/volunteer names the events page it drew in X-BackGold-Page (${res.headers.get('x-backgold-page')})`,
  )
  check(
    fixture.state.seen.some((s) => s.path === '/events' && new URLSearchParams(s.search).get('type') === 'volunteer' && new URLSearchParams(s.search).get('limit') === '50'),
    "it read GET /events?type=volunteer with limit=50, the agenda's cap of 80 held to the api's maximum (the api answers 400 BAD_LIMIT above 50)",
  )
  // `/events/live` is the api's live counts, never an event's page: the client reads no event there.
  for (const path of ['/events/rally', '/events/no-such-type', '/events/live']) {
    res = await get(origin, path)
    await res.text()
    check(res.status === 404, `${path} (no upcoming event, or no such type, or no such event) is a 404 (got ${res.status})`)
  }

  // A7: one event's page on the site.
  res = await get(origin, '/events/gotv-dinner')
  html = await res.text()
  const main = html.slice(html.indexOf('<main'), html.lastIndexOf('</main>'))
  check(res.status === 200, `GET /events/gotv-dinner is 200 (got ${res.status})`)
  check(
    tags(html, 'h1').length === 1 && plain(/<h1\b[^>]*>([\s\S]*?)<\/h1>/.exec(html)?.[1] ?? '') === 'Get-out-the-vote dinner' && /<title>Get-out-the-vote dinner · /.test(html),
    "the event's title is the page's one <h1> and leads its <title>",
  )
  check(
    /<nav class="crumbs"[^>]*>[\s\S]*?<a href="\/events"[^>]*>Events<\/a>[\s\S]*?November[\s\S]*?<\/nav>/.test(main),
    'a breadcrumb leads back to Events and names the month, in the event\'s own zone',
  )
  check(
    /<iframe[^>]*data-bg-embed[^>]*src="https:\/\/secure\.backgold\.com\/embed\/e\/pine-valley\/gotv-dinner\?layout=detail&amp;look=[0-9a-f.]+&amp;look_dark=[0-9a-f.]+&amp;radius=12&amp;font=public-sans"/.test(main) &&
      main.indexOf('data-bg-embed') > main.indexOf('</h1>') &&
      !/(Tickets|Form|Sign-up|Petition|Secure giving) by BackGold/.test(main),
    "BackGold's RSVP and tickets sit beside the event's facts, asked to wear the site (layout detail, its colours light and dark, radius, type), with no per-module credit (the footer's Powered by BackGold is the one)",
  )
  check(/<link rel="canonical" href="[^"]*\/events\/gotv-dinner"/.test(html), '/events/gotv-dinner is its own canonical address')
  check(
    /<a href="\/events\/gotv-dinner\.ics"[^>]*>Add to calendar<\/a>/.test(main) &&
      /<a href="https:\/\/www\.google\.com\/maps\/dir\/\?api=1&amp;destination=39\.5%2C-105\.25"[^>]*>Get directions<\/a>/.test(main),
    'the event page offers Add to calendar and Get directions',
  )
  check(/\d{1,2}:\d{2} [AP]M Mountain Time · <a href="\/events\/gotv-dinner\.ics"/.test(main) && !/\b[MC][DS]T\b/.test(plain(main)), "the event's time names its zone as a reader knows it, Mountain Time, not MDT (C6)")
  // C6's map: the kit's own, drawn in the browser; with scripts off, the place and a link to it on OpenStreetMap.
  const mapEl = /<div class="event-map"[^>]*>[\s\S]*?<\/a>\s*<\/div>\s*<\/div>/.exec(main)?.[0] ?? ''
  check(
    /<div class="event-map"[^>]*role="region"[^>]*aria-label="Map: Fenwick Union Depot"[^>]*data-event-map[^>]*data-lat="39\.5"[^>]*data-lng="-105\.25"/.test(mapEl) &&
      /<div class="event-map-fallback"[^>]*data-event-map-fallback[^>]*>[\s\S]*<p[^>]*>Fenwick Union Depot<\/p>\s*<a class="text-link[^"]*" href="https:\/\/www\.openstreetmap\.org\/\?mlat=39\.50000&amp;mlon=-105\.25000#map=17\/39\.50000\/-105\.25000"[^>]*>Open in OpenStreetMap<\/a>/.test(mapEl) &&
      !/openstreetmap\.org\/export\/embed/.test(html) &&
      !/<iframe class="event-map/.test(html),
    "the event page draws the kit's map of the venue, its no-script view the place and Open in OpenStreetMap; no OpenStreetMap frame",
  )
  const mapScript = [...html.matchAll(/<script\b[^>]*\bsrc="(\/_astro\/[^"]+)"/g)].map((m) => m[1]).find((src) => /EventMap/.test(src))
  const mapLoader = mapScript ? await (await get(origin, mapScript)).text() : ''
  check(
    mapLoader !== '' && /IntersectionObserver/.test(mapLoader) && /import\(/.test(mapLoader) && mapLoader.length < 4000,
    `the page loads a small map loader that imports MapLibre only near the screen (${mapScript ?? 'no script'}, ${mapLoader.length} bytes)`,
  )
  res = await get(origin, '/events/gotv-dinner.ics')
  const ics = await res.text()
  check(
    res.status === 200 &&
      /^text\/calendar/.test(res.headers.get('content-type') ?? '') &&
      /BEGIN:VEVENT\r\n[\s\S]*DTSTART:20261101T183000Z\r\n[\s\S]*SUMMARY:Get-out-the-vote dinner\r\n[\s\S]*URL:[^\r]*\/events\/gotv-dinner\r\nEND:VEVENT/.test(ics),
    `/events/gotv-dinner.ics is the event as a calendar file (got ${res.status})`,
  )
  res = await get(origin, '/events/no-such-event.ics')
  await res.text()
  check(res.status === 404, `a calendar file for no event is a 404 (got ${res.status})`)

  // A4: the news list's search.
  const searchForm = (page) => /<form class="list-search"[^>]*>([\s\S]*?)<\/form>/.exec(page)
  res = await get(origin, '/blog?q=the')
  html = await res.text()
  let text = plain(html)
  check(
    res.status === 200 && text.includes('2 results for ‘the’') && html.includes('The levy, explained') && html.includes('Open books, line by line'),
    `/blog?q=the lists the two posts that match, under "2 results for ‘the’" (got ${res.status})`,
  )
  check(!/<nav class="pager"/.test(html) && /no-store/.test(res.headers.get('cache-control') ?? ''), 'a search has no pager and is never stored')
  check(/<input\b[^>]*name="q"[^>]*value="the"/.test(searchForm(html)?.[0] ?? '') && /<nav class="list-filter"/.test(html), 'the box keeps the search, and the filter chips stay')
  check(fixture.state.seen.some((s) => s.path === '/entries/post' && new URLSearchParams(s.search).get('q') === 'the'), 'it read GET /entries/post?q=the')
  res = await get(origin, '/blog?q=zz')
  html = await res.text()
  check(res.status === 200 && plain(html).includes('Nothing matches ‘zz’.') && !html.includes('post-rows'), `/blog?q=zz says "Nothing matches ‘zz’." (got ${res.status})`)
  const searchesBefore = fixture.state.seen.filter((s) => new URLSearchParams(s.search).has('q')).length
  for (const path of ['/blog?q=x', `/blog?q=${'a'.repeat(81)}`]) {
    res = await get(origin, path)
    html = await res.text()
    check(res.status === 200 && html.includes('Open books, line by line') && !/results? for|Nothing matches/.test(plain(html)), `${path.slice(0, 24)}… (under 2 or over 80 characters) shows the list and asks the api nothing`)
  }
  check(fixture.state.seen.filter((s) => new URLSearchParams(s.search).has('q')).length === searchesBefore, 'a search out of range never reaches the api')
  res = await get(origin, '/blog')
  html = await res.text()
  const form = searchForm(html)?.[0] ?? ''
  check(
    res.headers.get('x-backgold-cache') === 'MISS' && /role="search"/.test(form) && /action="\/blog"/.test(form) && /method="get"/.test(form) && /name="q"/.test(form) && !/value=/.test(form) && plain(form).includes('Search news'),
    `/blog draws the "Search news" box (a GET form to /blog with q), and no search was stored under its address (X-Backgold-Cache: ${res.headers.get('x-backgold-cache')})`,
  )
  check(!/results? for|Nothing matches/.test(plain(html)), 'the bare list shows no search sentence')
  check(/<div class="list-bar">\s*<nav class="list-filter"[\s\S]*?<\/nav>\s*<form class="list-search"/.test(html), 'the search ends the filter row, beside the chips (A4)')
  res = await get(origin, '/endorsements')
  check(!/class="list-search"/.test(await res.text()), 'a list other than News has no search box')

  // A4 on an organization still at /blog: no page can sit at /blog, so its
  // list has no intro and carries its own name; the starter's `news` page is
  // a page of its own at /news (the intro on an organization at /news is
  // checkNewsBase's).
  res = await get(origin, '/blog')
  html = await res.text()
  check(
    res.status === 200 && tags(html, 'h1').length === 1 && plain(/<h1\b[^>]*>([\s\S]*?)<\/h1>/.exec(html)?.[1] ?? '') === 'Blog' && !html.includes('From the party'),
    `the list at /blog has no intro and carries its name, Blog, as the one <h1> (got ${res.status})`,
  )
  res = await get(origin, '/news')
  html = await res.text()
  check(
    res.status === 200 && plain(/<h1\b[^>]*>([\s\S]*?)<\/h1>/.exec(html)?.[1] ?? '') === 'From the party' && !html.includes('post-rows'),
    `on an organization at /blog, /news is the News page on its own, not a redirect (got ${res.status} ${res.headers.get('location') ?? ''})`,
  )

  // A3: the leadership page.
  res = await get(origin, '/leadership')
  html = await res.text()
  check(res.status === 200 && tags(html, 'h1').length === 1, `GET /leadership is 200 with one <h1> (got ${res.status})`)
  const roster = sectionWith(html, 'CandidateRoster', 'data-ballot')
  const levelTabs = [...roster.matchAll(/<button type="button" aria-pressed="(true|false)"[^>]*data-ballot-level="([^"]*)"[^>]*>([\s\S]*?)<\/button>/g)].map((m) => ({ pressed: m[1] === 'true', level: decode(m[2]), label: plain(m[3]) }))
  check(
    JSON.stringify(levelTabs.map((t) => t.label)) === JSON.stringify(['All 11', 'Federal 1', 'State 3', 'County 3', 'Local 2', 'School board 2']) && levelTabs[0].pressed && levelTabs.filter((t) => t.pressed).length === 1,
    `the ballot's tabs: All first, then each level present in ballot order with its count (${levelTabs.map((t) => t.label).join(', ')})`,
  )
  check(
    /<div class="ballot-controls"[^>]*\bhidden\b/.test(roster) && /<input\b[^>]*placeholder="Find a candidate or county"/.test(roster) && roster.split('<script').length - 1 === 1,
    'the search box and tabs are drawn hidden for the section script to show (no route), with one script',
  )
  const levelsOn = [...roster.matchAll(/<li class="ballot-cand" data-level="([^"]*)" data-find="([^"]*)"/g)].map((m) => [decode(m[1]), decode(m[2])])
  check(levelsOn.length === 11 && levelsOn.every(([level]) => level !== '') && levelsOn.some(([, find]) => find === 'noor ellingsworth state senate district 12 · alder, brannock'), 'each candidate carries its level and its name, office and place for the filter')
  const donates = [...roster.matchAll(/<a class="button" href="([^"]*)"[^>]*>Donate<span class="visually-hidden"[^>]*> to ([^<]*)<\/span>/g)].map((m) => [decode(m[2]), decode(m[1])])
  check(
    JSON.stringify(donates) === JSON.stringify([['Halvard Brisco', 'https://secure.backgold.com/donate/brisco']]),
    `Donate is drawn only for the candidate with a donate address (${JSON.stringify(donates)})`,
  )
  check(/<ul class="ballot-issues"[^>]*>\s*<li[^>]*>Taxes<\/li>\s*<li[^>]*>Open books<\/li>\s*<\/ul>/.test(roster), "a candidate's issues are chips")
  const team = sectionWith(html, 'TeamGrid', 'seat-group')
  const groups = [...team.matchAll(/<h3 class="seat-group-name"[^>]*>([\s\S]*?)<\/h3>/g)].map((m) => plain(m[1]))
  check(
    JSON.stringify(groups) === JSON.stringify(['Officers 2 seats · term ends April 2027', 'At-large members 2 seats', 'Staff 1 seat']),
    `the team board groups seats by body, officers first and Staff last, a shared term beside the count (${groups.join(' | ')})`,
  )
  const teamText = plain(team)
  check(
    teamText.includes('Chair Rowan Achterberg since 2023 Osgood County') && teamText.includes('At-large Tobias Wrenfield since 2024 · term ends April 2027 Marrow County'),
    'a held seat shows its role, the holder, "since 2023" (and its own term when the body does not share one) and the bio',
  )
  check(
    teamText.includes('At-large · open seat This seat is open Any member in good standing can stand for it at convention. term ends April 2029') &&
      /<a class="button" href="\/open-roles\/at-large-seat"[^>]*>Ask about running/.test(team),
    "the vacant seat is an invitation with Ask about running to its open role's page",
  )
  check(/<a href="https:\/\/example\.org\/idris"[^>]*>Idris Valcourt<\/a>/.test(team) && teamText.includes('Organizer Sam Ortiz'), "a holder's name links to their link; staff are drawn under Staff")
}

/**
 * The Map section drawn from its geometry (/coverage), and its tiles where
 * there is none: on the kitchen sink (no geoUrl) and at an address the api
 * does not have.
 */
/** A published page whose modules have nothing to frame draws each one's words and says it is not available. */
async function checkPartyUnwired(origin) {
  log('\nParty modules with nothing to frame')
  const res = await get(origin, '/unwired')
  const html = await res.text()
  check(res.status === 200, `GET /unwired is 200 (got ${res.status})`)
  const cases = [
    ['Donate', 'Every county, every ballot.', 'Online donations are not available right now.'],
    ['FormBlock', 'Send us a note', 'This form is not available right now.'],
    ['Petition', 'Sign the ballot petition', 'This petition is not available right now.'],
    ['SignupCapture', 'Get the weekly letter', 'Signing up is not available right now.'],
  ]
  for (const [type, words, line] of cases) {
    const markup = sectionsOf(html).find((sec) => sec.type === type)?.html ?? ''
    check(
      markup.includes(words) && markup.includes(line) && /data-module-unavailable/.test(markup) && tags(markup, 'iframe').length === 0,
      `${type} with no embed draws its words and "${line}"`,
    )
  }
}

async function checkPartyMap(origin, fixture) {
  log('\nParty map: the Map section drawn from its geometry')
  const { four, texas } = fixture.data.geo
  const unreadHash = '0'.repeat(64)
  const geoReads = (hash) => fixture.state.requests.get(`/lp-runtime/${hash}.json`) ?? 0
  let res = await get(origin, '/coverage')
  let html = await res.text()
  check(res.status === 200, `GET /coverage is 200 (got ${res.status})`)
  const maps = sectionsOf(html).filter((s) => s.type === 'Map').map((s) => s.html)
  check(maps.length === 4, `it draws its four Map sections (found ${maps.length})`)
  const [tx, fourDirectory, framed, unread] = maps
  const svgOf = (markup) => /<svg\b[^>]*class="region-map-svg"[\s\S]*?<\/svg>/.exec(markup)?.[0] ?? ''
  const viewBox = (markup) => /<svg\b[^>]*\bviewBox="([^"]+)"/.exec(svgOf(markup))?.[1]
  // Each place's path, in drawing order: its classes, its tooltip, and the link around it.
  const places = (markup) =>
    [...svgOf(markup).matchAll(/(<a\b[^>]*>)?<path\b([^>]*)><title[^>]*>([^<]*)<\/title><\/path>/g)].map((m) => ({
      classes: (/\bclass="([^"]*)"/.exec(m[2])?.[1] ?? '').split(/\s+/),
      title: decode(m[3]),
      link: m[1] ? /\bhref="([^"]*)"/.exec(m[1])?.[1] : null,
      unfocusable: m[1] ? /\btabindex="-1"/.test(m[1]) : null,
    }))
  const lede = (markup) => plain(/<p class="lede"[^>]*>([\s\S]*?)<\/p>/.exec(markup)?.[1] ?? '')
  const keyEntries = (markup) => [...(/<p class="key"[^>]*>([\s\S]*?)<\/p>/.exec(markup)?.[1] ?? '').matchAll(/<\/i>([^<]*)<\/span>/g)].map((m) => decode(m[1]))
  const head = (markup) => plain(markup.slice(0, markup.indexOf('</h2>') + 5))
  // Solid buttons (the main call) and quiet ones, as [label, href].
  const buttons = (markup, kind) =>
    [...markup.matchAll(/<a class="([^"]*)" href="([^"]*)"[^>]*>([^<]*)<\/a>/g)].filter((m) => m[1].split(' ').includes('button') && m[1].split(' ').includes('button-quiet') === (kind === 'quiet')).map((m) => [decode(m[3]), m[2]])

  const texasGeo = JSON.parse(texas.json)
  const txPlaces = places(tx)
  const with_ = (list, cls) => list.filter((p) => p.classes.includes(cls))
  check(
    viewBox(tx) === `0 0 ${texasGeo.width} ${texasGeo.height}` && txPlaces.length === Object.keys(texasGeo.paths).length,
    `Map · map with Texas's geometry draws an <svg> on the server, a path per county (${txPlaces.length} paths, viewBox ${viewBox(tx)})`,
  )
  check(
    with_(txPlaces, 'region-lit').length === 8 && with_(txPlaces, 'region-starting').length === 1 && with_(txPlaces, 'region-dark').length === txPlaces.length - 9,
    `each county is classed by its row: 8 lit, 1 starting, every other county dark, rows or none (${with_(txPlaces, 'region-lit').length}/${with_(txPlaces, 'region-starting').length}/${with_(txPlaces, 'region-dark').length})`,
  )
  const txLinks = txPlaces.filter((p) => p.link)
  check(
    txLinks.length === 5 && txLinks.every((p) => p.classes.includes('region-lit') && p.unfocusable) && txPlaces.find((p) => p.title === 'Travis · Chapter meets monthly')?.link === 'https://example.org/travis',
    `the five lit counties with a link open it, out of the tab order (${txLinks.map((p) => p.title).join(', ')})`,
  )
  check(head(tx) === 'Near you Find your county chapter' && /<p class="kicker"[^>]*>Near you<\/p>\s*<h2/.test(tx), `the kicker is drawn over the heading (${head(tx)})`)
  check(
    lede(tx) === '8 of 254 counties · Chapter meets monthly' && /<span class="coverage-count"[^>]*>8 of 254 counties<\/span>/.test(tx),
    `the coverage line is the count of lit rows against the set's total and noun, then the lit label as written (${lede(tx)})`,
  )
  check(
    JSON.stringify(keyEntries(tx)) === JSON.stringify(['Chapter meets monthly', 'Getting started', 'No chapter yet']) && /<div class="region-map region-map-large"[^>]*aria-hidden="true"/.test(tx),
    `the key has a starting entry when a row is starting, and the map and its key are hidden from screen readers (${keyEntries(tx).join(', ')})`,
  )
  const rowsListed = [...tx.matchAll(/<li class="place-row"[^>]*>([\s\S]*?)<\/li>/g)].map((m) => plain(m[1]))
  const darkNames = fixture.data.page('coverage', fixture.state.headline).sections[0].data.items.filter((r) => r.status === 'dark').map((r) => r.region)
  const list = tx.slice(tx.indexOf('class="place-list"'))
  check(
    rowsListed.length === 9 &&
      rowsListed[0] === 'Travis Chapter meets monthly' &&
      rowsListed[8] === 'Denton Getting started' &&
      darkNames.every((name) => !plain(list).includes(name)) &&
      /<a href="https:\/\/example\.org\/travis" rel="noopener"[^>]*>Travis<\/a>/.test(list),
    `the directory under the map names only the lit and starting counties, a link where it has one (${rowsListed.length} rows: ${rowsListed.map((r) => r.split(' ')[0]).join(', ')})`,
  )
  const invite = plain(/<div class="place-invite"[^>]*>([\s\S]*?)<\/div>/.exec(tx)?.[1] ?? '')
  check(
    invite === '245 counties · No chapter yet Start a chapter' &&
      /<span class="place-invite-count"[^>]*>245 counties<\/span>/.test(tx) &&
      JSON.stringify(buttons(tx, 'solid')) === JSON.stringify([['Start a chapter', '/contact']]) &&
      JSON.stringify(buttons(tx, 'quiet')) === JSON.stringify([['Talk to an organizer', '/organize']]) &&
      !/class="tiles"/.test(tx),
    `the dark counties are one line, their count and the dark label, with the charter link its one button; the organizer link follows, quiet (${invite})`,
  )

  const fourPlaces = places(fourDirectory)
  check(
    viewBox(fourDirectory) === '0 0 600 400' &&
      fourPlaces.map((p) => p.title).join(' | ') === 'Alder · Organized | Birch · Organized | Cedar · Getting started | Dunmore · Still open' &&
      fourPlaces[0].link === 'https://example.org/alder' && fourPlaces[0].classes.includes('region-lit') &&
      fourPlaces[1].link === null && fourPlaces[1].classes.includes('region-lit') &&
      fourPlaces[2].classes.includes('region-starting') && fourPlaces[3].classes.includes('region-dark'),
    `Map · directory reads a relative geoUrl from the api and matches rows to places ignoring case: Alder lit and linked, Birch lit, Cedar starting, Dunmore dark (${fourPlaces.map((p) => `${p.title}${p.link ? ' -> ' + p.link : ''}`).join(', ')})`,
  )
  const cards = [...fourDirectory.matchAll(/<li class="(place[^"]*)"[^>]*>([\s\S]*?)<\/li>/g)].map((m) => `${plain(m[2])}${m[1].includes('place-open') ? ' (open)' : ''}`)
  check(
    head(fourDirectory) === 'Chapters Four places' && lede(fourDirectory) === '2 of 4 · Organized' && cards.join(' | ') === 'alder Organized | Birch Organized | Cedar Getting started | 1 place Still open Start a chapter (open)',
    `with no total or noun the line counts the rows; a card for each lit and starting place, then one dashed card for the dark ones, their count and the template's dark label when the section has none (${lede(fourDirectory)}; ${cards.join(' | ')})`,
  )
  check(
    /<a class="button button-small" href="\/contact"[^>]*>Start a chapter<\/a>/.test(fourDirectory) &&
      buttons(fourDirectory, 'solid').length === 1 &&
      JSON.stringify(buttons(fourDirectory, 'quiet')) === JSON.stringify([['Talk to an organizer', '/organize']]),
    "the dashed card carries the charter link as the section's one solid button; the organizer link follows, quiet",
  )

  const framedPlaces = places(framed)
  check(
    viewBox(framed) === '353.5 179 153 102' &&
      framedPlaces.at(-1)?.title === 'Cedar · Getting started' && framedPlaces.at(-1)?.classes.includes('region-focus') &&
      framedPlaces.slice(0, -1).every((p) => p.classes.includes('region-dim')),
    `focusRegion frames its place: the viewBox zooms to Cedar, drawn last, the others dimmed (viewBox ${viewBox(framed)})`,
  )
  check(lede(framed) === 'Cedar county · Getting started', `a framed map's line names its place and status (${lede(framed)})`)

  check(
    svgOf(unread) === '' && (unread.match(/<li class="tile-place/g) ?? []).length === 4 && lede(unread) === '2 of 4 · Organized',
    `a geoUrl the api cannot serve draws the tiles, as a section with no geoUrl does, under the same coverage line (${lede(unread)})`,
  )
  check(geoReads(texas.hash) === 1 && geoReads(four.hash) === 1 && geoReads(unreadHash) === 1, `each geometry was read once for the page, the four places' once for two sections (${geoReads(texas.hash)}, ${geoReads(four.hash)}, ${geoReads(unreadHash)})`)

  // A new content version (the webhook), so the page renders again.
  const version = fixture.bump(fixture.state.headline)
  const hook = await signedWebhook(origin, version, WEBHOOK_SECRET)
  res = await get(origin, '/coverage')
  html = await res.text()
  check(
    hook.status === 204 && res.status === 200 && res.headers.get('x-backgold-cache') === 'MISS' && geoReads(texas.hash) === 1 && geoReads(four.hash) === 1 && geoReads(unreadHash) === 2,
    `rendered again at a new content version, the page reads no geometry it has (kept by its hash) and asks again for the one that failed (${res.headers.get('x-backgold-cache')}; ${geoReads(texas.hash)}, ${geoReads(four.hash)}, ${geoReads(unreadHash)})`,
  )

  res = await get(origin, '/kitchen-sink')
  html = await res.text()
  const sink = sectionsOf(html).find((s) => s.type === 'Map')?.html ?? ''
  check(/<div class="strip"/.test(sink) && (sink.match(/<span class="strip-tile/g) ?? []).length === 3 && !/region-map/.test(sink), 'a Map section with no geoUrl draws its tile strip and no map, as before')
}

/**
 * Boards A1 and A13 (the party template's home and its chrome): the Top
 * banner above the header (a takeover on home, the announcement strip on the
 * A1 page), the cover hero's kicker, accent word
 * and caption, the compact roster's one row, the photo call to action's
 * caption, the email sign-up's band Above the footer (its kicker, heading
 * and lede beside the frame), and the footer's
 * social circles and bottom row.
 */
async function checkPartyChrome(origin) {
  log('\nParty chrome and home (boards A1, A13)')
  let res = await get(origin, '/')
  let html = await res.text()
  const header = html.indexOf('<header class="site-header"')
  check(header > 0 && html.indexOf('data-bg-area="top_banner"') < header, 'the Top banner area is drawn above the header')
  check(/<section class="bg-section[^"]*\btakeover\b/.test(html), "home's TakeoverBanner is drawn as the full-screen takeover")
  check(/<a class="brand[^"]*" href="\/"[^>]*>\s*<img src="[^"]*" alt="Pine Valley for Liberty" class="brand-logo"/.test(html), 'the header brand is the logo, linking home, when the site has one')
  check(/<a href="https:\/\/facebook\.com\/pinevalleyliberty"[^>]*aria-label="Facebook"[^>]*>Fb<\/a>/.test(html), 'a social link is a circle with its short name and its full name for screen readers')
  check(/<a class="footer-powered" href="https:\/\/backgold\.com"[^>]*>Powered by BackGold<\/a>/.test(html), 'the bottom row ends with Powered by BackGold, a link to backgold.com')
  check(/<summary[^>]*><span class="sheet-open"[^>]*>Menu<\/span><span class="sheet-close"[^>]*>Close<\/span><\/summary>/.test(html), 'the phone sheet opens from Menu and reads Close while open')
  check(
    /<button class="mode-toggle"[^>]*data-mode-toggle[^>]*aria-pressed="false"[^>]*hidden/.test(html) &&
      html.indexOf('data-mode-toggle') < html.indexOf('header-button'),
    'the header carries the light and dark switch before the header button, hidden until its script shows it',
  )
  check(
    /:root\[data-gg-mode="dark"\]\{color-scheme:dark;/.test(html) &&
      /@media \(prefers-color-scheme:dark\)\{:root:not\(\[data-gg-mode="light"\]\)\{/.test(html) &&
      html.indexOf("localStorage.getItem('gg-mode')") < html.indexOf('</head>'),
    'the dark set follows the system unless the visitor chose light, a chosen dark wins, and the head applies a kept choice before paint',
  )

  res = await get(origin, '/a1-home')
  html = await res.text()
  check(res.status === 200 && tags(html, 'h1').length === 1, `the A1 page is 200 with one <h1> (got ${res.status})`)
  const strip = /<p class="strip"[^>]*>([\s\S]*?)<\/p>/.exec(html)?.[1] ?? ''
  check(
    html.indexOf('class="strip"') < html.indexOf('<header class="site-header"') &&
      plain(strip) === 'State convention · Harlow Civic Hall · April 10 and 11 Register as a delegate' &&
      /<b[^>]*>State convention<\/b>/.test(strip) &&
      /<a href="\/convention"[^>]*>Register as a delegate<\/a>/.test(strip),
    `a Call to action · Strip in Top banner is the slim strip above the header: the bold title, " · " place and date, the link (${plain(strip)})`,
  )
  const h1 = /<h1\b[^>]*>([\s\S]*?)<\/h1>/.exec(html)?.[1] ?? ''
  check(/^More freedom\. Fewer <em[^>]*>excuses\.<\/em>$/.test(h1.trim()), `the cover headline's last word is the accent (${h1})`)
  const hero = sectionWith(html, 'Hero', 'cover-words')
  check(
    /<p class="kicker"[^>]*>Westmark Liberty Party<\/p>/.test(hero) && /<p class="cover-caption"[^>]*>Photo: county chapter chairs, Harlow, last spring<\/p>/.test(hero),
    'the cover draws its kicker and the photo caption',
  )
  check(/<a class="button[^"]*"[^>]*>Join the party<\/a><a class="button button-quiet"[^>]*>Meet our candidates<\/a>/.test(hero), 'the cover draws its main call and an outline beside it')
  const roster = sectionWith(html, 'CandidateRoster', 'compact')
  const names = [...roster.matchAll(/<h3 class="compact-name"[^>]*>([\s\S]*?)<\/h3>/g)].map((m) => plain(m[1]))
  check(
    JSON.stringify(names) === JSON.stringify(['Ada Kestrel', 'Halvard Brisco', 'Noor Ellingsworth', 'Gideon Marchetti']),
    `the compact roster draws one row of four from the top of the ballot (${names.join(', ')})`,
  )
  check(/<p class="section-head-more"[^>]*><a href="\/leadership"[^>]*>All 11 candidates<\/a>/.test(roster) && /<p class="kicker"[^>]*>On your ballot November 3<\/p>/.test(roster), 'and its section head: the kicker and "All 11 candidates"')
  check(/<p class="cta-photo-caption"[^>]*>Photo: new member night, Osgood County<\/p>/.test(sectionWith(html, 'Cta', 'cta-photo')), "the photo call to action draws its photo's caption")
  const signup = /<aside\b[^>]*data-bg-area="above_footer"[^>]*>([\s\S]*?)<\/aside>/.exec(html)?.[1] ?? ''
  check(
    /class="bg-section[^"]*\bsignup-band\b/.test(signup) && /<h2[^>]*>One email a week\./.test(signup) && /<iframe\b[^>]*data-bg-embed/.test(signup),
    "an email sign-up Above the footer is A1's band: the heading beside BackGold's framed form",
  )
  const words = /<div class="signup-words"[^>]*>([\s\S]*?)<\/div>/.exec(signup)?.[1] ?? ''
  check(
    /^<p class="kicker"[^>]*>The party letter<\/p>\s*<h2[^>]*>One email a week\.[^<]*<\/h2>\s*<p class="lede"[^>]*>Where the chapters met, what passed, and the next night to come along\.<\/p>$/.test(words.trim()),
    `and C1's words beside it: the kicker in small capitals over the heading, the lede under it (${plain(words)})`,
  )
  res = await get(origin, '/party-heroes')
  html = await res.text()
  const colonnade = sectionWith(html, 'Hero', 'colonnade-words')
  const arches = tags(colonnade, 'img')
  check(
    /<h1 class="colonnade-headline"[^>]*>More freedom\. Fewer <em[^>]*>excuses\.<\/em><\/h1>/.test(colonnade) &&
      arches.length === 7 &&
      arches.every((t) => /fetchpriority="high"/.test(t)) &&
      arches.filter((t) => /alt="County chapter chairs"/.test(t)).length === 1,
    `Hero · colonnade: the headline is the <h1>, the photo stands in seven arches, one of them with its alt text (${arches.length})`,
  )
  const inks = sectionWith(html, 'Hero', 'inks-words')
  const printed = tags(inks, 'img')
  check(
    /<h2 class="inks-headline"[^>]*>/.test(inks) && printed.length === 1 && /alt="County chapter chairs"/.test(printed[0]) && /loading="lazy"/.test(printed[0]),
    `Hero · two_inks, second on the page: its headline is an <h2> and the photo one lazy image with its alt text (${printed.length})`,
  )
  res = await get(origin, '/kitchen-sink')
  const sinkSignup = sectionsOf(await res.text()).find((s) => s.type === 'SignupCapture')?.html ?? ''
  check(
    /<h2[^>]*>Stay in touch<\/h2>/.test(sinkSignup) && !/class="(kicker|lede)"/.test(sinkSignup),
    'a sign-up with only a heading draws no kicker and no lede',
  )
}

/** A bright accent on gray (Libertarian gold on the LNC's gray, a near-white page), the brand the header-label and dark-accent defects showed on. */
const BRIGHT_BRAND = { primary_color: '#56565a', secondary_color: '#f8f8f8', accent_color: '#fed000' }
/** The template's own faces, as the layout links them for a site with no saved theme. */
const OWN_FACES_STYLESHEET =
  'https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,500;0,9..144,600;0,9..144,800;1,9..144,500&family=Public+Sans:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400&display=swap'

/**
 * Run in the page, once its faces have loaded: the header button's label and
 * fill colours and their WCAG contrast ratio, the colour of the first element
 * `kicker` selects, and the font-family of the <h1> and of the text.
 */
async function pageLook(kicker) {
  await document.fonts.ready
  const channels = (value) => {
    const m = /^rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)$/.exec(value)
    if (!m) throw new Error(`not an sRGB colour: ${value}`)
    return { rgb: [m[1], m[2], m[3]].map(Number), alpha: m[4] === undefined ? 1 : Number(m[4]) }
  }
  const luminance = (rgb) => {
    const [r, g, b] = rgb.map((c) => (c / 255 <= 0.03928 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const hex = (rgb) => `#${rgb.map((c) => c.toString(16).padStart(2, '0')).join('')}`
  const button = document.querySelector('.site-header .header-button')
  let header = null
  if (button) {
    const style = getComputedStyle(button)
    const ink = channels(style.color)
    const fill = channels(style.backgroundColor)
    const [hi, lo] = [luminance(ink.rgb), luminance(fill.rgb)].sort((a, b) => b - a)
    header = { label: button.textContent.trim(), ink: hex(ink.rgb), fill: hex(fill.rgb), opaque: ink.alpha === 1 && fill.alpha === 1, ratio: (hi + 0.05) / (lo + 0.05) }
  }
  const accent = kicker ? document.querySelector(kicker) : null
  return {
    header,
    kicker: accent ? hex(channels(getComputedStyle(accent).color).rgb) : null,
    heading: getComputedStyle(document.querySelector('h1') ?? document.body).fontFamily,
    body: getComputedStyle(document.body).fontFamily,
  }
}

/** The fixture site in another brand and saved theme, published as a new content version the Worker hears of by the webhook. */
async function restyle(origin, fixture, { brand, theme }) {
  fixture.data.site.brand = brand
  fixture.data.site.theme = theme
  const version = fixture.bump(fixture.state.headline)
  const hook = await signedWebhook(origin, version, WEBHOOK_SECRET)
  if (hook.status !== 204) throw new Error(`the webhook for content version ${version} answered ${hook.status}`)
}

/**
 * The party template's look in a browser, light and dark, for two brands: the
 * fixture's (with its saved theme) and a bright accent on gray with no theme.
 * The header button's label reads on its fill at AA (the header's link colour
 * never reaches it); an accent that already reads stays itself; the faces are
 * the theme's, declared as a hosted page declares them, else the template's
 * own, linked as before. The fixture's brand and theme are put back after,
 * and home read once under them, as Lighthouse expects to find it.
 */
async function checkPartyLook(origin, fixture, chrome) {
  log('\nParty look: the header button, the accent, the faces (headless Chrome, light and dark)')
  const own = { brand: fixture.data.site.brand, theme: fixture.data.site.theme }
  const { heading, body } = own.theme.fonts
  // The fixture serves the example's api.backgold.com files at its own origin.
  const served = (url) => url.replace(/^https:\/\/api\.backgold\.com\//, `${fixture.origin}/`)
  const KICKER = '[data-type="CandidateRoster"] .kicker'
  /** The first family of a computed font-family, unquoted (the browser quotes only a name that needs it). */
  const face = (fontFamily) => fontFamily.split(',')[0].trim().replace(/^["']|["']$/g, '')
  const browser = await headlessChrome(chrome)
  try {
    let html = await (await get(origin, '/')).text()
    const rules = [...html.matchAll(/@font-face\{font-family:"([^"]+)";font-style:normal;font-weight:(\d+);font-display:swap;src:url\(([^)]+)\) format\('woff2'\)\}/g)].map((m) => `${m[1]}|${m[2]}|${m[3]}`)
    const declared = [heading, body].flatMap((face) => face.files.map((file) => `${face.family}|${file.weight}|${served(file.url)}`))
    check(
      JSON.stringify(rules) === JSON.stringify(declared),
      `a site with a saved theme declares its faces as a hosted page does: an @font-face rule per weight, swapped in, from the api's /lp-runtime (${heading.family} ${heading.files.map((f) => f.weight).join('/')}, ${body.family} ${body.files.map((f) => f.weight).join('/')})`,
    )
    check(
      html.includes(`:root{--site-font-heading:${heading.stack};--site-font-body:${body.stack}}`) &&
        !html.includes('fonts.googleapis.com') &&
        new RegExp(`<link rel="preconnect" href="${fixture.origin.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}" crossorigin`).test(html),
      "it sets the theme's stacks, links nothing from Google Fonts and preconnects to the api, where the files are",
    )
    // The header at a phone's width: the wordmark's column may shrink for the
    // controls, so each of its lines stays one line (cut with an ellipsis when
    // it must) instead of breaking letter by letter, and nothing scrolls sideways.
    // The fixture's brand has a logo, so the words are drawn with it taken away.
    await restyle(origin, fixture, { brand: { ...own.brand, logo_url: null }, theme: own.theme })
    await browser.width(375)
    await browser.open(`${origin}/`, 'light')
    const narrow = await browser.evaluate(
      `(() => {
        const one = (el) => !el || Math.round(el.getBoundingClientRect().height) <= Math.round(parseFloat(getComputedStyle(el).fontSize) * 1.6)
        const name = document.querySelector('.site-header .brand-name')
        return { name: one(name), rest: one(document.querySelector('.site-header .brand-rest')), text: name?.textContent ?? '', scroll: document.documentElement.scrollWidth }
      })()`,
    )
    check(narrow.text.length > 0 && narrow.name && narrow.rest, `at 375 the wordmark keeps each line on one line (${narrow.text})`)
    check(narrow.scroll <= 375, `at 375 the page does not scroll sideways (${narrow.scroll}px wide)`)
    await browser.width(1280)
    await restyle(origin, fixture, own)
    for (const scheme of ['light', 'dark']) {
      await browser.open(`${origin}/`, scheme)
      const home = await browser.evaluate(`(${pageLook})(null)`)
      check(
        home.header?.opaque && home.header.ratio >= 4.5,
        `fixture brand, ${scheme}: the header button's label reads on its fill (${home.header?.label}: ${home.header?.ink} on ${home.header?.fill}, ${home.header?.ratio.toFixed(2)}:1)`,
      )
      if (scheme === 'light') {
        check(face(home.heading) === heading.family && face(home.body) === body.family, `headings and text wear the theme's faces (${face(home.heading)}, ${face(home.body)})`)
        const asked = (face) => face.files.filter((file) => (fixture.state.requests.get(new URL(served(file.url)).pathname) ?? 0) > 0).map((file) => file.weight)
        check(asked(heading).length > 0 && asked(body).includes(400), `and the browser asked the api for their files (${heading.family} ${asked(heading).join('/')}, ${body.family} ${asked(body).join('/')})`)
        await browser.open(`${origin}/a1-home`, scheme)
        const a1 = await browser.evaluate(`(${pageLook})(${JSON.stringify(KICKER)})`)
        check(a1.kicker === own.brand.accent_color, `an accent that already reads on the page is the accent itself, not taken darker (the roster's kicker: ${a1.kicker})`)
      }
    }

    await restyle(origin, fixture, { brand: { ...own.brand, ...BRIGHT_BRAND }, theme: null })
    html = await (await get(origin, '/')).text()
    const stylesheet = /<link rel="stylesheet" href="([^"]+)" media="print" onload="this\.media='all'">/.exec(html)?.[1]
    check(
      decode(stylesheet ?? '') === OWN_FACES_STYLESHEET &&
        /<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">/.test(html) &&
        /<link rel="preconnect" href="https:\/\/fonts\.gstatic\.com" crossorigin(="")?>/.test(html) &&
        !/@font-face|--site-font-/.test(html),
      "a site with no saved theme keeps the template's own faces, linked as before: Fraunces and Public Sans from Google Fonts",
    )
    for (const scheme of ['light', 'dark']) {
      await browser.open(`${origin}/`, scheme)
      const home = await browser.evaluate(`(${pageLook})(null)`)
      check(
        home.header?.opaque && home.header.ratio >= 4.5,
        `bright accent ${BRIGHT_BRAND.accent_color} on gray, ${scheme}: the header button's label reads on its fill (${home.header?.label}: ${home.header?.ink} on ${home.header?.fill}, ${home.header?.ratio.toFixed(2)}:1)`,
      )
      if (scheme === 'light') check(face(home.heading) === 'Fraunces' && face(home.body) === 'Public Sans', `headings and text wear the template's faces (${face(home.heading)}, ${face(home.body)})`)
      if (scheme === 'dark') {
        check(home.header.fill === BRIGHT_BRAND.accent_color, `dark: the main call's fill is the accent itself, which already holds 3:1 on the page (${home.header.fill})`)
        await browser.open(`${origin}/a1-home`, scheme)
        const a1 = await browser.evaluate(`(${pageLook})(${JSON.stringify(KICKER)})`)
        check(a1.kicker === BRIGHT_BRAND.accent_color, `dark: an accent that already reads is the kicker's colour as it is, never lightened past it (${a1.kicker})`)
      }
    }
  } finally {
    await browser.close()
    await restyle(origin, fixture, own)
    await (await get(origin, '/')).text()
  }
}

/**
 * Every non-chrome block type has a component of its own in the template (the
 * starter: every non-chrome, non-compliance one, except the kit-only types,
 * which a template on the kit draws and the starter leaves to DefaultSection).
 * A template on the kit draws the compliance modules for their frame (heading
 * and card around BackGold's own frame), all but SocialFrame, which has no
 * frame a site can place. A block the api projects only inside an area
 * (areaBlocks) counts with its area role.
 */
function checkSectionsMap(chromeBlocks, areaBlocks, kitOnly) {
  const blocks = { ...chromeBlocks, ...areaBlocks }
  // A template on the kit draws the kit's sections map (its own layouts add keys of the form 'Type:layout', never a type).
  const own = join(TEMPLATE, 'src/components/sections/index.ts')
  const source = readFileSync(existsSync(own) ? own : join(ROOT, 'packages/template-kit/src/components/sections/index.ts'), 'utf8')
  const body = /export const sections = \{([\s\S]*?)\n\}/.exec(source)?.[1] ?? ''
  const keys = new Set([...body.matchAll(/^\s*([A-Za-z]+)\s*(?::|,)/gm)].map((m) => m[1]))
  const unframed = ['SocialFrame']
  const delegated = ON_KIT ? new Set() : kitOnly
  const missing = Object.entries(blocks)
    .filter(([type, spec]) => spec.role !== 'chrome' && (ON_KIT || spec.role !== 'compliance') && !unframed.includes(type) && !delegated.has(type) && !keys.has(type))
    .map(([type]) => type)
  const extra = [...keys].filter(
    (key) => !(key in blocks) || (key in blocks && (blocks[key].role === 'chrome' || unframed.includes(key) || (!ON_KIT && blocks[key].role === 'compliance'))),
  )
  check(missing.length === 0, `the template has a section component for every presentational, data and compliance block${missing.length ? ` (missing: ${missing.join(', ')})` : ''}`)
  check(extra.length === 0, `and none for a chrome block, SocialFrame, or a type BackGold does not have${extra.length ? ` (${extra.join(', ')})` : ''}`)
}

// ── petition-drive (begin) ───────────────────────────────────────────────────

/**
 * The stand-in the fixture serves for BackGold's petition frame
 * (`/embed/petition/<page>/<block>`): the api's frame draws the live map
 * band and the sign sheet, which the fixture has no map or petition for, so
 * this page says what would be there, wears the look the site asked for
 * (`look`, `look_dark` and the parent's `backgold:mode`, as the api's frame
 * does) and reports its height.
 */
function petitionStubFrame(search) {
  const params = new URLSearchParams(search)
  const set = (value) => {
    const parts = (value ?? '').split('.')
    return parts.length === 11 && parts.every((p) => /^[0-9a-f]{6}$/i.test(p)) ? parts.map((p) => `#${p}`) : null
  }
  const vars = (c) => `--ink:${c[0]};--muted:${c[1]};--accent:${c[2]};--line:${c[10]}`
  const light = set(params.get('look')) ?? ['#16191f', '#5b6170', '#8a5a00', '#1f3a5f', '#1f3a5f', '#ffffff', '#1f3a5f', '#ffffff', '#ffffff', '#d9d4ca', '#b9b2a5']
  const dark = set(params.get('look_dark'))
  const css =
    `:root{color-scheme:light dark;${vars(light)}}` +
    (dark ? `@media (prefers-color-scheme:dark){:root:not([data-mode="light"]){${vars(dark)}}}:root[data-mode="dark"]{${vars(dark)}}` : '') +
    'html,body{margin:0;background:transparent;font:15px/1.5 system-ui,sans-serif;color:var(--ink)}' +
    '.stub{box-sizing:border-box;margin:4px;padding:28px;min-height:420px;display:grid;align-content:center;gap:8px;border:1.5px dashed var(--line);border-radius:13px}' +
    '.stub b{color:var(--accent);font:600 11px/1.2 ui-monospace,monospace;letter-spacing:.14em;text-transform:uppercase}.stub p{margin:0;color:var(--muted)}'
  const script =
    "addEventListener('message',function(e){var d=e.data;if(d&&d.type==='backgold:mode'&&(d.mode==='light'||d.mode==='dark'))document.documentElement.setAttribute('data-mode',d.mode)});" +
    // `stub:say`: post what the page's test asks, as the frame's own message.
    "addEventListener('message',function(e){if(e.data&&e.data.type==='stub:say')parent.postMessage(e.data.say,'*')});" +
    // Asked by its page to close the full-screen map, it answers as the api's frame does.
    "addEventListener('message',function(e){if(e.source===parent&&e.data&&e.data.type==='givegold:fullscreen'&&e.data.on===false)parent.postMessage({type:'givegold:fullscreen',on:false,to:'back'},'*')});" +
    "function h(){parent.postMessage({type:'givegold:resize',height:document.querySelector('.stub').offsetHeight+8},'*')}addEventListener('load',h);h()"
  return (
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Petition (fixture stand-in)</title><style>${css}</style></head>` +
    `<body><div class="stub" data-petition-stub data-layout="${['map', 'landing', 'count'].includes(params.get('layout')) ? params.get('layout') : 'other'}"><b>BackGold's petition frame</b>` +
    (params.has('sign_path')
      ? '<h2 style="margin:0">The petition&rsquo;s hero draws here</h2><p>The title, the count and its goal, the map in dots and a button to the page where people sign'
      : '<h2 style="margin:0">The petition, its map and the sign form draw here</h2><p>The title, the count and its goal, the map, the asks, Addressed to and the form') +
    ' are the api&rsquo;s frame. This is the e2e fixture&rsquo;s stand-in: it has no map.</p>' +
    `</div><script>${script}</script></body></html>`
  )
}

/** The stand-in for BackGold's live list (`/embed/movement-ticker/<page>/<block>`, `layout=list`): a card on the look it was sent, its height reported. `?quiet` stands for a list with nothing on it. */
function tickerStubFrame(search) {
  const params = new URLSearchParams(search)
  const colors = (params.get('look') ?? '').split('.').map((c) => `#${c}`)
  const dark = (params.get('look_dark') ?? '').split('.').map((c) => `#${c}`)
  const vars = (c) => `--ink:${c[0]};--muted:${c[1]};--surface:${c[8]};--line:${c[9]}`
  return (
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Live activity (fixture stand-in)</title><style>:root{color-scheme:light dark;${vars(colors)}}` +
    (dark.length === 11 ? `:root[data-mode="dark"]{${vars(dark)}}` : '') +
    'html,body{margin:0;background:transparent;font:15px/1.5 system-ui,sans-serif;color:var(--ink)}.card{box-sizing:border-box;margin:4px;height:480px;padding:20px 24px;border:1px solid var(--line);border-radius:18px;background:var(--surface)}h2{margin:0 0 12px;font-size:21px}p{margin:0;color:var(--muted)}</style></head>' +
    `<body>${params.has('quiet') ? '' : `<div class="card" data-layout="${params.get('layout') === 'list' ? 'list' : 'other'}"><h2>Live activity</h2><p>BackGold's live list draws here.</p></div>`}` +
    "<script>addEventListener('message',function(e){var d=e.data;if(d&&d.type==='backgold:mode')document.documentElement.setAttribute('data-mode',d.mode)});addEventListener('load',function(){var c=document.querySelector('.card');parent.postMessage({type:'givegold:resize',height:c?c.offsetHeight+8:0},'*')})</script></body></html>"
  )
}

/** The board's petition as the Content API sends it on the sections around it (docs/design/petition-drive-2026-12, board 01; every name is invented). */
const DRIVE_FIGURES = { 'auto:total': '704', 'auto:signatures': '3,413', 'auto:signed_this_week': '143' }
const DRIVE_DISTRICTS = {
  place: { geoid: '4800001', name: 'Pine Valley' },
  label_kind: 'district',
  districts: [520, 312, 101, null, 247, 291, 371, 272, 222, null].map((count, i) => ({ key: `4800001-${i + 1}`, label: String(i + 1), count, few: count === null })),
  elsewhere: 1063,
  total: 3413,
}
const DRIVE_RECRUITERS = [['James T.', 34], ['Marisol R.', 28], ['Devon L.', 21], ['A neighbor', 17], ['Kwame H.', 1]].map(([name, count], i) => ({ rank: i + 1, name, count }))
const DRIVE_OFFICIALS = {
  officials: [['Mayor', 'Lena Farrow'], ['District 1', 'Theo Brandt', 'supports', 'Oct 14 minutes'], ['District 2', 'Renata Holloway'], ['District 3', 'Paul Merrin'], ['District 4', 'Carmen Doyle', 'opposes'], ['District 5', 'Victor Landry', 'supports'], ['District 6', 'Ada Munsell'], ['District 7', 'Dana Whitlock'], ['District 8', 'Grant Osei', 'supports', 'Letter, Nov 20'], ['District 9', 'Helen Prather', 'opposes'], ['District 10', 'Miles Tran']].map(
    ([title, name, stance = null, label = null], i) => ({ id: `official_${i}`, name, title, stance, source_url: stance ? `https://example.org/minutes/${i}` : null, source_label: label, noted_at: stance ? '2026-12-26T18:00:00.000Z' : null }),
  ),
  positions: { org_name: 'Pine Valley Liberty' },
}
/** The hearing, 25 days from now, at 1:00 PM in Chicago in winter. */
const driveHearing = () => ({
  name: 'Public Safety Committee: ALPR contract renewal',
  label: 'Next hearing',
  starts_at: `${new Date(Date.now() + 25 * 86_400_000).toISOString().slice(0, 10)}T19:00:00.000Z`,
  timezone: 'America/Chicago',
  venue_name: 'Municipal Plaza Building, Main Plaza',
  city: 'Pine Valley',
  state: 'TX',
  is_online: false,
  page_url: 'https://app.backgold.com/e/pine-valley/public-safety-committee',
})

/**
 * The petition drive's starter pages as the Content API sends them, by slug
 * (`home`, `petition`): the template.json starter sections, each Petition
 * framed (the fixture's stand-in, above), three of the fixture's events in
 * the events list, the board's figures, officials, recruiters and districts; and its menus as BackGold
 * projects the starter's.
 */
function petitionDriveFixture(fixture) {
  const manifest = JSON.parse(readFileSync(join(TEMPLATE, 'template.json'), 'utf8'))
  const home = fixture.data.page('home', fixture.state.headline)
  // Three of the fixture's upcoming events (none of them a fundraiser): one with registration closed.
  const events = fixture.data.events.upcoming.filter((e) => e.type !== 'fundraiser')
  const fill = (pageId) => (s) => {
    const section = { id: s.id, type: s.type, band: s.band, bleed: s.bleed, variant: s.variant, copy: s.copy, media: s.media, links: s.links, options: s.options ?? {} }
    if (s.data) section.data = s.data
    if (s.type === 'Petition') {
      // The api sends the asks and tiles inside the frame, not as rows a site draws.
      section.data = { source: 'petition', items: [], petition: { slug: 'record', title: s.copy.heading, text_html: null, addressed_to: 'City Council', signature_count: 3413, open: true, goal: 5000, share_pictures: { square: `${fixture.origin}/picture/square.png?count=3413`, story: `${fixture.origin}/picture/story.png?count=3413` } } }
      section.embed = { iframe: `${fixture.origin}/embed/petition/${pageId}/${s.id}`, script: 'https://secure.backgold.com/embed.js' }
    }
    if (s.type === 'EventsList') section.data = { source: 'events', items: events.slice(0, 3) }
    if (s.type === 'MovementTicker') section.embed = { iframe: `${fixture.origin}/embed/movement-ticker/${pageId}/${s.id}`, script: 'https://secure.backgold.com/embed.js' }
    if (s.type === 'StatCards') section.data = { source: 'stats', items: s.data.items.map((row) => (Object.hasOwn(DRIVE_FIGURES, row.value) ? { ...row, value: DRIVE_FIGURES[row.value], live: row.value.slice(5) } : row)) }
    if (s.type === 'PetitionDistricts') section.data = { source: 'petition_districts', items: [DRIVE_DISTRICTS] }
    if (s.type === 'PetitionRecruiters') section.data = { source: 'petition_recruiters', items: DRIVE_RECRUITERS }
    if (s.type === 'PetitionOfficials') section.data = { source: 'petition_officials', items: [{ ...DRIVE_OFFICIALS, event: driveHearing() }] }
    if (s.type === 'ShareKit') section.data = { source: 'share', items: [] }
    return section
  }
  const pages = new Map(
    manifest.starter.pages.map((p) => {
      const slug = p.slug || 'home'
      const page = { ...home.page, id: `lp_${slug}`, slug, title: p.title, url: slug === 'home' ? '/' : `/${slug}`, is_home: slug === 'home', ...(slug === 'home' ? {} : { meta: { title: null, description: null, image_url: null } }) }
      return [slug, { ...home, page, sections: p.sections.map(fill(`lp_${slug}`)), areas: { top_banner: [], sidebar: [], above_footer: [] } }]
    }),
  )
  let n = 0
  const item = (m) => ({
    id: `nav_pd_${++n}`,
    label: m.label,
    kind: m.kind,
    target: m.kind === 'page' ? { kind: 'page', page_id: `lp_${m.target.slug}`, slug: m.target.slug } : { kind: m.kind, page_id: 'lp_home', slug: 'home', anchor: m.target.anchor },
    url: m.kind === 'page' ? `/${m.target.slug}` : `/#${m.target.anchor}`,
    external: false,
    header_button: m.header_button,
    shows_on: { rule: 'every_page' },
    children: [],
  })
  return {
    pages,
    /** `GET /pages` with the drive's own in place of the fixture's at their slugs. */
    list: (all) => [
      ...all.filter((p) => !pages.has(p.slug)),
      ...[...pages.values()].map(({ page }) => ({ id: page.id, slug: page.slug, title: page.title, url: page.url, is_home: page.is_home, published_at: '2026-10-20T14:00:00.000Z', updated_at: '2026-10-20T14:00:00.000Z' })),
    ],
    menus: {
      primary: { menu: { key: 'primary' }, items: manifest.starter.menus.primary.map(item) },
      footer: { menu: { key: 'footer' }, items: manifest.starter.menus.footer.map(item) },
    },
  }
}

// ── unlabeled (begin) ──
/**
 * Unlabeled's site as its starter seeds it, put on the fixture for --serve:
 * every starter page at its slug (home at `/`), its sections as the Content
 * API sends them (BackGold's frames as the fixture's stand-in frame, the
 * fixture's upcoming events in the events lists, her own petition sheet with
 * its petition's text, no typed ticker rows: the
 * live feed is BackGold's), the early-voting strip in Top banner on every page
 * but Donate and the newsletter band Above the footer, the starter's menus,
 * and her brand: white, black and white, no saved theme (so the template's
 * own faces load), pinned dark, her six socials and her legal line.
 */
function unlabeledFixture(fixture) {
  // A starter page's petition as the Content API sends it on `data.petition`:
  // its text is the page's Hero statement, its title the Hero's headline.
  const unlabeledPetition = (page, s) => {
    const hero = page?.sections.find((x) => x.type === 'Hero')?.copy ?? {}
    const words = hero.subheadline ?? hero.lede ?? ''
    const escape = (v) => v.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    return {
      slug: page?.slug ?? s.id,
      title: hero.headline ?? s.copy.heading ?? 'Petition',
      text_html: words ? `<p>${escape(words)}</p>` : null,
      addressed_to: s.copy.addressedTo ?? null,
      signature_count: 412,
      goal: 1000,
    }
  }
  const manifest = JSON.parse(readFileSync(join(TEMPLATE, 'template.json'), 'utf8'))
  const { starter } = manifest
  const own = fixture.data.page
  const events = fixture.data.events.upcoming.filter((e) => e.type !== 'fundraiser')
  const FRAMED = new Set(['Petition', 'FormBlock', 'PollBlock', 'Donate', 'SignupCapture', 'Event'])
  const fill = (pageId, page = null) => (s) => {
    const section = { ...structuredClone(s), options: s.options ?? {} }
    if (FRAMED.has(s.type)) {
      // Her own sheet (`none`) keeps its rows and gets the petition, the text the
      // page's Hero states (unlabeledPetition); the kit's layouts get no rows.
      if (s.type === 'Petition' && s.variant === 'none') section.data = { ...s.data, petition: unlabeledPetition(page, s) }
      else if (s.type === 'Petition') delete section.data
      section.embed = { iframe: `${fixture.origin}/embed/petition/${pageId}/${s.id}`, script: 'https://secure.backgold.com/embed.js' }
    }
    if (s.type === 'EventsList') section.data = { source: 'events', items: s.options?.max ? events.slice(0, s.options.max) : events }
    if (s.type === 'Progress') section.data = { source: 'progress', items: [] }
    if (s.type === 'Collection') section.data = { source: 'newsletter', items: [] }
    if (s.type === 'Hero' && s.variant === 'cover') section.media = { imageUrl: { url: `${fixture.origin}/media/forum-crowd.svg`, alt: s.copy.imageAlt ?? '' } }
    return section
  }
  const area = (key, pageId) => {
    const r = starter.sections.find((x) => x.key === key)
    return { key: r.key, label: r.label, from: null, until: null, sections: r.document.map(fill(pageId)) }
  }
  const pages = new Map(
    starter.pages.map((p) => {
      const slug = p.slug || 'home'
      const id = `lp_unlabeled_${slug.replaceAll('-', '_')}`
      const home = own('home', fixture.state.headline)
      return [
        slug,
        {
          ...home,
          page: { ...home.page, id, slug, title: p.title, url: slug === 'home' ? '/' : `/${slug}`, is_home: slug === 'home', takes_donations: slug === 'donate', meta: { title: null, description: null, image_url: null } },
          sections: p.sections.map(fill(id, p)),
          areas: { top_banner: slug === 'donate' ? [] : [area('early-voting', id)], sidebar: [], above_footer: [area('the-newsletter', id)] },
        },
      ]
    }),
  )
  fixture.data.page = (slug, headline) => pages.get(slug) ?? own(slug, headline)
  fixture.data.pages = [
    ...fixture.data.pages.filter((p) => !pages.has(p.slug)),
    ...[...pages.values()].map(({ page }) => ({ id: page.id, slug: page.slug, title: page.title, url: page.url, is_home: page.is_home, published_at: '2026-10-20T14:00:00.000Z', updated_at: '2026-10-20T14:00:00.000Z', takes_donations: page.takes_donations })),
  ]
  let n = 0
  const menuItem = (item) => ({
    id: `nav_u${++n}`,
    label: item.label,
    kind: item.kind,
    target: { kind: item.kind, ...(item.target.slug !== undefined ? { slug: item.target.slug || 'home' } : {}) },
    url:
      item.kind === 'page' ? (item.target.slug ? `/${item.target.slug}` : '/')
      : item.kind === 'donate' ? '/donate'
      : item.kind === 'external' ? item.target.url.replace('https://unlabeledtexas.com', '')
      : item.kind === 'content_list' ? '/records'
      : null,
    external: false,
    header_button: item.header_button,
    shows_on: item.shows_on,
    children: item.children.map(menuItem),
  })
  fixture.data.menus = {
    ...fixture.data.menus,
    primary: { menu: { key: 'primary' }, items: starter.menus.primary.map(menuItem) },
    footer: { menu: { key: 'footer' }, items: starter.menus.footer.map(menuItem) },
    utility: { menu: { key: 'utility' }, items: [] },
  }
  fixture.data.site = {
    ...fixture.data.site,
    name: 'Unlabeled',
    domain: 'unlabeledtexas.com',
    style: JSON.stringify({ appearance: 'dark', density: 'compact', radiusPx: 0 }),
    theme: null,
    brand: { ...fixture.data.site.brand, logo_url: null, primary_color: '#ffffff', secondary_color: '#000000', accent_color: '#ffffff' },
    seo: { ...fixture.data.site.seo, description: 'Not Red. Not Blue. Just Texans.' },
    social: ['instagram', 'youtube', 'linkedin', 'facebook', 'tiktok', 'discord'].map((platform) => ({ platform, url: `https://${platform}.com/unlabeledtexas` })),
  }
  fixture.data.legal = { disclaimer: 'Contributions or gifts to Unlabeled are not deductible as charitable contributions for federal income tax purposes.', required: true }
}
// ── unlabeled (end) ──

/**
 * The petition drive's two starter pages on the Worker, in a headless Chrome:
 * Home's bands in order, its framed hero that opens the petition's page, the
 * four asks, no money anywhere, the header button, the anchors, dark on first
 * open whatever the visitor's system says, light after the switch and still
 * readable; the petition's page with the map frame alone; and no sideways
 * scroll on a phone. The fixture's pages and menus are put back after, and
 * home read once under them, as Lighthouse expects to find it.
 */
async function checkPetitionDrive(origin, fixture, chrome) {
  log('\nPetition drive: the starter pages (headless Chrome, dark first, light after the switch)')
  const own = { page: fixture.data.page, pages: fixture.data.pages, menus: fixture.data.menus }
  const drive = petitionDriveFixture(fixture)
  const publish = async () => {
    const version = fixture.bump(fixture.state.headline)
    const hook = await signedWebhook(origin, version, WEBHOOK_SECRET)
    if (hook.status !== 204) throw new Error(`the webhook for content version ${version} answered ${hook.status}`)
  }
  fixture.data.page = (slug, headline) => drive.pages.get(slug) ?? own.page(slug, headline)
  fixture.data.pages = drive.list(own.pages)
  fixture.data.menus = { ...own.menus, ...drive.menus }
  await publish()
  const browser = await headlessChrome(chrome)
  try {
    const res = await get(origin, '/')
    const html = await res.text()
    check(res.status === 200, `the drive's home renders (got ${res.status})`)
    const types = [...html.matchAll(/<section\b[^>]*data-type="([A-Za-z]+)"/g)].map((m) => m[1])
    check(
      types.join(' ') === 'Petition StatCards PetitionOfficials Issues Issues EventsList MovementTicker PetitionRecruiters ShareKit Cta',
      `its bands run Petition, StatCards, PetitionOfficials, Issues (the asks), Issues (get involved), EventsList, MovementTicker with PetitionRecruiters, ShareKit, Cta (${types.join(', ')})`,
    )
    check(/<html lang="en" data-gg-opens="dark">/.test(html) && /<style>:root\{color-scheme:dark;/.test(html), 'the page opens in the dark set (data-gg-opens, the dark set on :root)')
    const frame = tags(html, 'iframe').find((t) => t.includes('/embed/petition/')) ?? ''
    check(
      /src="[^"]+\/embed\/petition\/lp_home\/Petition-home\?layout=landing&amp;look=[0-9a-f.]+&amp;look_dark=[0-9a-f.]+&amp;radius=12&amp;font=inter&amp;sign_path=%2Fpetition"/.test(frame) &&
        /<section id="petition"[^>]*data-variant="landing"/.test(html) && tags(html, 'iframe').length === 2,
      "the Petition section frames BackGold's petition in its landing layout, one of the page's two frames, wearing the site's look in the drive's face (font=inter), its button to /petition (sign_path)",
    )
    const petitionBand = sectionWith(html, 'Petition', '/embed/petition/')
    check(/--bg-embed-height:\s*var\(--petition-landing-height\)/.test(petitionBand) && !/<h2/.test(petitionBand), "it starts at the landing's own height and leaves the title to the frame")
    check(/<section id="petition"[^>]*data-type="Petition"[^>]*data-band="plain"/.test(html), 'the Petition section is anchored at #petition, on the page (plain)')
    check(
      /<section id="get-involved"[^>]*data-type="Issues"/.test(html) && /<section id="events"[^>]*data-type="EventsList"/.test(html),
      'Get involved and the events are anchored at #get-involved and #events',
    )
    const button = /<a\b[^>]*class="[^"]*header-button[^"]*"[^>]*>[\s\S]*?<\/a>/.exec(html)?.[0] ?? ''
    check(/href="\/petition"/.test(button) && />\s*Sign the petition\s*</.test(button), `the header button is Sign the petition, to /petition (${button.replace(/\s+/g, ' ').slice(0, 160)})`)
    const nav = /<nav class="header-bar-menu"[\s\S]*?<\/nav>/.exec(html)?.[0] ?? ''
    const footer = /<footer\b[\s\S]*?<\/footer>/.exec(html)?.[0] ?? ''
    check(
      ['/petition', '/#get-involved', '/#events'].every((href) => nav.includes(`href="${href}"`) && footer.includes(`href="${href}"`)) && !html.includes('href="/#petition"'),
      'the header and footer menus link The petition to its page, Get involved and Events to their anchors, and nothing links to #petition',
    )
    const asks = /<section id="asks"[\s\S]*?<\/section>/.exec(html)?.[0] ?? ''
    check(
      /<h2[^>]*>What we are asking for<\/h2>/.test(asks) && (asks.match(/<li class="numbered-item"/g) ?? []).length === 4 && asks.includes('Publish an independent audit'),
      'What we are asking for draws the four asks, numbered',
    )
    const visible = html.replace(/<script\b[\s\S]*?<\/script>/g, '').replace(/<style\b[\s\S]*?<\/style>/g, '')
    check(
      !/data-bg-donate|\/donate\b|>\s*Donate\s*<|chip in/i.test(visible) && !/donate-strip/.test(visible),
      'nothing on the page asks for money (no Donate link, button or strip)',
    )
    const steps = /<section id="get-involved"[\s\S]*?<\/section>/.exec(html)?.[0] ?? ''
    check((steps.match(/<li class="drive-step"/g) ?? []).length === 4 && /Step 01/.test(steps) && /<path d="M9\.663/.test(steps), 'Get involved draws four numbered steps, each with its icon')
    check(
      /<a class="button"[^>]*href="https:\/\/maps\.deflock\.org"/.test(steps) && (steps.match(/<a class="button button-quiet"/g) ?? []).length === 2,
      'and one filled action (the global map) beside two outlined ones',
    )
    const sheet = /<ul class="drive-sheet"[\s\S]*?<\/ul>/.exec(html)?.[0] ?? ''
    check((sheet.match(/<li/g) ?? []).length === 4 && ['>704<', '>3,413<', '>143<', '>0<'].every((figure) => sheet.includes(figure)) && !html.includes('auto:'), 'the numbers are one sheet of four, the live ones as BackGold sent them')
    check(
      /\/embed\/movement-ticker\/lp_home\/MovementTicker-home\?layout=list&amp;/.test(html) && /<div class="[^"]*section-pair[^"]*"[^>]*>(?:(?!section-pair)[\s\S])*data-type="MovementTicker"[\s\S]*?data-type="PetitionRecruiters"/.test(html) && !/<h2[^>]*>Live activity/.test(html),
      'Live activity is BackGold\'s list, its heading inside the frame, in one band with Top recruiters',
    )
    const decides = /<section id="who-decides"[\s\S]*?<\/section>/.exec(html)?.[0] ?? ''
    check(
      [...decides.matchAll(/<h4 class="officials-count" data-stance="(\w+)"[^>]*>\s*<b[^>]*>(\d+)<\/b>/g)].map((m) => m[1] + m[2]).join(' ') === 'supports3 opposes2 unsaid6' && (decides.match(/href="https:\/\/example\.org\/minutes\/\d+"/g) ?? []).length === 5 && !/correction/i.test(decides),
      'Who decides groups three who support, two who oppose and six who have not said, a source on each position and no correction link',
    )
    const share = /<section id="share"[\s\S]*?<\/section>/.exec(html)?.[0] ?? ''
    check((share.match(/<img [^>]*\/picture\/(square|story)\.png\?count=3413"/g) ?? []).length === 2 && (share.match(/\?count=3413&amp;download=1"/g) ?? []).length === 2, 'the share section draws the petition\'s picture in both shapes, each with its download')
    check(/<div class="drive-bar" data-drive-bar="link"[^>]*>[\s\S]*?3,413[\s\S]*?href="\/petition"[^>]*>Sign the petition</.test(html), 'the docked bar carries the count and leads to /petition')
    const eventsBand = /<section\b[^>]*data-type="EventsList"[\s\S]*?<\/section>/.exec(html)?.[0] ?? ''
    check(
      (eventsBand.match(/<li class="drive-event"/g) ?? []).length === 3 && />RSVP<span/.test(eventsBand) && />Details<span/.test(eventsBand),
      'Show up in person lists three events, each with its button to its page (RSVP, or Details once closed)',
    )
    check(
      (eventsBand.match(/<p class="drive-event-meta"[\s\S]*?<\/p>/g) ?? []).filter((line) => /data-bg-live="/.test(line) && /href="\/events\/[^"]+\.ics"/.test(line)).length === 3,
      'its time and place, its live counts and Add to calendar on one line under the title',
    )

    for (const scheme of ['light', 'dark']) {
      await browser.width(1440)
      await browser.open(`${origin}/`, scheme)
      const look = await browser.evaluate(`(${driveLook})()`)
      check(look.mode === 'dark' && look.page < 0.06, `a visitor whose system is ${scheme} opens the page dark (data-gg-mode ${look.mode}, page luminance ${look.page.toFixed(3)})`)
      check(look.bands.length === 10 && look.bands.every((b) => b.ground < 0.06), `every band is dark, none a light slab (${look.bands.map((b) => `${b.type} ${b.ground.toFixed(3)}`).join(', ')})`)
      check(look.minRatio >= 4.5, `every heading, lede and step reads at AA on its band in the dark set (lowest ${look.minRatio.toFixed(2)}: ${look.worst})`)
      check(look.anchors.length === 2 && look.anchors.every((a) => a.found), `the header's two anchors reach their sections (${look.anchors.map((a) => `${a.href}${a.found ? '' : ' missing'}`).join(', ')})`)
    }
    await browser.evaluate(`document.querySelector('[data-mode-toggle]').click()`)
    const light = await browser.evaluate(`(${driveLook})()`)
    check(light.mode === 'light' && light.page > 0.5, `the switch turns it light (data-gg-mode ${light.mode}, page luminance ${light.page.toFixed(3)})`)
    check(light.minRatio >= 4.5, `and light mode still reads at AA (lowest ${light.minRatio.toFixed(2)}: ${light.worst})`)
    // The frame's starting height is read off a box sized by the layout's own variable.
    const measure = `(() => {
      const band = document.getElementById('petition')
      const frame = band.querySelector('iframe').getBoundingClientRect()
      const probe = document.body.appendChild(document.createElement('div'))
      probe.style.cssText = 'position:absolute;height:var(--petition-' + band.dataset.variant + '-height)'
      const height = probe.offsetHeight
      probe.remove()
      return { scroll: document.documentElement.scrollWidth, width: innerWidth, column: document.documentElement.clientWidth, left: frame.left, right: frame.right, bandLeft: band.getBoundingClientRect().left, bandRight: band.getBoundingClientRect().right, height }
    })()`
    const edgeToEdge = (m) => m.bandLeft === 0 && m.bandRight === m.column && m.left <= 0 && m.right >= m.column
    const starts = {}
    for (const width of [1440, 375]) {
      await browser.width(width)
      await browser.open(`${origin}/`, 'light')
      const m = await browser.evaluate(measure)
      starts[width] = m.height
      check(edgeToEdge(m), `the landing's frame runs the window's width at ${width} (${m.left} to ${m.right} in ${m.column})`)
      check(m.scroll <= m.width, `no sideways scroll at ${width} (${m.scroll} wide in ${m.width})`)
    }
    for (const width of [390, 320]) {
      await browser.width(width)
      await browser.open(`${origin}/`, 'light')
      const bar = await browser.evaluate(`(() => {
        const brand = document.querySelector('.site-header .brand').getBoundingClientRect()
        const menu = document.querySelector('.site-header .header-sheet > summary')
        return { brand: brand.width, menu: menu.getBoundingClientRect().width, glyph: getComputedStyle(menu, '::before').display, name: menu.textContent }
      })()`)
      check(bar.brand >= 48 && bar.menu >= 44 && bar.glyph !== 'none' && /Menu/.test(bar.name), `the phone header at ${width} leaves the name room beside the menu's glyph and the button (${Math.round(bar.brand)}px, the menu ${Math.round(bar.menu)}px)`)
    }
    check(starts[375] === 896 && starts[1440] === 848, `it starts at the hero's height (${starts[375]}px at 375, ${starts[1440]}px at 1440)`)

    // The petition's own page: the map layout, alone.
    const petitionRes = await get(origin, '/petition')
    const petition = await petitionRes.text()
    const mapFrame = tags(petition, 'iframe').find((t) => t.includes('/embed/petition/')) ?? ''
    check(
      petitionRes.status === 200 && /<title>The petition\b/.test(petition) && [...petition.matchAll(/<section\b[^>]*data-type="([A-Za-z]+)"/g)].map((m) => m[1]).join(' ') === 'Petition PetitionDistricts',
      `/petition is the petition's page, the Petition, then its signers by district (got ${petitionRes.status})`,
    )
    check(
      /src="[^"]+\/embed\/petition\/lp_petition\/Petition-petition\?layout=map&amp;look=[0-9a-f.]+&amp;look_dark=[0-9a-f.]+&amp;radius=12&amp;font=inter&amp;fullscreen=1"/.test(mapFrame) && /--bg-embed-height:\s*var\(--petition-streets-height\)/.test(petition),
      "it frames BackGold's petition in its map layout, with no sign_path, answering its full-screen button, at the street map's starting height",
    )
    check(/href="\/#get-involved"/.test(petition) && /href="\/#events"/.test(petition), "its menus lead back to Home's anchors")
    for (const width of [1440, 375]) {
      await browser.width(width)
      await browser.open(`${origin}/petition`, 'light')
      const m = await browser.evaluate(measure)
      check(edgeToEdge(m) && m.scroll <= m.width, `the petition's frame runs the window's width at ${width}, with no sideways scroll (${m.left} to ${m.right} in ${m.column}, ${m.scroll} wide)`)
      // The frame asks for the window and gives it back. The stand-in is short, so the page is made tall enough to scroll.
      const full = await browser.evaluate(`(async () => {
        const frame = document.querySelector('iframe[data-bg-embed]')
        frame.style.height = '3000px'
        scrollTo({ top: 300, behavior: 'instant' })
        const say = async (news) => {
          const heard = new Promise((done) => addEventListener('message', (e) => e.data?.type === 'givegold:fullscreen' && setTimeout(done, 50)))
          frame.contentWindow.postMessage({ type: 'stub:say', say: { type: 'givegold:fullscreen', ...news } }, '*')
          await heard
          const box = frame.getBoundingClientRect()
          return { box: [box.left, box.top, box.width, box.height].join(), locked: getComputedStyle(document.documentElement).overflowY === 'hidden', top: Math.round(box.top), y: scrollY, tall: document.documentElement.scrollHeight }
        }
        const tall = document.documentElement.scrollHeight
        return { window: [0, 0, innerWidth, innerHeight].join(), tall, open: await say({ on: true }), back: await say({ on: false, to: 'back' }), again: await say({ on: true }), sign: await say({ on: false, to: 'sign', top: 900 }), escape: await (async () => {
          scrollTo({ top: 300, behavior: 'instant' })
          await say({ on: true })
          dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
          await new Promise((done) => setTimeout(done, 200))
          return { locked: getComputedStyle(document.documentElement).overflowY === 'hidden', y: scrollY }
        })() }
      })()`)
      check(full.open.box === full.window && full.open.locked && full.open.tall === full.tall, `full screen at ${width}, the frame fills the window over a page that is locked and as tall as it was (${JSON.stringify(full.open)} in ${full.window}, ${full.tall} tall)`)
      check(full.back.y === 300 && !full.back.locked, `and back, the page is where it was (${JSON.stringify(full.back)})`)
      check(!full.escape.locked && full.escape.y === 300, `and Escape on the page closes it, back where it was (${JSON.stringify(full.escape)})`)
      check(full.sign.top === 16 - 900 && !full.sign.locked, `and to the sign card, it is 1rem under the window's top (${JSON.stringify(full.sign)})`)
    }

    // The docked bar, at phone width: Home's is always there, the petition page's follows the sign card its frame places. The header's own button gives way to it.
    await browser.width(390)
    const bar = `(() => { const b = document.querySelector('.drive-bar'); const r = b?.getBoundingClientRect(); const shown = (el) => !!el && getComputedStyle(el).display !== 'none'; return { shown: shown(b), foot: b && Math.round(innerHeight - r.bottom), wide: r?.width === document.documentElement.clientWidth, header: shown(document.querySelector('.site-header-inner > .header-button')) } })()`
    const settle = `new Promise((done) => setTimeout(done, 400))`
    await browser.open(`${origin}/`, 'dark')
    const home = await browser.evaluate(bar)
    check(home.shown && home.foot === 0 && home.wide && !home.header, `on a phone Home's bar is fixed to the foot of the window, and the header has no button of its own (${JSON.stringify(home)})`)
    await browser.open(`${origin}/petition`, 'dark')
    await browser.evaluate(settle)
    const unknown = await browser.evaluate(bar)
    const at = {}
    await browser.evaluate(`(() => { const f = document.querySelector('iframe[data-bg-embed]'); f.style.height = '2500px'; f.contentWindow.postMessage({ type: 'stub:say', say: { type: 'givegold:sign-card', top: 1100, height: 700 } }, '*') })()`)
    for (const [name, top] of [['first', 0], ['card', 900], ['past', 2100]]) {
      await browser.evaluate(`scrollTo({ top: ${top}, behavior: 'instant' })`)
      await browser.evaluate(settle)
      at[name] = (await browser.evaluate(bar)).shown
    }
    await browser.evaluate(`document.querySelector('.drive-bar a').click()`)
    await browser.evaluate(settle)
    const card = await browser.evaluate(`Math.round(document.querySelector('iframe[data-bg-embed]').getBoundingClientRect().top + 1100)`)
    check(
      !unknown.shown && !unknown.header && at.first && !at.card && at.past && card === 16 && !(await browser.evaluate(bar)).shown,
      `the petition page's waits to hear where the sign card is, shows before it and past it, leaves while it is on screen, and leads to it (${unknown.shown}; ${JSON.stringify(at)}; the card ${card}px from the top)`,
    )
    await browser.width(1440)
    await browser.open(`${origin}/`, 'dark')
    const wideBar = await browser.evaluate(bar)
    check(!wideBar.shown && wideBar.header, 'on a wide screen there is no bar, and the header keeps its button')

    // A closed petition asks nobody to sign it.
    const petitions = ['home', 'petition'].map((slug) => drive.pages.get(slug).sections.find((s) => s.type === 'Petition').data.petition)
    for (const petition of petitions) petition.open = false
    await publish()
    for (const [path, width] of [['/', 390], ['/petition', 390], ['/', 1440], ['/petition', 1440]]) {
      await browser.width(width)
      await browser.open(`${origin}${path}`, 'dark')
      const closed = await browser.evaluate(bar)
      check(!closed.shown && !closed.header, `with the petition closed, ${path} at ${width} has neither the bar nor the header's button`)
    }
    for (const petition of petitions) petition.open = true
    await publish()

    // A landing with no page to open: the form follows the hero in the frame, so it starts taller.
    const landing = drive.pages.get('home').sections.find((s) => s.type === 'Petition')
    const { signPath, ...rest } = landing.options
    for (const bad of [undefined, '//evil.example']) {
      landing.options = bad === undefined ? rest : { ...rest, signPath: bad }
      await publish()
      const whole = await (await get(origin, '/')).text()
      check(!whole.includes('sign_path') && /--bg-embed-height:\s*var\(--petition-landing-form-height\)/.test(whole), `a landing whose signPath is ${bad ?? 'not set'} sends none and starts at the height with the form`)
    }
    landing.options = { ...rest, signPath }

    // The Count layout: the same section with `count` picked.
    landing.variant = 'count'
    await publish()
    const count = await (await get(origin, '/')).text()
    const countFrame = tags(count, 'iframe').find((t) => t.includes('/embed/petition/')) ?? ''
    check(
      /Petition-home\?layout=count&amp;look=[^"]+&amp;sign_path=%2Fpetition"/.test(countFrame) && /<section id="petition"[^>]*data-variant="count"/.test(count) && /--bg-embed-height:\s*var\(--petition-count-height\)/.test(count),
      "a Petition set to count frames BackGold's petition in that layout, at its own starting height",
    )
    await browser.width(1440)
    await browser.open(`${origin}/`, 'light')
    const wide = await browser.evaluate(measure)
    check(edgeToEdge(wide), `and runs the window's width (${wide.left} to ${wide.right} in ${wide.column})`)
  } finally {
    await browser.close()
    fixture.data.page = own.page
    fixture.data.pages = own.pages
    fixture.data.menus = own.menus
    await publish()
    await (await get(origin, '/')).text()
  }
}

/** In the page: its mode, the page ground's luminance, the lowest text contrast on the starter's bands, and whether each header anchor has its target. */
async function driveLook() {
  await document.fonts.ready
  const channels = (value) => {
    const m = /^rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)$/.exec(value)
    return m ? { rgb: [m[1], m[2], m[3]].map(Number), alpha: m[4] === undefined ? 1 : Number(m[4]) } : null
  }
  const luminance = (rgb) => {
    const [r, g, b] = rgb.map((c) => (c / 255 <= 0.03928 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  /** The first opaque ground behind `el`. */
  const ground = (el) => {
    for (let node = el; node; node = node.parentElement) {
      const c = channels(getComputedStyle(node).backgroundColor)
      if (c && c.alpha === 1) return c.rgb
    }
    return [255, 255, 255]
  }
  let minRatio = 21
  let worst = ''
  for (const el of document.querySelectorAll('main h2, main h3, main .kicker, main .lede p, main .drive-step-body p, main .drive-figure-value, main .drive-figure-label, main .drive-event-meta, main .officials-count > *, main .officials-groups li *, main .officials-soon:not([hidden]), main .recruiters-card li *, main .recruiters-note, main .districts-cols p, main .districts-rows span, main .districts-rows b, main .drive-share figcaption, footer .disclaimer p')) {
    const ink = channels(getComputedStyle(el).color)
    if (!ink) continue
    const [hi, lo] = [luminance(ink.rgb), luminance(ground(el))].sort((a, b) => b - a)
    const ratio = (hi + 0.05) / (lo + 0.05)
    if (ratio < minRatio) {
      minRatio = ratio
      worst = `${el.tagName.toLowerCase()}.${el.className || ''} "${el.textContent.trim().slice(0, 40)}"`
    }
  }
  const anchors = [...document.querySelectorAll('.header-bar-menu a[href^="/#"]')].map((a) => {
    const id = a.getAttribute('href').slice(2)
    return { href: `#${id}`, found: !!document.getElementById(id) }
  })
  const bands = [...document.querySelectorAll('main section.bg-section')].map((el) => ({ type: el.dataset.type, ground: luminance(ground(el)) }))
  return { mode: document.documentElement.getAttribute('data-gg-mode'), page: luminance(ground(document.body)), minRatio, worst, anchors, bands }
}

// ── petition-drive (end) ─────────────────────────────────────────────────────

// ── The volunteer pages (--template party and --template nonprofit) ─────────
//
// The kit draws /volunteer and /volunteer/<slug> from GET /shifts: the list
// grouped by week (the nonprofit in its own shifts look), each shift's page
// with its facts and BackGold's sign-up card framed in the site's look, a
// button to `signup_url` for a row with no frame, and the 404 for a slug the
// feed does not list. Beside them, the kit's `/form/<slug>`: a 301 to the
// page at that slug, else the 404.

/**
 * A stand-in for BackGold's bot check page (`/embed/challenge`), which a form
 * frames for a token: it speaks the page's messages to the page that framed
 * it, addressed to `embedder` alone. `pass` reports no height and a token
 * (`fixture-token-<n>`, a new one each time the framing page asks it to
 * reset); `click` reports 65px and no token; `error` reports that the check
 * failed.
 */
function challengeStubFrame(embedder, mode) {
  const script =
    `const to=${JSON.stringify(embedder)},mode=${JSON.stringify(mode)};let n=0;` +
    "const say=(m)=>parent.postMessage(m,to);" +
    "const mint=()=>{if(mode==='pass'){say({type:'gg:turnstile:size',height:0});say({type:'gg:turnstile:token',token:'fixture-token-'+(++n)})}else if(mode==='click')say({type:'gg:turnstile:size',height:65});else say({type:'gg:turnstile:error'})};" +
    "addEventListener('message',(e)=>{if(e.origin===to&&e.data&&e.data.type==='gg:turnstile:reset')mint()});mint()"
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Verification (fixture stand-in)</title><style>html,body{margin:0;background:transparent}</style></head><body><script>${script}</script></body></html>`
}

/**
 * A stand-in for BackGold's shift sign-up frame (`/embed/shift/<org>/<slug>`):
 * the frame-skin contract's parts for a shift (the count, the spots meter,
 * the fields, the legal line, the main call) under `data-bg-fr="shift"`,
 * the stylesheet a `skin` names linked last, and its height reported to
 * the page as the api's frames report it.
 */
function shiftStubFrame(search) {
  const params = new URLSearchParams(search)
  let skin = ''
  try {
    const origin = new URL(params.get('skin') ?? '').origin
    if (/^https?:\/\//.test(origin)) skin = `<link rel="stylesheet" href="${origin}/_backgold/frame.css" data-bg-frame-skin>`
  } catch {}
  const layout = params.get('layout') === 'inline' ? 'inline' : 'card'
  const radius = Number(params.get('radius') ?? 12)
  const css =
    'html,body{margin:0;background:transparent;font:15px/1.5 system-ui,sans-serif;color:#16191f}' +
    `.bg-fr{display:grid;gap:12px;padding:4px}.bg-fr-field{display:grid;gap:4px}.bg-fr-input{box-sizing:border-box;width:100%;min-height:44px;padding:8px 12px;border:1px solid #8a8f98;border-radius:${radius}px;font:inherit}` +
    '.bg-fr-progress{height:8px;border-radius:99px;background:#e6e2da}.bg-fr-progress>span{display:block;height:100%;border-radius:inherit;background:#1f3a5f}' +
    `.bg-fr-submit{min-height:48px;border:0;border-radius:${radius}px;background:#1f3a5f;color:#fff;font:600 16px/1 system-ui,sans-serif}.bg-fr-fine{margin:0;color:#5b6170;font-size:12px}.bg-fr-count{margin:0;font-weight:700}`
  const field = (label, type) => `<div class="bg-fr-field"><label class="bg-fr-label">${label}<span class="bg-fr-req"> *</span><input class="bg-fr-input" type="${type}" required></label></div>`
  const script = "function h(){parent.postMessage({type:'givegold:resize',height:document.querySelector('.bg-fr').offsetHeight+8},'*')}addEventListener('load',h);h()"
  return (
    `<!doctype html><html lang="en" data-bg-look data-bg-look-layout="${layout}"><head><meta charset="utf-8"><title>Sign up (fixture stand-in)</title><style>${css}</style>${skin}</head>` +
    `<body><form class="bg-fr" data-bg-fr="shift" data-shift-stub onsubmit="return false">` +
    '<p class="bg-fr-count">5 of 12 filled</p><div class="bg-fr-progress"><span style="width:42%"></span></div>' +
    field('Name', 'text') +
    field('Email', 'email') +
    '<p class="bg-fr-fine">The e2e fixture&rsquo;s stand-in for BackGold&rsquo;s sign-up card.</p>' +
    '<button class="bg-fr-submit" type="submit">Sign up for this shift</button>' +
    `</form><script>${script}</script></body></html>`
  )
}

/** What a page holds once however many modules it draws: the modules' stylesheet, the runtime's config, the loader, and the template's skin. */
const moduleParts = (html) => ({
  css: (html.match(/<style[^>]*\bdata-bg-module-css/g) ?? []).length,
  config: (html.match(/\bid="__gg-config"/g) ?? []).length,
  loader: (html.match(/<script\b[^>]*type="module"[^>]*(ModuleRuntime|data-bg-runtime)[^>]*>|<script type="module">[^<]*__gg-config/g) ?? []).length,
  skin: (html.match(/<link[^>]*\bdata-bg-module-skin/g) ?? []).length,
})
const FRAME_SKIN = ON_KIT && /\bframeSkin:\s*true/.test(readFileSync(join(TEMPLATE, 'src/template.ts'), 'utf8'))

/** Every module the page drew, in order: its id and what drew it. */
const modulesOf = (html) => [...html.matchAll(/<div class="bg-module"[^>]*><section data-e2e-module="([^"]+)" data-e2e-drawn-by="([^"]+)"/g)].map((m) => ({ id: m[1], by: m[2] }))

/**
 * The site as BackGold serves it, first-party, by an api that renders modules:
 * every form, poll and sign-up in the page itself, the doors drawn from
 * their surfaces, a shift's card in its page, and what is stored of it all.
 */
async function checkModulesAndDoors(siteDir, fixture, chrome) {
  log("\nBackGold's modules in the page, and the doors (first-party)")
  const { state, data } = fixture
  const firstParty = await startFirstPartyWorker(siteDir, fixture, 'doors')
  const origin = firstParty.origin
  try {
    const republish = async () => {
      const hook = await signedWebhook(origin, fixture.bump(state.headline), WEBHOOK_SECRET)
      if (hook.status !== 204) throw new Error(`the webhook answered ${hook.status}`)
    }
    const revalidate = async () => {
      const res = await fetch(`${origin}/api/backgold/revalidate`, { method: 'POST', headers: { Authorization: `Bearer ${WEBHOOK_SECRET}` } })
      if (res.status !== 204) throw new Error(`revalidate answered ${res.status}`)
    }
    const read = async (path) => {
      const res = await get(origin, path)
      return { status: res.status, headers: res.headers, cache: res.headers.get('x-backgold-cache'), control: res.headers.get('cache-control') ?? '', html: await res.text() }
    }

    // Sections. The kitchen sink holds one of each; a1-home holds the band Above the footer.
    const expected = (sections) => sections.filter(carriesModule).map((s) => s.id)
    const sink = data.page('kitchen-sink')
    const types = [...new Set(sink.sections.filter(carriesModule).map((s) => s.type))]
    check(['FormBlock', 'PollBlock', 'SignupCapture', 'Hero'].every((type) => types.includes(type)), `the fixture's kitchen sink has a form, a poll, a sign-up and a Hero's sign-up that carry a module (${types.join(', ')})`)
    let page = await read('/kitchen-sink')
    let drawn = modulesOf(page.html)
    const wanted = expected(sink.sections)
    check(page.status === 200 && wanted.every((id) => drawn.filter((m) => m.id === id).length === 1) && drawn.length === wanted.length, `each is drawn in the page once, where BackGold's markup goes in unescaped (${drawn.map((m) => m.id).join(', ')})`)
    const framed = tags(page.html, 'iframe').filter((tag) => /\/f\/|\/embed\/signup\/|\/embed\/poll/.test(tag))
    check(framed.length === 0, `and none of them in a frame (${framed.length})`)
    const once = { css: 1, config: 1, loader: 1, skin: FRAME_SKIN ? 1 : 0 }
    check(JSON.stringify(moduleParts(page.html)) === JSON.stringify(once), `the page carries one stylesheet, one config and one runtime loader for them all${FRAME_SKIN ? ', and the template’s skin once' : ''} (${JSON.stringify(moduleParts(page.html))})`)
    check(!page.html.includes('/lp-runtime/runtime.js"></script>'), 'the runtime itself is not in the page: the loader asks for it when a module is wanted')
    check((await read('/kitchen-sink')).cache === 'HIT', 'and the page is stored')

    page = await read('/a1-home')
    drawn = modulesOf(page.html)
    const footerAt = page.html.indexOf('id="above-the-footer"')
    check(footerAt > -1 && page.html.indexOf('data-e2e-module="SignupCapture-a1"') > footerAt && drawn.filter((m) => m.id === 'SignupCapture-a1').length === 1, 'the sign-up band Above the footer is placed in the page too')
    check(JSON.stringify(moduleParts(page.html)) === JSON.stringify(once), 'with what a page needs for its modules, once')
    const bare = await read('/issues')
    if (modulesOf(bare.html).length === 0) check(Object.values(moduleParts(bare.html)).every((n) => n === 0), 'a page with no module carries none of it')

    state.framedType = 'PollBlock'
    await republish()
    page = await read('/kitchen-sink')
    const poll = sink.sections.find((s) => s.type === 'PollBlock')
    check(
      tags(page.html, 'iframe').some((tag) => tag.includes(poll.embed.iframe.replace(/&/g, '&amp;'))) && !modulesOf(page.html).some((m) => m.id === poll.id) && modulesOf(page.html).length === wanted.length - 1,
      'a section BackGold sends no module for is its frame, beside the others in the page',
    )
    state.framedType = null

    // An answer missing a module that did not render: good for the visitor who asked, and kept nowhere.
    state.unrendered = true
    await republish()
    const [first, second] = [await read('/kitchen-sink'), await read('/kitchen-sink')]
    check([first, second].every((p) => p.status === 200 && p.cache === 'MISS' && p.control === 'no-store' && modulesOf(p.html).length === 0), `a page drawn from an answer BackGold says not to keep has its frames and is never stored (${first.cache} ${first.control}, ${second.cache} ${second.control})`)
    state.unrendered = false
    const [third, fourth] = [await read('/kitchen-sink'), await read('/kitchen-sink')]
    check(third.cache === 'MISS' && modulesOf(third.html).length === wanted.length && fourth.cache === 'HIT', `and the next one, whole, is (${third.cache}, ${fourth.cache})`)

    // A platform deploy: what draws the modules changes and the content version does not.
    await revalidate()
    check((await read('/kitchen-sink')).cache === 'HIT', 'the once-a-minute check of the version leaves a stored page stored')
    const { version } = state
    state.modules = MODULE_VERSIONS[1]
    await revalidate()
    page = await read('/kitchen-sink')
    check(
      page.cache === 'MISS' && state.version === version && modulesOf(page.html).length === wanted.length && modulesOf(page.html).every((m) => m.by === MODULE_VERSIONS[1]),
      `a new module version retires it at the same content version, and every module is the new one's (${page.cache}, ${[...new Set(modulesOf(page.html).map((m) => m.by))].join(', ')})`,
    )
    check((await read('/kitchen-sink')).cache === 'HIT', 'and the page is stored under the new one')

    // The doors.
    const noindex = (html) => /<meta name="robots" content="noindex"/.test(html)
    const analytics = (html) => html.includes('data-backgold-analytics')
    const h1s = (html) => [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => plain(m[1]))
    const DOORS = [
      ['/run', 'open', 200, 'Run for office with Pine Valley', 'run-door'],
      ['/privacy', '', 200, 'Privacy Policy', null],
      ['/sms-terms', '', 200, 'SMS Terms & Conditions', null],
      ['/run/open', 'open', 200, 'Candidate application', 'application'],
      ['/run/submitted', 'submitted', 200, 'We already have your application', null],
      ['/run/unknown', 'invalid', 404, 'Page not found', null],
      ['/complete-info/open', 'open', 200, 'Two details for your gift', 'complete-info'],
      ['/complete-info/done', 'done', 200, 'Thank you.', null],
      ['/complete-info/unknown', 'inactive', 404, 'Link inactive', null],
      ['/volunteer/cancel/open', 'open', 200, 'Cancel your spot?', 'cancel-open'],
      ['/volunteer/cancel/canceled', 'cancelled', 200, 'This spot is already canceled', 'cancel-canceled'],
      ['/volunteer/cancel/canceled?done=1', 'cancelled, just now', 200, 'You are off the list', 'cancel-canceled'],
      ['/volunteer/cancel/closed', 'closed', 200, 'This shift is no longer taking changes', 'cancel-closed'],
      ['/volunteer/cancel/unknown', 'invalid', 404, 'This link does not open a signup', 'cancel-invalid'],
    ]
    const checkDoor = async ([path, named, status, heading, module]) => {
      const [door, again] = [await read(path), await read(path)]
      const token = /^\/(run|complete-info|volunteer\/cancel)\/./.test(path)
      const ids = modulesOf(door.html).map((m) => m.id)
      const facts = { status: door.status, header: door.headers.get('x-backgold-door'), control: door.control, again: again.cache, noindex: noindex(door.html), analytics: analytics(door.html), h1: h1s(door.html), modules: ids }
      check(
        door.status === status &&
          (door.headers.get('x-backgold-door') !== null) === (status === 404) &&
          door.control === 'no-store' &&
          again.cache === 'MISS' &&
          noindex(door.html) === token &&
          analytics(door.html) === !token &&
          h1s(door.html).join() === heading &&
          ids.join() === (module ?? ''),
        `${path}${named ? ` (${named})` : ''}: ${status}${status === 404 ? ' under X-BackGold-Door' : ''}, never stored, ${token ? 'not indexed, no analytics' : 'indexable'}, one <h1>, BackGold's ${module ? 'module' : 'words'}${door.status === status ? '' : ` (got ${JSON.stringify(facts)})`}`,
      )
    }
    for (const door of DOORS) await checkDoor(door)
    state.runClosed = true
    await checkDoor(['/run', 'closed', 200, 'Not taking applications right now', null])
    state.runClosed = false
    const gated = await read('/run/gated')
    check(gated.status === 404 && gated.headers.get('x-backgold-door') === null && gated.control === 'no-store', "a door BackGold has no surface for is a 404 with no X-BackGold-Door, so the api's own page stands")
    const asked = state.seen.filter((r) => r.path === '/surfaces/run').length
    state.ownDoor = '/run'
    await republish()
    const own = await read('/run')
    check(own.status === 200 && own.headers.get('x-backgold-page') === 'lp_issues' && modulesOf(own.html).every((m) => m.id !== 'run-door') && state.seen.filter((r) => r.path === '/surfaces/run').length === asked, "the organization's own page at a door's address wins, and the surface is never read")
    state.ownDoor = null
    await republish()

    // A shift's page.
    const { slug } = data.shifts[0]
    const lists = () => state.seen.filter((r) => r.path === '/shifts' && !r.search.includes('signup_module')).length
    const cards = () => state.seen.filter((r) => r.path === '/shifts' && r.search.includes(`signup_module=${slug}`)).length
    await read('/volunteer')
    const [listsBefore, cardsBefore] = [lists(), cards()]
    const shifts = [await read(`/volunteer/${slug}`), await read(`/volunteer/${slug}`)]
    check(
      shifts.every((p) => p.status === 200 && p.cache === 'MISS' && p.control === 'no-store' && modulesOf(p.html).some((m) => m.id === `shift-${slug}`) && !p.html.includes('/embed/shift/')),
      "a shift's sign-up card is placed in its page, which is never stored: the card is one moment's",
    )
    check(cards() === cardsBefore + 2 && lists() === listsBefore, `each view asks for the card alone, the list served as stored (${cards() - cardsBefore} cards, ${lists() - listsBefore} lists)`)
    state.cards = false
    const withoutCard = await read(`/volunteer/${slug}`)
    check(withoutCard.status === 200 && withoutCard.html.includes('/embed/shift/') && !modulesOf(withoutCard.html).some((m) => m.id.startsWith('shift-')), 'a shift BackGold sends no card for keeps its frame')
    state.cards = true
    const strangers = cards()
    check((await read('/volunteer/no-such-shift')).status === 404 && state.seen.every((r) => !r.search.includes('signup_module=no-such-shift')) && cards() === strangers, 'and a slug the list does not hold is a 404, its card never asked for')

    if (chrome) {
      const browser = await headlessChrome(chrome)
      try {
        browser.requested()
        await browser.open(`${origin}/kitchen-sink`, 'light')
        const waited = `new Promise((done) => { const at = Date.now(); const look = () => (window.__e2eRuntime || Date.now() - at > 5000 ? done(window.__e2eRuntime ?? 0) : setTimeout(look, 50)); look() })`
        await browser.evaluate("document.querySelector('.bg-module').scrollIntoView()")
        const ran = await browser.evaluate(waited)
        await browser.evaluate("window.scrollTo(0, document.body.scrollHeight), new Promise((done) => setTimeout(done, 300))")
        const loads = browser.requested().filter((url) => url.endsWith('/lp-runtime/runtime.js')).length
        check(ran === 1 && loads === 1 && (await browser.evaluate('window.__e2eRuntime')) === 1, `in Chrome the runtime is asked for and run once for the whole page (${loads}, ${ran})`)
      } finally {
        await browser.close()
      }
    }
  } finally {
    await killTree(firstParty.child)
  }
}

/** A site that reads with a key is sent no surface: a door's address is the plain 404. */
async function checkDoorsWithKey(origin) {
  for (const path of ['/run', '/privacy', '/volunteer/cancel/open']) {
    const res = await get(origin, path)
    await res.text()
    check(res.status === 404 && res.headers.get('x-backgold-door') === null, `with a site key ${path} is the plain 404 (got ${res.status})`)
  }
}

/** The volunteer pages, on the organization the fixture serves (the nonprofit's shifts on --template nonprofit). */
async function checkVolunteer(origin, fixture) {
  log('\nVolunteer: /volunteer lists the open shifts; each shift has its page with the sign-up card framed')
  const shifts = fixture.data.shifts
  // The pages' markup without Astro's scoped-style attributes.
  const read = async (res) => (await res.text()).replace(/ data-astro-cid-[a-z0-9]+(="[^"]*")?/g, '')
  let res = await get(origin, '/volunteer')
  let html = await read(res)
  check(res.status === 200 && tags(html, 'h1').length === 1, `/volunteer is 200 with one <h1> (got ${res.status})`)
  check(shifts.every((s) => html.includes(`href="/volunteer/${s.slug}"`)), '/volunteer lists every open shift, each linking to its page on the site')
  check(html.includes('data-bg-area="above_footer"') && html.indexOf('data-bg-area="above_footer"') > html.indexOf('</main>'), "/volunteer carries the areas a page holding events has (Above the footer under the main column)")
  check(/(data-bg-shifts-api|data-np-shifts-live)="[^"]*\/api\/content\/v1\/shifts\/live"/.test(html), "/volunteer reads the shifts' live counts from /shifts/live")
  if (NONPROFIT) {
    check(
      (html.match(/class="np-shift np-card"/g) ?? []).length === shifts.length && (html.match(/class="np-week-head"/g) ?? []).length >= 2 && html.includes('>Closed<') && /<h1[^>]*>Volunteer<\/h1>/.test(html) && /<h2[^>]*>Pick a shift, bring a <span class="np-mark">/.test(html),
      "the nonprofit's /volunteer is its own shifts look under the quiet title: every shift a hand-cut row, grouped by week, the head's word marked",
    )
  } else {
    const [first, full] = shifts
    check(
      (html.match(/class="sh-row"/g) ?? []).length === shifts.length && /<h2 class="vl-week-head"[^>]*><span class="vl-week-name">Week of [A-Z][a-z]{2} \d{1,2}<\/span>/.test(html),
      "the kit's /volunteer draws a row per shift under each week's head",
    )
    check(
      html.includes('5 of 12 filled · 7 spots left') && (html.match(new RegExp(`data-bg-shift-dots="${first.id}"[^>]*>(<i[^>]*></i>)+`))?.[0].match(/<i/g) ?? []).length === 12 && html.includes('>Join the waitlist<') && html.includes(`data-bg-shift-action="${full.id}"`),
      'each row has its spots as dots and words, and its button by its state (Join the waitlist on a full shift with a waitlist)',
    )
  }
  const framed = shifts.find((s) => s.signup_embed)
  res = await get(origin, `/volunteer/${framed.slug}`)
  html = await read(res)
  const frame = tags(html, 'iframe').find((t) => t.includes('/embed/shift/')) ?? ''
  check(res.status === 200 && new RegExp(`<h1[^>]*>${framed.title}</h1>`).test(html) && tags(html, 'h1').length === 1, `a shift's page is 200 with its title as the one <h1> (got ${res.status})`)
  check(
    new RegExp(`src="${fixture.origin.replace(/[.]/g, '\\.')}/embed/shift/[a-z-]+/${framed.slug}\\?layout=card${FRAME_TAIL}"`).test(frame) && /data-module="Shift"/.test(html),
    `the shift's page frames its sign-up card in the site's look, layout card (${frame})`,
  )
  check(html.includes('href="/volunteer"') && /data-bg-shift="[^"]+"/.test(html) && html.includes('data-bg-area="above_footer"'), "the shift's page leads back to Volunteer, carries its live counts' slot and the areas")
  if (PARTY) {
    check(html.includes('Part of <a href="/events/door-knock">Door-knock Saturday in Alder County</a>'), 'a shift that belongs to a public event says Part of it, by its title, linking to its page')
    check(html.includes('<p>Bring water and good shoes.</p>') && html.includes('<p>First-timers walk with a captain.</p>'), "the organizer's notes are the page's paragraphs")
    check(/href="https:\/\/www\.google\.com\/maps\/search\/\?api=1&amp;query=Alder%20Grange%20Hall"/.test(html), 'the place links to a maps search')
  }
  const bare = shifts.find((s) => !s.signup_embed)
  res = await get(origin, `/volunteer/${bare.slug}`)
  html = await read(res)
  check(
    res.status === 200 && !html.includes('/embed/shift/') && html.includes(`href="${bare.signup_url}"`) && /data-module="Shift"/.test(html),
    "a shift whose row carries no frame (an older api) links to its signup_url from the card, never a blank",
  )
  res = await get(origin, '/volunteer/no-such-shift')
  html = await read(res)
  check(res.status === 404 && html.includes('Page not found') && tags(html, 'h1').length === 1, `a slug the feed does not list is the 404 (got ${res.status})`)
  // `/form/<slug>`, a standalone form's flyer address: a 301 to the page at
  // that slug, the 404 for a slug with no page.
  const formPage = fixture.data.pages.find((p) => !p.is_home && p.url === `/${p.slug}`)
  res = await get(origin, `/form/${formPage.slug}`)
  check(res.status === 301 && new URL(res.headers.get('location') ?? '', origin).pathname === `/${formPage.slug}`, `/form/${formPage.slug} is a 301 to /${formPage.slug} (got ${res.status} ${res.headers.get('location')})`)
  res = await get(origin, '/form/no-such-page')
  html = await read(res)
  check(res.status === 404 && html.includes('Page not found'), `/form/<slug> with no page at that slug is the 404 (got ${res.status})`)
  if (NONPROFIT) {
    res = await get(origin, '/_backgold/frame.css')
    const skin = await res.text()
    check(skin.includes(":is([data-bg-fr='form'], [data-bg-fr='signup'], [data-bg-fr='shift'], [data-bg-fr='run']) .bg-fr-submit::before") && skin.includes("[data-bg-fr='shift'] .bg-fr-progress"), "the frame skin draws a shift's card: the mail doodle on its submit (as on the run-for-office door's), its spots meter")
  }
  res = await get(fixture.origin, `/embed/shift/pine-valley/${framed.slug}?layout=card`)
  check(res.status === 200 && (await res.text()).includes('data-bg-fr="shift"'), "the fixture's stand-in frame answers at /embed/shift/")
}

// ── Bills (the starter, and every template on the kit) ───────────────────────

/**
 * The bill page's Share control in a headless Chrome (the Share kit's Menu):
 * the menu opens and closes, Copy link shows where the browser can copy, the
 * menu hangs under the control on a wide screen and spans its line on a
 * phone, and neither bill's page is wider than a phone.
 */
async function checkBillShare(origin, chrome, sided, bare) {
  const browser = await headlessChrome(chrome)
  /** The control's state, and where its menu sits against the line it ends. */
  const look = `(() => {
    const d = document.querySelector('details[data-share-menu]')
    const rect = (el) => { const r = el.getBoundingClientRect(); return { left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), bottom: Math.round(r.bottom), width: Math.round(r.width) } }
    const line = d.closest('.bill-meta')
    return {
      open: d.open,
      copyShown: !d.querySelector('[data-share-menu-copy]').closest('li').hidden,
      focusOnShare: document.activeElement === d.querySelector('summary'),
      share: rect(d.querySelector('summary')),
      line: rect(line),
      chip: rect(line.querySelector('.chip')),
      menu: d.open ? rect(d.querySelector('.share-menu-list')) : null,
      page: document.documentElement.scrollWidth,
      column: rect(document.querySelector('.bill-body')).width,
    }
  })()`
  const press = (key) => `document.querySelector('details[data-share-menu]').dispatchEvent(new KeyboardEvent('keydown', { key: ${JSON.stringify(key)}, bubbles: true }))`
  try {
    await browser.width(1280)
    await browser.open(`${origin}/bills/${sided}`, 'light')
    let at = await browser.evaluate(look)
    check(
      !at.open && at.copyShown && at.share.right <= at.line.right + 1 && at.share.left > at.chip.right && Math.abs((at.share.top + at.share.bottom) / 2 - (at.chip.top + at.chip.bottom) / 2) <= 6,
      `at 1280 the Share control ends the stage line, on the chip's own row, its menu shut, Copy link ready where the browser can copy (share ${JSON.stringify(at.share)}, chip ${JSON.stringify(at.chip)})`,
    )
    await browser.evaluate(`document.querySelector('details[data-share-menu] summary').click()`)
    at = await browser.evaluate(look)
    check(at.open && at.menu && Math.abs(at.menu.right - at.share.right) <= 1 && at.menu.top >= at.share.bottom && at.menu.width === 240, `pressing Share opens the menu under the control's right edge (${JSON.stringify(at.menu)})`)
    await browser.evaluate(press('Escape'))
    at = await browser.evaluate(look)
    check(!at.open && at.focusOnShare, 'Escape closes the menu and puts focus back on Share')
    await browser.evaluate(`document.querySelector('details[data-share-menu] summary').click(); document.querySelector('h1').click()`)
    at = await browser.evaluate(look)
    check(!at.open, 'a click outside the menu closes it')
    await browser.width(375)
    await browser.open(`${origin}/bills/${sided}`, 'light')
    await browser.evaluate(`document.querySelector('details[data-share-menu] summary').click()`)
    at = await browser.evaluate(look)
    check(
      at.open && at.menu && Math.abs(at.menu.left - at.line.left) <= 1 && Math.abs(at.menu.right - at.line.right) <= 1 && at.share.bottom - at.share.top >= 44 && at.page <= 375,
      `at 375 the menu spans the stage line, Share is at least 44px tall and the page is no wider than the screen (menu ${JSON.stringify(at.menu)}, line ${JSON.stringify(at.line)}, page ${at.page})`,
    )
    await browser.width(1280)
    await browser.open(`${origin}/bills/${bare}`, 'light')
    at = await browser.evaluate(look)
    check(at.column <= 760 + 2 * 40 && at.column >= 700 && at.share.right <= at.line.right + 1, `a bill with no module is one centered column at a reading width, its Share control still at the end of the stage line (column ${at.column})`)
  } finally {
    await browser.close()
  }
}

/**
 * The bill pages, from the contract's examples (fixtureBills): /bills lists
 * the published bills, /bills/<slug> is one bill's page, with the
 * organization's position when it has one and no block when it has none.
 */
async function checkBills(origin, fixture, chrome) {
  log('\nBills: /bills lists the published bills; each has its page, the position first when there is one')
  const control = (path) => fetch(`${fixture.origin}${path}`, { method: 'POST' })
  const republish = async () => {
    const version = fixture.bump(fixture.state.headline)
    const hook = await signedWebhook(origin, version, WEBHOOK_SECRET)
    if (hook.status !== 204) throw new Error(`the webhook for content version ${version} answered ${hook.status}`)
  }
  // The pages' markup without Astro's scoped-style attributes.
  const read = async (res) => (await res.text()).replace(/ data-astro-cid-[a-z0-9]+(="[^"]*")?/g, '')
  /** The page's own content: <main>, without the areas' sections under it. */
  const main = (html) => /<main\b[\s\S]*?<\/main>/.exec(html)?.[0] ?? ''
  const supported = fixture.data.bills.list.bills.find((b) => b.stance === 'support')
  const bare = fixture.data.bills.list.bills.find((b) => b.stance === null)
  const full = fixture.data.bills.bySlug[supported.slug].bill

  let res = await get(origin, '/bills')
  let html = await read(res)
  check(res.status === 200 && tags(html, 'h1').length === 1 && /<h1[^>]*>Bills<\/h1>/.test(html) && /<title>Bills · /.test(html), `/bills is 200 with "Bills" as the one <h1> (got ${res.status})`)
  check(
    fixture.data.bills.list.bills.every((b) => html.includes(`href="/bills/${b.slug}"`) && plain(main(html)).includes(b.title)) && html.indexOf(`/bills/${supported.slug}`) < html.indexOf(`/bills/${bare.slug}`),
    '/bills lists every published bill in the order the api sends them (newest action first), each linking to its page',
  )
  check(
    plain(main(html)).includes('Committee · Government Oversight') && plain(main(html)).includes('We support') && !plain(main(html)).includes('We oppose') && (plain(main(html)).match(/We support/g) ?? []).length === 1,
    '/bills shows each bill\'s stage, and "We support" on the one bill the organization supports: a bill with no stance has no stance line',
  )
  check(/<link rel="canonical" href="[^"]*\/bills"/.test(html) && !/<meta name="robots" content="noindex"/.test(html), '/bills is its own canonical address, and indexed while it lists a bill')
  check(fixture.state.seen.some((s) => s.path === '/bills'), 'it read GET /bills')

  res = await get(origin, `/bills/${supported.slug}`)
  html = await read(res)
  let body = plain(main(html))
  check(
    res.status === 200 && tags(html, 'h1').length === 1 && plain(/<h1\b[^>]*>([\s\S]*?)<\/h1>/.exec(html)?.[1] ?? '') === `${full.citation}: ${full.title}` && html.includes(`<title>${full.citation}: ${full.title} · `),
    `a bill's page is 200 with its citation and title as the one <h1> and the lead of its <title> (got ${res.status})`,
  )
  check(
    body.includes('Our position') && body.includes(full.position.heading) && body.includes(full.position.words) && body.indexOf(full.position.heading) < body.indexOf('What it does'),
    "the organization's position comes first: its heading and its words, above What it does",
  )
  check(
    body.includes('The planks it touches') && new RegExp(`${full.position.planks[0].number}\\D{0,4}${full.position.planks[0].title}[\\s·]*Supports`).test(body) && /Adopted by Pine Valley/.test(body) && /<time datetime="2026-10-03T15:00:00\.000Z"[^>]*>October 3, 2026<\/time>/.test(html),
    'the position names the planks it touches with their bearing, and who adopted it and when',
  )
  check(
    body.includes(full.summary) && body.includes('Summary from ComityNews') && body.includes('Sponsor: Rep. Avery Holm, District 12') && !body.includes('Rep. Rep.'),
    "What it does is ComityNews's summary, credited to ComityNews, with the sponsor named once by office",
  )
  check(
    new RegExp(`<a href="${full.source_url.replace(/[.?]/g, '\\$&')}"[^>]*>Full text at the Lakeland General Assembly</a>`).test(html) &&
      html.includes(`<a href="${full.comity_url.replace(/&/g, '&amp;')}" rel="noopener">Read it on ComityNews</a>`),
    'it links to the bill at the legislature and on ComityNews, by the address the api sends (its tracking query kept)',
  )
  const stands = body.slice(body.indexOf('Where it stands'))
  const at = ['Introduced', 'Committee', 'Floor', 'Senate', 'Governor'].map((label) => stands.indexOf(label))
  check(
    at.every((index, i) => index > (i === 0 ? -1 : at[i - 1])) &&
      (html.match(/<li[^>]*data-state="(done|current|later)"/g) ?? []).length === 5 &&
      (html.match(/<li[^>]*data-state="current"/g) ?? []).length === 1 &&
      body.includes('Sep 10, 2026') &&
      body.includes('Not yet'),
    'Where it stands is the five steps in order: one current, the day of a step behind it, "Not yet" ahead',
  )
  check(
    body.includes('Tell your legislator') && /<div class="bg-embed-mount"[^>]*data-bg-advocacy(="")?[^>]*data-org="pine-valley"[^>]*data-set="call-about-hb-41"/.test(html) && /<div class="bg-embed-mount"[^>]*data-level="state"/.test(html) && html.includes(`<script src="${full.advocacy_embed.script}" async`),
    "Tell your legislator is BackGold's contact-your-legislators module for the bill, as the api sends it, asked for the state's legislators",
  )
  check(
    full.follow?.open === true && !/data-bill-follow/.test(html) && !body.includes('Follow this bill'),
    "a site that reads with a key draws no Follow this bill card, though the bill can be followed: BackGold's follow route answers the site's own host only on BackGold hosting",
  )
  check(/<link rel="canonical" href="[^"]*\/bills\/88-hb-41"/.test(html) && /<meta name="description" content="Every county budget hearing would be open to the public, posted a week ahead and recorded\."/.test(html), "a bill's page is its own canonical address, described by the summary's lead")
  check(html.includes('href="/bills"'), "a bill's page leads back to Bills")
  if (ON_KIT) {
    // The one Share control (the Share kit's Menu), at the end of the head's stage line.
    const head = /<header class="bill-top[\s\S]*?<\/header>/.exec(html)?.[0] ?? ''
    const share = /<details[^>]*data-share-menu[\s\S]*?<\/details>/.exec(head)?.[0] ?? ''
    check(
      (html.match(/<details[^>]*data-share-menu/g) ?? []).length === 1 &&
        head.indexOf('class="chip chip-accent"') > -1 &&
        head.indexOf('class="chip chip-accent"') < head.indexOf('data-share-menu') &&
        new RegExp(`data-share-url="[^"]*/bills/${full.slug}"`).test(share) &&
        share.includes(`data-share-title="${full.citation}: ${full.title}"`) &&
        /<summary[^>]*aria-label="Share this bill"[^>]*>[\s\S]*?Share\s*<\/summary>/.test(share),
      "the kit draws one Share control, at the end of the head's line that carries the stage, holding the bill's name and the page's address",
    )
    check(
      /<li hidden(="")?>\s*<button[^>]*data-share-menu-copy[^>]*>[\s\S]*?Copy link/.test(share) &&
        /<a[^>]*href="mailto:\?subject=HB%2041[^"]*"[^>]*>[\s\S]*?Email\s*<\/a>/.test(share) &&
        /<a[^>]*href="https:\/\/x\.com\/intent\/post\?[^"]*"[^>]*>[\s\S]*?Post on X\s*<\/a>/.test(share) &&
        /<a[^>]*href="https:\/\/www\.facebook\.com\/sharer\/sharer\.php\?u=[^"]*"[^>]*>[\s\S]*?Share on Facebook\s*<\/a>/.test(share),
      'its menu lists Copy link (hidden until script can copy), Email, Post on X and Share on Facebook, the three links plain addresses that need no script',
    )
    check(!/sharekit/.test(main(html)) && /<article class="bill-page"[^>]*data-side/.test(html), 'there is no share band or card, and a bill with a contact-your-legislator module is the two-column page')
    check(
      html.includes('data-bg-area="above_footer"') && html.indexOf('data-bg-area="above_footer"') > html.indexOf('</main>') && fixture.state.seen.some((s) => s.path === '/areas' && new URLSearchParams(s.search).get('holds') === 'advocacy'),
      "a bill's page carries the areas it asked for as a page that holds a contact-your-legislators module (GET /areas?holds=advocacy)",
    )
    const order = ['class="bill-block bill-position"', 'id="bill-does-heading"', 'id="bill-stands-heading"'].map((mark) => main(html).indexOf(mark))
    check(
      /<div class="[^"]*\bmodule-card\b[^"]*"[^>]*data-module="Advocacy"/.test(html) && order.every((index, i) => index > (i === 0 ? -1 : order[i - 1])),
      'the kit sets the module on a card, and draws the blocks in order: the position, What it does, Where it stands',
    )
  }

  res = await get(origin, `/bills/${bare.slug}`)
  html = await read(res)
  body = plain(main(html))
  check(
    res.status === 200 && !body.includes('Our position') && !body.includes('Adopted by') && !body.includes('The planks it touches') && !/bill-position/.test(main(html)),
    'a bill published with no position has no position block, and nothing in its place',
  )
  check(!body.includes('Tell your legislator') && !/bg-embed-mount/.test(main(html)), 'with no contact-your-legislator page, Tell your legislator is absent')
  check(!body.includes('Summary from ComityNews') && body.includes('Sponsor: Sen. Rowan Pike, District 4') && body.includes('Read it on ComityNews'), 'a bill with no summary credits none, and keeps its sponsor and its links')
  if (ON_KIT) {
    check(
      (html.match(/<details[^>]*data-share-menu/g) ?? []).length === 1 && /<header class="bill-top[\s\S]*?data-share-menu[\s\S]*?<\/header>/.test(html) && /<article class="bill-page"[^>]*>/.test(html) && !/<article class="bill-page"[^>]*data-side/.test(html),
      'the Share control is in the same place on a bill with no position and no module, and that page is the one-column page',
    )
  }
  if (ON_KIT && chrome) await checkBillShare(origin, chrome, supported.slug, bare.slug)

  for (const path of ['/bills/88-hb-999', '/bills/Not_A_Slug']) {
    res = await get(origin, path)
    html = await read(res)
    check(res.status === 404 && html.includes('Page not found'), `${path} (no published bill has the slug) is the 404 (got ${res.status})`)
  }

  // A page of one bill: the pager goes on to the next and back to the first.
  await control('/__bills?page=1')
  await republish()
  res = await get(origin, '/bills')
  html = await read(res)
  const more = /<a href="(\/bills\?cursor=[^"]+)" rel="next"[^>]*>More bills<\/a>/.exec(html)?.[1]
  check(!!more && html.includes(`/bills/${supported.slug}`) && !html.includes(`/bills/${bare.slug}`), `a list longer than a page shows its first page and "More bills" on to the next (${more})`)
  res = await get(origin, decode(more ?? '/bills'))
  html = await read(res)
  check(res.status === 200 && html.includes(`/bills/${bare.slug}`) && !html.includes(`href="/bills/${supported.slug}"`) && /<a href="\/bills"[^>]*>First page<\/a>/.test(html), 'the next page lists the bills after it and leads back with "First page"')
  check(/no-store/.test(res.headers.get('cache-control') ?? ''), "a later page is never stored: the edge cache's key leaves the bills cursor out")
  res = await get(origin, '/bills')
  html = await read(res)
  check(html.includes(`/bills/${supported.slug}`) && !html.includes(`/bills/${bare.slug}`), "and the first page is still the first page after it: the later page's render did not take its place in the cache")

  // An organization with Bills and nothing published: the list says so and is not indexed; a bill's page is the 404.
  await control('/__bills?published=none&page=25')
  await republish()
  res = await get(origin, '/bills')
  html = await read(res)
  check(
    res.status === 200 && /has not published any bills yet/.test(plain(main(html))) && /<meta name="robots" content="noindex"/.test(html) && !/\/bills\/88-/.test(main(html)),
    `with Bills and nothing published /bills says so, lists nothing and is not indexed (got ${res.status})`,
  )
  res = await get(origin, `/bills/${supported.slug}`)
  html = await read(res)
  check(res.status === 404 && html.includes('Page not found'), `and a bill's address is the 404 (got ${res.status})`)
  // An organization without Bills (the api names no legislature and lists nothing): no list at all.
  await control('/__bills?published=off')
  await republish()
  res = await get(origin, '/bills')
  html = await read(res)
  check(res.status === 404 && html.includes('Page not found') && !/has not published any bills/.test(html), `for an organization without Bills /bills is the 404, not an empty list (got ${res.status})`)
  await control('/__bills?published=all')
  await republish()
  res = await get(origin, `/bills/${supported.slug}`)
  check(res.status === 200, `published again, the bill's page is back (got ${res.status})`)
}

/**
 * Follow this bill, on the site run first-party (startFirstPartyWorker, its
 * Worker reading the fixture through the stand-in api): the card is on the
 * page of a bill that can be followed, under Tell your legislator, with its
 * words, its form and its honeypot, and on no other bill's page; a bill that
 * can be followed with no module has the card alone; the card names the
 * bot check's page only while the api runs a check. In Chrome (`chrome`),
 * the card's place and sizes at 1280 and 375, and what it says for each
 * answer: the site's own Worker has no follow route (BackGold's api answers
 * it in front of a hosted site), so a real post gets the try-again line, and
 * the 400 and the 201 are answered in the page's `fetch`. Then the bot
 * check, against the fixture's stand-in for BackGold's check page
 * (challengeStubFrame): the frame's address and height, the token sent with
 * the follow, a fresh one after a refused follow, a message from anywhere
 * but the frame ignored, and a follow that goes without a token once the
 * wait is over or the check has failed.
 */
async function checkBillFollow(siteDir, fixture, chrome) {
  log('\nFollow this bill (first-party): the card on a bill that can be followed, its form, and what it says for each answer')
  const firstParty = await startFirstPartyWorker(siteDir, fixture, 'follow')
  const origin = firstParty.origin
  try {
    const control = (path) => fetch(`${fixture.origin}${path}`, { method: 'POST' })
    const republish = async () => {
      const version = fixture.bump(fixture.state.headline)
      const hook = await signedWebhook(origin, version, WEBHOOK_SECRET)
      if (hook.status !== 204) throw new Error(`the webhook for content version ${version} answered ${hook.status}`)
    }
    const read = async (res) => (await res.text()).replace(/ data-astro-cid-[a-z0-9]+(="[^"]*")?/g, '')
    const main = (html) => /<main\b[\s\S]*?<\/main>/.exec(html)?.[0] ?? ''
    const cardOf = (html) => /<section[^>]*data-bill-follow[\s\S]*?<\/section>/.exec(main(html))?.[0] ?? ''
    const supported = fixture.data.bills.list.bills.find((b) => b.stance === 'support')
    const bare = fixture.data.bills.list.bills.find((b) => b.stance === null)
    const full = fixture.data.bills.bySlug[supported.slug].bill
    const post = `/api/public/bills/${full.follow.org_id}/follow`

    let res = await get(origin, `/bills/${supported.slug}`)
    let html = await read(res)
    let card = cardOf(html)
    check(
      res.status === 200 && card !== '' && (main(html).match(/data-bill-follow(=""|\s|>)/g) ?? []).length === 1 && card.includes(`data-post="${post}"`) && card.includes(`data-slug="${supported.slug}"`),
      `first-party, a bill that can be followed has one Follow card, which posts to ${post} on the site's own host and names the bill by its slug (got ${res.status})`,
    )
    check(
      /<h2[^>]*>Follow this bill<\/h2>/.test(card) && plain(card).includes('We email you when it moves. Unsubscribe in one click.') && !/[!\u2014]/.test(plain(card)),
      'it is headed "Follow this bill" and says "We email you when it moves. Unsubscribe in one click."',
    )
    const form = /<form\b[^>]*>/.exec(card)?.[0] ?? ''
    const email = /<input[^>]*name="email"[^>]*>/.exec(card)?.[0] ?? ''
    check(/\bmethod="post"/.test(form) && !/\baction=/.test(form), 'its form posts and names no action, so without script the address never lands in a query string')
    check(
      /\btype="email"/.test(email) && /\brequired\b/.test(email) && /\bautocomplete="email"/.test(email) && new RegExp(`<label[^>]*for="${/\bid="([^"]+)"/.exec(email)?.[1]}"[^>]*>\\s*Email address\\s*</label>`).test(card),
      'the email field is a required email input with its own label, "Email address"',
    )
    check(/<button[^>]*type="submit"[^>]*>\s*Follow\s*<\/button>/.test(card) && /<p[^>]*aria-live="polite"[^>]*>\s*<\/p>/.test(card), 'it has a Follow button and an empty status line a screen reader hears as it changes')
    check(/<div[^>]*aria-hidden="true"[^>]*>(?:(?!<\/div>)[\s\S])*<input[^>]*name="website"[^>]*tabindex="-1"/.test(card), 'the honeypot field, "website", is hidden from assistive tech and out of the tab order')
    check(main(html).indexOf('Tell your legislator') > -1 && main(html).indexOf('Tell your legislator') < main(html).indexOf('data-bill-follow'), 'the card comes after Tell your legislator')
    if (ON_KIT) {
      const side = /<div class="bill-col bill-side"[^>]*>[\s\S]*$/.exec(main(html))?.[0] ?? ''
      check(/<article class="bill-page"[^>]*data-side/.test(html) && side.indexOf('data-module="Advocacy"') > -1 && side.indexOf('data-module="Advocacy"') < side.indexOf('data-bill-follow'), 'on the kit it is in the side column, under the module card')
    }

    res = await get(origin, `/bills/${bare.slug}`)
    html = await read(res)
    check(res.status === 200 && cardOf(html) === '' && !plain(main(html)).includes('Follow this bill'), 'a bill that cannot be followed has no card')
    if (ON_KIT) check(!/<article class="bill-page"[^>]*data-side/.test(html), 'and, with no module either, the kit keeps it the one-column page')

    await control('/__bills?follow=every')
    await republish()
    res = await get(origin, `/bills/${bare.slug}`)
    html = await read(res)
    card = cardOf(html)
    check(res.status === 200 && card.includes(`data-post="${post}"`) && card.includes(`data-slug="${bare.slug}"`) && !plain(main(html)).includes('Tell your legislator'), 'a bill that can be followed and has no module has the card, and no Tell your legislator')
    if (ON_KIT) check(/<article class="bill-page"[^>]*data-side/.test(html) && /<div class="bill-col bill-side"[^>]*>\s*<section[^>]*data-bill-follow/.test(html), 'on the kit that page is two columns, the card alone in the side column')

    // With script off the form posts to the page itself: the site answers, and nothing reads the address.
    res = await get(origin, `/bills/${supported.slug}`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: origin }, body: 'email=pat%40example.com&website=' })
    const posted = await res.text()
    check(res.status < 500 && !posted.includes('pat@example.com') && !(res.headers.get('location') ?? '').includes('pat'), `posted without script, the page answers ${res.status} and repeats the address nowhere`)

    // The bot check, in the page: none named while the api runs none, its page's address while it runs one.
    res = await get(origin, `/bills/${supported.slug}`)
    card = cardOf(await read(res))
    check(!/\bdata-challenge=/.test(card) && /<div[^>]*data-bill-follow-gate[^>]*>\s*<\/div>/.test(card), 'while the api runs no bot check the card names no check page, and its slot is empty')
    await control('/__bills?check=on')
    await republish()
    res = await get(origin, `/bills/${supported.slug}`)
    card = cardOf(await read(res))
    check(card.includes(`data-challenge="${fixture.origin}/embed/challenge"`), "while the api runs one the card names the check page's address, as the bill's answer gives it")
    await control('/__bills?check=off')
    await republish()

    if (!chrome) log('  (no Chrome: the card is not measured, and its script and the bot check are not run in a browser)')

    if (chrome) {
      if (SHOTS) mkdirSync(SHOTS, { recursive: true })
      const browser = await headlessChrome(chrome)
      const look = `(() => {
        const rect = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), bottom: Math.round(r.bottom), height: Math.round(r.height) } }
        const card = document.querySelector('[data-bill-follow]')
        return {
          card: rect(card),
          input: rect(card.querySelector('input[name="email"]')),
          button: rect(card.querySelector('button[type="submit"]')),
          honeypot: rect(card.querySelector('input[name="website"]')),
          module: rect(document.querySelector('[data-module="Advocacy"]')),
          blocks: rect(document.querySelector('.bill-col')),
          page: document.documentElement.scrollWidth,
        }
      })()`
      /** Types an address (and the honeypot), submits, and reads the card once the answer has landed. */
      const follow = (address, website = '', wait = 600) => `(async () => {
        const card = document.querySelector('[data-bill-follow]')
        const form = card.querySelector('form')
        form.querySelector('[name="email"]').value = ${JSON.stringify(address)}
        form.querySelector('[name="website"]').value = ${JSON.stringify(website)}
        window.__asked = null
        window.__submitted = performance.now()
        form.requestSubmit()
        await new Promise((r) => setTimeout(r, ${wait}))
        const status = card.querySelector('[aria-live]')
        const done = card.querySelector('[role="status"]')
        const button = card.querySelector('button[type="submit"]')
        return {
          asked: window.__asked ?? null,
          form: card.querySelector('form') !== null,
          status: status ? status.textContent : null,
          disabled: button ? button.disabled : null,
          done: done && !done.hidden ? done.textContent : null,
          focusOnDone: done !== null && document.activeElement === done,
          search: location.search,
        }
      })()`
      /** Answers the page's next posts itself, and keeps what was asked and how long after the submit. */
      const answer = (status, body) => `window.fetch = (url, init) => {
        window.__asked = { url: String(url), method: init.method, type: init.headers['Content-Type'], body: JSON.parse(init.body), after: Math.round(performance.now() - (window.__submitted ?? 0)) }
        return Promise.resolve(new Response(${JSON.stringify(JSON.stringify(body))}, { status: ${status}, headers: { 'Content-Type': 'application/json' } }))
      }`
      try {
        for (const width of [1280, 375]) {
          await browser.width(width)
          for (const scheme of ['light', 'dark']) {
            await browser.open(`${origin}/bills/${supported.slug}`, scheme)
            const at = await browser.evaluate(look)
            check(at.input.height >= 44 && at.button.height >= 44 && at.page <= width && at.honeypot.right <= 0, `at ${width} ${scheme} the field and the button are at least 44px tall, the honeypot is off the screen and the page is no wider than the screen (field ${at.input.height}, button ${at.button.height}, page ${at.page})`)
            if (ON_KIT && width === 1280) check(at.module !== null && at.card.top >= at.module.bottom && Math.abs(at.card.left - at.module.left) <= 1 && at.card.left >= at.blocks.right, `at 1280 the card sits under the module card, in the column beside the blocks (card ${JSON.stringify(at.card)}, module ${JSON.stringify(at.module)})`)
            if (ON_KIT && width === 375) check(at.card.left === at.blocks.left && at.card.top > at.blocks.bottom, `at 375 the card is under the blocks, at their width (card ${JSON.stringify(at.card)}, blocks ${JSON.stringify(at.blocks)})`)
            if (SHOTS) await browser.shot(join(SHOTS, `bill-follow-${TEMPLATE_NAME}-${width}-${scheme}.png`))
          }
        }
        await browser.width(375)
        await browser.open(`${origin}/bills/${supported.slug}`, 'light')
        browser.requested()
        let at = await browser.evaluate(follow('pat@example.com'))
        check(
          browser.requested().includes(`${origin}${post}`) && at.status === 'That did not go through. Try again in a moment.' && at.form && at.disabled === false && at.done === null,
          `a post the host does not answer says "That did not go through. Try again in a moment." and gives the button back (asked ${origin}${post}; "${at.status}")`,
        )
        await browser.evaluate(answer(400, { error: 'That address cannot receive mail', code: 'EMAIL_UNDELIVERABLE' }))
        at = await browser.evaluate(follow('pat@no-mail.example'))
        check(at.status === 'That address does not take mail. Check it and try again.' && at.form && at.disabled === false, `an address that takes no mail says so and keeps the form ("${at.status}")`)
        await browser.evaluate(answer(201, { ok: true }))
        at = await browser.evaluate(follow('  pat@example.com '))
        check(
          at.asked?.url === post && at.asked.method === 'POST' && at.asked.type === 'application/json' && JSON.stringify(at.asked.body) === JSON.stringify({ slug: supported.slug, email: 'pat@example.com' }),
          `Follow posts the bill's slug and the trimmed address as JSON to ${post}, with no token where the api runs no check (${JSON.stringify(at.asked)})`,
        )
        check(
          !at.form && at.done === 'You are following this bill. We sent a note to pat@example.com so you know it worked.' && at.focusOnDone && at.search === '',
          `a 201 takes the form away and says the address is following, with focus on that line and nothing in the query string ("${at.done}")`,
        )
        if (SHOTS) await browser.shot(join(SHOTS, `bill-follow-${TEMPLATE_NAME}-375-light-following.png`))
        await browser.open(`${origin}/bills/${supported.slug}`, 'light')
        await browser.evaluate(answer(201, { ok: true }))
        at = await browser.evaluate(follow('bot@example.com', 'https://spam.example'))
        check(at.asked?.body.website === 'https://spam.example', 'a filled honeypot is sent as `website`, for BackGold to drop')
        const gate = `(() => {
          const card = document.querySelector('[data-bill-follow]')
          const slot = card.querySelector('[data-bill-follow-gate]')
          const frame = slot ? slot.querySelector('iframe') : null
          return {
            frames: document.querySelectorAll('[data-bill-follow] iframe').length,
            src: frame ? frame.src : null,
            title: frame ? frame.title : null,
            height: frame ? Math.round(frame.getBoundingClientRect().height) : null,
            shown: slot ? slot.hasAttribute('data-turnstile-shown') : null,
            page: document.documentElement.scrollWidth,
          }
        })()`
        const settle = () => new Promise((r) => setTimeout(r, 300))
        let seen = await browser.evaluate(gate)
        check(seen.frames === 0 && fixture.state.challenges.length === 0, 'where the api runs no bot check the card frames nothing')

        // The bot check on: the fixture's stand-in page gives a token at once.
        await control('/__bills?check=on')
        await republish()
        const framed = (theme) => `${fixture.origin}/embed/challenge?action=bill_follow&theme=${theme}&origin=${encodeURIComponent(origin)}`
        await browser.open(`${origin}/bills/${supported.slug}`, 'light')
        await settle()
        seen = await browser.evaluate(gate)
        check(
          seen.frames === 1 && seen.src === framed('light') && seen.title === 'Verification' && seen.height === 0 && seen.shown === false && fixture.state.challenges.at(-1)?.ok === true,
          `where it runs one the card frames the check page with the route's action, the theme and the page's own origin, titled, at no height (${seen.src}, ${seen.height}px)`,
        )
        if (ON_KIT) {
          await browser.open(`${origin}/bills/${supported.slug}`, 'dark')
          await settle()
          seen = await browser.evaluate(gate)
          check(seen.src === framed('dark'), `on a dark page the check is asked for in its dark theme (${seen.src})`)
          await browser.open(`${origin}/bills/${supported.slug}`, 'light')
          await settle()
        }
        await browser.evaluate(answer(403, { error: 'Bot verification failed', code: 'TURNSTILE_FAILED' }))
        at = await browser.evaluate(follow('pat@example.com'))
        check(
          at.asked?.body.turnstile_token === 'fixture-token-1' && JSON.stringify(Object.keys(at.asked.body)) === JSON.stringify(['slug', 'email', 'turnstile_token']) && at.status === 'That did not go through. Try again in a moment.' && at.form && at.disabled === false,
          `a follow sends the check's token as turnstile_token, and a refused one says to try again (${JSON.stringify(at.asked?.body)})`,
        )
        await browser.evaluate(answer(201, { ok: true }))
        at = await browser.evaluate(follow('pat@example.com'))
        seen = await browser.evaluate(gate)
        check(at.asked?.body.turnstile_token === 'fixture-token-2' && !at.form && seen.frames === 0, `the next try sends a fresh token, not the one the refused follow spent, and the frame goes with the form (${JSON.stringify(at.asked?.body)})`)

        // A check that shows and is not answered: room for it, and a follow that goes without a token once the wait is over.
        await control('/__challenge?mode=click')
        await browser.open(`${origin}/bills/${supported.slug}`, 'light')
        await settle()
        seen = await browser.evaluate(gate)
        check(seen.height === 65 && seen.shown === true && seen.page <= 375, `a check that needs a click gets the height its page reports, and the page stays as wide as the screen (${seen.height}px, page ${seen.page})`)
        if (SHOTS) await browser.shot(join(SHOTS, `bill-follow-${TEMPLATE_NAME}-375-light-check-shown.png`))
        await browser.evaluate(answer(403, { error: 'Bot verification required', code: 'TURNSTILE_FAILED' }))
        await browser.evaluate(`window.postMessage({ type: 'gg:turnstile:token', token: 'forged-by-the-page' }, '*')`)
        at = await browser.evaluate(follow('pat@example.com', '', 8800))
        check(
          at.asked !== null && !('turnstile_token' in at.asked.body) && at.asked.after >= 7900 && at.asked.after < 8700 && at.status === 'That did not go through. Try again in a moment.',
          `with no token from the check (and one posted by the page itself ignored), the follow waits eight seconds and goes without one (sent after ${at.asked?.after} ms: ${JSON.stringify(at.asked?.body)})`,
        )

        // A check that failed: no wait.
        await control('/__challenge?mode=error')
        await browser.open(`${origin}/bills/${supported.slug}`, 'light')
        await settle()
        await browser.evaluate(answer(403, { error: 'Bot verification required', code: 'TURNSTILE_FAILED' }))
        at = await browser.evaluate(follow('pat@example.com'))
        check(at.asked !== null && !('turnstile_token' in at.asked.body) && at.asked.after < 500, `after a check that failed the follow goes at once, without a token (sent after ${at.asked?.after} ms)`)
        await control('/__challenge?mode=pass')
      } finally {
        await browser.close()
      }
    }

    await control('/__bills?follow=published')
    await republish()
  } finally {
    await killTree(firstParty.child)
  }
}

// ── The store (every template on the kit) ────────────────────────────────────

/** The HTML of the page's store body: from `.store-page` to the Sidebar's items under it (an area's own calls are its), else the end of <main>. */
function storeBody(html) {
  const start = html.indexOf('class="store-page')
  if (start === -1) return ''
  const ends = [html.indexOf('class="bg-area bg-area-sidebar', start), html.indexOf('</main>', start)].filter((i) => i !== -1)
  return html.slice(start, ends.length ? Math.min(...ends) : undefined)
}

async function checkStore(origin, fixture) {
  log('\nThe store: /store, a department, a listing, a collection')
  const liveReads = () => fixture.state.seen.filter((s) => s.path === '/products/live').length
  const before = liveReads()
  const checkoutUrl = 'https://secure.backgold.com/s/pine-valley/checkout'

  let res = await get(origin, '/store')
  let html = await res.text()
  let body = storeBody(html)
  check(res.status === 200 && tags(html, 'h1').length === 1, `GET /store is 200 with one <h1> (got ${res.status}, ${tags(html, 'h1').length})`)
  const cards = [...body.matchAll(/<a class="product-card" href="([^"]+)"/g)].map((m) => m[1])
  check(
    cards.length === 7 && cards.every((href) => /^\/store\/[a-z0-9-]+$/.test(href)) && cards[0] === '/store/pine-valley-tee',
    `the grid's seven cards are links to /store/<slug>, newest first (${cards.join(', ')})`,
  )
  const grid = body.slice(body.indexOf('class="product-grid"'), body.indexOf('</ul>', body.indexOf('class="product-grid"')))
  check(!/<button\b/.test(grid) && !/class="button\b/.test(grid), 'the cards carry no buttons')
  check(/data-availability="low"[\s\S]*?Only a few left/.test(body) && /data-availability="out"[\s\S]*?Sold out/.test(body), 'a card says few left and sold out on its photo, as words')
  const rail = body.slice(body.indexOf('class="store-rail"'), body.indexOf('</nav>', body.indexOf('class="store-rail"')))
  check(
    /href="\/store\/departments\/apparel"[^>]*>Apparel <span>3<\/span>/.test(rail) && /Signs <span>2<\/span>/.test(rail) && !/Posters/.test(rail) && !/href="\/store\/departments\/tees"/.test(rail),
    'the rail lists the top-level departments with their counts, the empty one left out and the one under Apparel folded',
  )
  check(/href="\/collections\/fall-drop"/.test(rail) && /href="\/collections\/under-20"/.test(rail), 'the collections are listed under the departments')
  const calls = body.match(/class="button\b/g) ?? []
  check(calls.length === 1 && /<a class="button" href="\/collections\/fall-drop">Shop Fall drop<\/a>/.test(body), `the page's one call is the collection band's (${calls.length} found)`)
  const cart = tags(html, 'a').find((t) => t.includes('data-bg-cart='))
  check(!!cart && /\bhidden\b/.test(cart) && cart.includes(`data-bg-checkout="${checkoutUrl}"`) && cart.includes('data-bg-cart="pine-valley"'), `the header's Cart link waits hidden for the store script, bound for ${checkoutUrl}`)
  check(new RegExp(`data-bg-store-api="${fixture.origin}/api/content/v1/products/live"`).test(html) && html.includes(`data-bg-store-key="${SITE_KEY}"`), "the store script asks the api's /products/live with the publishable key")
  check(html.includes('data-backgold-disclaimer'), 'the footer keeps the legal line')
  check(
    (body.match(/class="store-contribution"/g) ?? []).length === 1 && /<\/header>\s*<p class="store-contribution">A purchase is a political contribution to [^<]+\.<\/p>/.test(body),
    'a shop with a listing that counts says so once, under its opening',
  )
  const digital = storeBody(await (await get(origin, '/store/departments/digital')).text())
  check(digital.includes('county-handbook') && !/store-contribution|political contribution/.test(digital), 'a shelf where no listing counts carries no contribution sentence')

  res = await get(origin, '/store/departments/apparel')
  html = await res.text()
  body = storeBody(html)
  const apparel = [...body.matchAll(/<a class="product-card" href="([^"]+)"/g)].map((m) => m[1])
  check(
    res.status === 200 && /<h1>Apparel<\/h1>/.test(html) && apparel.join() === '/store/pine-valley-tee,/store/knit-beanie,/store/chapter-cap',
    `a department's shelf is that department and everything under it (${res.status}, ${apparel.join(', ')})`,
  )
  check(/href="\/store\/departments\/tees"/.test(body) && !/class="button\b/.test(body), 'it opens the departments under it in the rail, and has no band')

  // The filter panel: Apparel's facets under the rail, each value a link that
  // toggles it in the page's ?attr= filters.
  check(!/store-filters/.test(storeBody(await (await get(origin, '/store')).text())), "the shop's root draws no filter panel")
  const panel = (page) => {
    const at = page.indexOf('class="store-filters"')
    return at === -1 ? '' : page.slice(at, page.indexOf('</nav>', at))
  }
  const cardsOf = (page) => [...page.matchAll(/<a class="product-card" href="([^"]+)"/g)].map((m) => m[1])
  const A = '/store/departments/apparel'
  let filters = panel(body)
  check(
    /<p class="store-rail-head" id="store-filter-fit">Fit<\/p>/.test(filters) &&
      /<p class="store-rail-head" id="store-filter-union">Union printed<\/p>/.test(filters) &&
      filters.indexOf('>Fit<') < filters.indexOf('>Union printed<') &&
      body.indexOf('>Collections<') < body.indexOf('class="store-filters"'),
    "a department's page draws a group per facet, headed like the rail's lists, under Departments and Collections",
  )
  check(
    filters.includes(`<a href="${A}?attr=fit:Unisex" rel="nofollow">Unisex <span>2</span></a>`) &&
      filters.includes(`<a href="${A}?attr=fit:Fitted" rel="nofollow">Fitted <span>1</span></a>`) &&
      filters.includes(`<a href="${A}?attr=union:true" rel="nofollow">Yes <span>2</span></a>`) &&
      filters.includes(`<a href="${A}?attr=union:false" rel="nofollow">No <span>1</span></a>`) &&
      !/aria-current/.test(filters) &&
      !/Clear filters/.test(filters),
    `each value links to the page with it chosen, its count beside it, a boolean read Yes and No, nothing chosen and no Clear filters (${filters.replace(/\s+/g, ' ').slice(0, 400)})`,
  )
  check((res.headers.get('x-backgold-reads-query') ?? '').split(',').includes('attr') && !/no-store/.test(res.headers.get('cache-control') ?? ''), "the bare department page names attr as a query it reads, and may be stored")
  res = await get(origin, `${A}?attr=fit:Unisex&attr=union:true`)
  html = await res.text()
  body = storeBody(html)
  filters = panel(body)
  check(res.status === 200 && cardsOf(body).join() === '/store/pine-valley-tee,/store/chapter-cap', `the filters reach GET /products: unisex and union printed is the tee and the cap (${res.status}, ${cardsOf(body).join(', ')})`)
  check(
    filters.includes(`<a href="${A}?attr=union:true" rel="nofollow" aria-current="true">Unisex <span>2</span></a>`) &&
      filters.includes(`<a href="${A}?attr=fit:Unisex" rel="nofollow" aria-current="true">Yes <span>2</span></a>`) &&
      !/>Fitted </.test(filters),
    `a chosen value is current and its link drops it, keeping the other; a value nothing matches under the other filter is left out (${filters.replace(/\s+/g, ' ').slice(0, 400)})`,
  )
  check(/^class="store-filters">\s*<p class="store-filters-clear"><a class="text-link" href="\/store\/departments\/apparel">Clear filters<\/a><\/p>/.test(filters), 'Clear filters heads the panel, back to the bare department')
  check(/no-store/.test(res.headers.get('cache-control') ?? '') && res.headers.get('x-backgold-cache') !== 'HIT', 'a filtered page is never served from or into the edge cache')
  res = await get(origin, `${A}?attr=fit:Fitted&attr=union:true`)
  html = await res.text()
  body = storeBody(html)
  filters = panel(body)
  check(
    res.status === 200 &&
      cardsOf(body).length === 0 &&
      /<p class="empty">Nothing in Apparel matches the filters\. <a class="text-link store-empty-clear" href="\/store\/departments\/apparel">Clear filters<\/a><\/p>/.test(body),
    `a filtered page with nothing in it names the filters and offers Clear filters (${res.status})`,
  )
  check(filters.includes(`<a href="${A}?attr=union:true" rel="nofollow" aria-current="true">Fitted <span>0</span></a>`), 'a chosen value the api no longer lists stays in its group at 0, so it can be turned off')
  const seenBefore = fixture.state.seen.length
  res = await get(origin, `${A}?attr=Not%20A%20Key:x&attr=fit:Unisex&attr=nocolon`)
  html = await res.text()
  body = storeBody(html)
  const asked = fixture.state.seen.slice(seenBefore).filter((r) => r.path === '/products').map((r) => new URLSearchParams(r.search).getAll('attr').join('&'))
  check(res.status === 200 && cardsOf(body).join() === '/store/pine-valley-tee,/store/chapter-cap' && asked.every((a) => a === 'fit:Unisex'), `a malformed ?attr= is dropped and the rest still filter (${res.status}, asked ${asked.join(' | ')})`)
  const cursor = Buffer.from('2026-10-01T00:00:00.000Z|1').toString('base64url')
  body = storeBody(await (await get(origin, `${A}?attr=fit:Unisex&cursor=${cursor}`)).text())
  check(cardsOf(body).join() === '/store/chapter-cap' && body.includes(`<a class="text-link" href="${A}?attr=fit:Unisex">Back to the first page</a>`), 'a later page keeps the filters, and its first-page link carries them')
  res = await get(origin, '/store/departments/posters')
  await res.text()
  check(res.status === 404, `a department with nothing on the site is a 404 (got ${res.status})`)

  res = await get(origin, '/store/pine-valley-tee')
  html = await res.text()
  body = storeBody(html)
  check(res.status === 200 && tags(html, 'h1').length === 1 && /<h1>Pine Valley tee<\/h1>/.test(html), `a listing's page is 200 with its name as the one <h1> (got ${res.status})`)
  const product = jsonLdBlocks(html).map((b) => JSON.parse(b)).flat().find((o) => o['@type'] === 'Product')
  check(
    !!product &&
      product.url === `${origin}/store/pine-valley-tee` &&
      product.offers.length === 3 &&
      product.offers.every((o) => o['@type'] === 'Offer' && o.price === '25.00' && o.priceCurrency === 'USD') &&
      product.offers[2].availability === 'https://schema.org/LimitedAvailability' &&
      product.offers[2].gtin12 === '012345678905',
    `the HTML carries Product JSON-LD with an Offer per item, price and availability from the build (${JSON.stringify(product)?.slice(0, 200)})`,
  )
  check(/data-bg-island/.test(body) && /data-bg-price>\$25</.test(body) && /As of the last build, /.test(body), 'the island as built shows the price and when the build read it')
  check(/<p class="kicker product-maker">Fenwick Print Co\.<\/p>\s*<h1>/.test(body) && product?.brand?.name === 'Fenwick Print Co.', "the maker is the eyebrow over the title and the JSON-LD's brand")
  check(/<p class="island-ship">Ships to you<\/p>/.test(body), 'where the order goes is one line under the word')
  check(/<p class="island-contribution" data-bg-contribution>A purchase is a political contribution to [^<]+\.<\/p>\s*<a class="button island-fallback"/.test(body), 'a listing that counts as a contribution says so right above Add to cart')
  check(/<a class="button island-fallback" href="https:\/\/secure\.backgold\.com\/s\/pine-valley\/pine-valley-tee" data-bg-fallback>Add to cart<\/a>/.test(body), "with scripts off, Add to cart is the listing's page on BackGold")
  check((body.match(/class="button\b(?! button-quiet)/g) ?? []).length === 2 && /<form class="island-form" data-bg-form hidden/.test(body), 'the page has one call: the fallback link, or the form that replaces it (hidden until the script runs)')
  check(!/Engraving|Gift message/.test(html), 'no question is in the static HTML')
  check(
    /<th scope="row">Fabric<\/th><td>100% cotton<\/td>/.test(body) && /<th scope="row">Colors<\/th><td>Navy, Gold<\/td>/.test(body) && /<th scope="row">Union printed<\/th><td>Yes<\/td>/.test(body) && !/Care/.test(body),
    "the details table is the department's attributes in order, a blank one left out",
  )
  check(/From <a href="\/collections\/fall-drop">Fall drop<\/a>/.test(body) && /href="\/store\/knit-beanie"/.test(body) && /href="\/store\/yard-sign"/.test(body), 'related listings are under the collection they share')
  check(/href="\/store\/departments\/apparel">Apparel<\/a>/.test(body), "the breadcrumb runs through the listing's departments")
  for (const [slug, line] of [['yard-sign', 'Pick up at the store'], ['knit-beanie', 'Ships to a licensed dealer you name at checkout']]) {
    const page = storeBody(await (await get(origin, `/store/${slug}`)).text())
    check(page.includes(`<p class="island-ship">${line}</p>`), `${slug}: "${line}"`)
  }
  const pin = storeBody(await (await get(origin, '/store/torch-pin')).text())
  check(/<span>Gifts<\/span>/.test(pin) && !/departments\/gifts/.test(pin), 'a department whose storefront page is off is named in the breadcrumb without a link')
  const book = storeBody(await (await get(origin, '/store/county-handbook')).text())
  check(!/island-ship|island-contribution|political contribution/.test(book), 'a download ships nothing and, not a contribution, carries no contribution sentence')
  res = await get(origin, '/store/no-such-listing')
  await res.text()
  check(res.status === 404, `an unknown listing is a 404 (got ${res.status})`)

  res = await get(origin, '/collections/fall-drop')
  html = await res.text()
  body = storeBody(html)
  const members = [...body.matchAll(/<a class="product-card" href="([^"]+)"/g)].map((m) => m[1])
  check(res.status === 200 && /<h1>Fall drop<\/h1>/.test(html) && /Collection · 3 items/.test(body), `a collection's page is 200 with its title as the <h1> (got ${res.status})`)
  check(members.join() === '/store/knit-beanie,/store/pine-valley-tee,/store/yard-sign', `its grid is in the collection's order (${members.join(', ')})`)
  check((body.match(/class="button\b/g) ?? []).length === 1 && /<a class="button" href="\/store">See everything in the store<\/a>/.test(body), 'then one call, back to the store')
  check(/<strong>Choose it at checkout\.<\/strong>/.test(body), "the collection's body is drawn from its markdown")
  res = await get(origin, '/collections/no-such-collection')
  await res.text()
  check(res.status === 404, `an unknown collection is a 404 (got ${res.status})`)

  check(liveReads() === before, 'rendering the store reads no live price on the server')
}

/**
 * The cart in a browser (--template party and --template candidate, which
 * have Chrome): on /store, the Cart link's address carries the site's lines
 * in its fragment as they change, and following it (a click, or a middle
 * click for a new tab) forgets them here in the same click. A listener after
 * the store's own keeps the link from leaving the page.
 */
async function checkStoreCart(origin, chrome) {
  log('\nThe store cart in a browser: the hand-over carries the lines and forgets them here')
  const checkoutUrl = 'https://secure.backgold.com/s/pine-valley/checkout'
  const line = { variant_id: 'itm_pin', product_slug: 'torch-pin', product_name: 'Engraved torch pin', variant_name: 'Enamel pin', unit_price_cents: 1000, quantity: 2, photo_url: null, needs_shipping: true }
  const linesOf = (href) => {
    const at = href.indexOf('#cart=')
    return at === -1 ? null : JSON.parse(Buffer.from(href.slice(at + 6), 'base64url').toString('utf8'))
  }
  const browser = await headlessChrome(chrome)
  try {
    await browser.open(`${origin}/store`, 'light')
    const seen = await browser.evaluate(`(async () => {
      const key = 'gg-cart:pine-valley'
      const link = document.querySelector('[data-bg-cart]')
      const tick = () => new Promise((done) => setTimeout(done, 50))
      window.addEventListener('click', (e) => e.preventDefault())
      window.addEventListener('auxclick', (e) => e.preventDefault())
      const fill = () => {
        localStorage.setItem(key, JSON.stringify([${JSON.stringify(line)}]))
        document.dispatchEvent(new CustomEvent('bg-cart'))
      }
      const empty = { href: link.getAttribute('href'), hidden: link.hidden }
      fill()
      const filled = { href: link.getAttribute('href'), hidden: link.hidden, count: link.querySelector('[data-bg-cart-count]').textContent }
      link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }))
      const clicked = { href: link.getAttribute('href'), kept: localStorage.getItem(key) }
      await tick()
      const after = { href: link.getAttribute('href'), hidden: link.hidden }
      fill()
      const middleHref = link.getAttribute('href')
      link.dispatchEvent(new MouseEvent('auxclick', { bubbles: true, cancelable: true, button: 1 }))
      const middleKept = localStorage.getItem(key)
      await tick()
      return { empty, filled, clicked, after, middleHref, middleKept, middleHidden: link.hidden }
    })()`)
    check(seen.empty.href === checkoutUrl && seen.empty.hidden, `with nothing in the cart, the link is hidden and goes to the checkout as it stands (${seen.empty.href})`)
    check(
      seen.filled.href.startsWith(`${checkoutUrl}#cart=`) && JSON.stringify(linesOf(seen.filled.href)) === JSON.stringify([line]) && !seen.filled.hidden && seen.filled.count === '2',
      "with a line in the cart, the link shows its count and its address already carries the line, so a new tab gets it",
    )
    check(seen.clicked.href === seen.filled.href && seen.clicked.kept === null, 'a click hands the lines over and forgets the cart here in the same click')
    check(seen.after.href === checkoutUrl && seen.after.hidden, 'then the count is redrawn: the link hides and goes back to the bare checkout')
    check(JSON.stringify(linesOf(seen.middleHref)) === JSON.stringify([line]) && seen.middleKept === null && seen.middleHidden, 'a middle click (a new tab) hands over and forgets the same way')
  } finally {
    await browser.close()
  }
}

// ── A convention's page (every template on the kit) ──────────────────────────

/**
 * The candidate forum is a convention: the fixture answers its convention
 * read (GET /events/candidate-forum/convention) with the contract's example,
 * so the kit draws /events/candidate-forum as a convention's page, with its
 * registration at /register and its whole program at /program; every other
 * event keeps its RSVP page. Each convention address is never stored, so the
 * phase moved by the fixture's /__convention shows on the next read. On the
 * party template the page is also read in Chrome at 1440 and 375, light and
 * dark: nothing wider than the screen, and the hero's button and price line
 * at AA on the hero's ground.
 */
async function checkConvention(origin, fixture, chrome) {
  log("\nA convention's page (/events/candidate-forum)")
  const path = '/events/candidate-forum'
  const main = (html) => /<main\b[\s\S]*<\/main>/.exec(html)?.[0] ?? ''
  const reads = () => fixture.state.seen.filter((s) => s.path === `${path}/convention`).length
  const before = reads()
  let res = await get(origin, path)
  let html = await res.text()
  check(res.status === 200 && /no-store/.test(res.headers.get('cache-control') ?? ''), `${path} answers 200 and is never stored (got ${res.status}, Cache-Control: ${res.headers.get('cache-control')})`)
  check(reads() > before, `it read GET ${path}/convention`)
  check(
    tags(html, 'h1').length === 1 && plain(/<h1\b[^>]*>([\s\S]*?)<\/h1>/.exec(html)?.[1] ?? '') === 'Harlow County candidate forum',
    "the event's title is the page's one <h1>",
  )
  const text = plain(main(html))
  check(text.includes('Dinner seat') && text.includes('Host committee'), 'it names both packages')
  check(text.includes('$75 · Early price until Sep 30'), `it prints the price line: the lowest package on sale and the open window's last day (${/\$75[^$]{0,40}/.exec(text)?.[0]})`)
  check(html.includes(`href="${path}/register?package=ett_7c2"`), "the package on sale has Choose, to the registration naming it")
  const coded = /<th\b[^>]*data-package="ett_7c3"[^>]*>([\s\S]*?)<\/th>/.exec(html)?.[1] ?? ''
  check(coded !== '' && plain(coded).includes('Sold by access code') && !plain(coded).includes('$') && !coded.includes('package=ett_7c3'), 'the package sold by code shows "Sold by access code", no price and no Choose')
  check(text.includes('Reception with the candidates') && html.includes(`href="${path}/program"`), 'it draws the program as a teaser, with the whole program at /program')
  check(text.includes('Rail Street Hardware'), 'it thanks the sponsors')
  check(!html.includes('/embed/e/pine-valley/candidate-forum'), "and draws no frame of the event's own: the registration has its own address")

  res = await get(origin, `${path}/register?package=ett_7c2`)
  html = await res.text()
  check(res.status === 200 && /no-store/.test(res.headers.get('cache-control') ?? ''), `${path}/register answers 200 and is never stored (got ${res.status})`)
  check(/<meta name="robots" content="noindex"/.test(html), 'the registration is never indexed')
  check(
    /<iframe[^>]*data-bg-embed[^>]*src="https:\/\/secure\.backgold\.com\/embed\/e\/pine-valley\/candidate-forum\?/.test(html) && plain(main(html)).includes('Dinner seat'),
    "it draws BackGold's registration frame, under the chosen package's name",
  )
  res = await get(origin, `${path}/program`)
  html = await res.text()
  check(res.status === 200 && /no-store/.test(res.headers.get('cache-control') ?? '') && plain(main(html)).includes('Dinner and the candidates’ speeches'), `${path}/program answers 200 with the whole program (got ${res.status})`)

  res = await get(origin, '/events/gotv-dinner')
  html = await res.text()
  check(
    res.status === 200 && !html.includes('data-phase=') && /<iframe[^>]*data-bg-embed[^>]*src="https:\/\/secure\.backgold\.com\/embed\/e\/pine-valley\/gotv-dinner/.test(html),
    "an event with no convention keeps its RSVP page and frame",
  )
  for (const sub of ['/events/gotv-dinner/register', '/events/gotv-dinner/program', '/events/no-such-event/register']) {
    res = await get(origin, sub)
    await res.text()
    check(res.status === 404, `${sub} is a 404: only a convention has the address (got ${res.status})`)
  }

  const phase = (name) => fetch(`${fixture.origin}/__convention?phase=${name}`, { method: 'POST' })
  try {
    await phase('after')
    html = await (await get(origin, path)).text()
    check(!plain(main(html)).includes('$') && plain(main(html)).includes('This convention has ended.') && !html.includes(`${path}/register`), 'once the convention is over the page says so, prints no price and offers no registration')
    await phase('announced')
    html = await (await get(origin, path)).text()
    check(plain(main(html)).includes('Registration opens August 1, 2026') && !html.includes(`href="${path}/register`), 'while it is announced the page says when registration opens and offers no registration')
  } finally {
    await phase('on_sale')
  }

  if (!chrome) return
  const browser = await headlessChrome(chrome)
  try {
    for (const width of [1440, 375]) {
      await browser.width(width)
      for (const scheme of ['light', 'dark']) {
        await browser.open(`${origin}${path}`, scheme)
        const look = await browser.evaluate(`(${conventionLook})()`)
        check(look.wide <= look.screen, `at ${width} ${scheme}, nothing is wider than the screen (${look.wide} in ${look.screen})`)
        check(look.button >= 4.5 && look.price >= 4.5, `at ${width} ${scheme}, the hero's Register (${look.button.toFixed(2)}:1) and its price line (${look.price.toFixed(2)}:1) read at AA`)
      }
    }
  } finally {
    await browser.close()
  }
}

/** In the page: how wide it is against the screen, and the contrast of the hero's Register on its fill and of the price line on the hero's ground. */
async function conventionLook() {
  await document.fonts.ready
  const channels = (value) => {
    const m = /^rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)$/.exec(value)
    return m ? { rgb: [m[1], m[2], m[3]].map(Number), alpha: m[4] === undefined ? 1 : Number(m[4]) } : null
  }
  const luminance = (rgb) => {
    const [r, g, b] = rgb.map((c) => (c / 255 <= 0.03928 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  /** The first opaque ground behind `el`. */
  const ground = (el) => {
    for (let node = el; node; node = node.parentElement) {
      const c = channels(getComputedStyle(node).backgroundColor)
      if (c && c.alpha === 1) return c.rgb
    }
    return [255, 255, 255]
  }
  const ratio = (el) => {
    if (!el) return 0
    const [hi, lo] = [luminance(channels(getComputedStyle(el).color).rgb), luminance(ground(el))].sort((a, b) => b - a)
    return (hi + 0.05) / (lo + 0.05)
  }
  return {
    wide: document.documentElement.scrollWidth,
    screen: document.documentElement.clientWidth,
    button: ratio(document.querySelector('.cv-hero .button')),
    price: ratio(document.querySelector('.cv-hero .cv-price-line')),
  }
}

// ── A convention site (every template on the kit) ────────────────────────────

/**
 * The same site bound to the candidate forum (`site.event`, the fixture's
 * /__site-event, with no home page of its own as a convention site has
 * none): `/` is the convention's home, `/packages`, `/program`, `/speakers`,
 * `/sponsors` and `/register` its pages, the event's own addresses redirect
 * there, and the header leads with the convention's pages and Register. Bound
 * to an event with no public page, `/` is the holding page; bound to a
 * county convention with one package and nothing else (board V9), only Home
 * and Register exist. Unbound again, the site is what it was, byte for byte.
 * On the party template the home is also read in Chrome at 1440 and 375,
 * light and dark: nothing wider than the screen, and the header's Register
 * at AA; at 1440 the header is one row, the menu's other links under More,
 * which opens and closes with the keyboard and a click outside it, and a
 * logo that does not load leaves the wordmark.
 */
async function checkConventionSite(origin, fixture, chrome, examples) {
  log('\nA convention site (site.event: the candidate forum)')
  const control = (path) => fetch(`${fixture.origin}${path}`, { method: 'POST' })
  const republish = async () => {
    const version = fixture.bump(fixture.state.headline)
    const hook = await signedWebhook(origin, version, WEBHOOK_SECRET)
    if (hook.status !== 204) throw new Error(`the webhook for content version ${version} answered ${hook.status}`)
  }
  const header = (html) => /<header class="site-header"[\s\S]*?<\/header>/.exec(html)?.[0] ?? ''
  const headerLinks = (html) => [...header(html).matchAll(/<nav class="header-bar-menu"[\s\S]*?<\/nav>/g)].flatMap((m) => [...m[0].matchAll(/<a\b[^>]*href="([^"]+)"/g)].map((a) => a[1]))
  const registerButton = (html) => /<a class="button button-small header-button" href="\/register"/.test(header(html))
  const PAGES = ['/packages', '/program', '/speakers', '/sponsors']

  let res = await get(origin, '/')
  const unbound = await res.text()
  res = await get(origin, '/packages')
  await res.text()
  check(res.status === 404, `unbound, /packages is a 404 (got ${res.status})`)

  // Two pages the organization wrote, linked from its header menu: the home's "Before you go".
  const unwrite = withWrittenPages(fixture, examples, [
    { slug: 'hotel-and-travel', title: 'Hotel and travel', description: 'The room block and the airport.' },
    { slug: 'questions', title: 'Questions', description: null },
  ])
  const packageId = fixture.data.events.conventions['candidate-forum'].convention.offer.packages[0].id
  try {
    await control('/__site-event?slug=candidate-forum')
    await republish()
    res = await get(origin, '/')
    let html = await res.text()
    check(res.status === 200 && /no-store/.test(res.headers.get('cache-control') ?? ''), `/ is the convention's home, never stored (got ${res.status}, ${res.headers.get('cache-control')})`)
    check(
      tags(html, 'h1').length === 1 && plain(/<h1\b[^>]*>([\s\S]*?)<\/h1>/.exec(html)?.[1] ?? '') === 'Harlow County candidate forum' && /<title>Harlow County candidate forum<\/title>/.test(html),
      "its one <h1> and its <title> are the event's title",
    )
    check(registerButton(html), "the header's button is Register, to /register")
    const links = headerLinks(html)
    check(PAGES.every((p) => links.includes(p)) && links.indexOf('/packages') < links.findIndex((h) => !PAGES.includes(h)), `the header leads with the convention's pages, then the site's menu (${links.join(' ')})`)
    const body = /<main\b[\s\S]*<\/main>/.exec(html)?.[0] ?? ''
    check(/href="\/packages"[^>]*>Compare all packages/.test(body) && body.includes('href="/program"') && body.includes('href="/sponsors"'), "the home's sections lead to the site's own pages (Compare all packages, the whole program, the sponsors)")
    check(!/class="donate-strip|class="closing-call/.test(html), "the organization's other calls are not drawn")
    check(
      /class="brand-rest"[^>]*>Pine Valley for Liberty</.test(header(html)) && /class="footer-copyright"[^>]*>© \d{4} Pine Valley for Liberty</.test(html),
      "the site is named for the convention, but its wordmark's line and its copyright name the organization",
    )
    check(/<p class="kicker"[^>]*>Harlow County candidate forum<\/p>\s*<h2 id="cv-closing-heading"[^>]*>Register<\/h2>/.test(html), 'the closing band is Register, under the convention\'s title')
    const bar = /<nav class="header-bar-menu"[\s\S]*?<\/nav>/.exec(header(html))?.[0] ?? ''
    const inRow = [...bar.matchAll(/<li\b[^>]*data-more-item="(\d+)"[^>]*hidden/g)].length
    const more = /<li class="menu-group menu-more" data-menu-more>\s*<details name="site-header-menu"[^>]*>\s*<summary>More<\/summary>([\s\S]*?)<\/details>/.exec(bar)?.[1] ?? ''
    const underMore = [...more.matchAll(/<li data-more-item="\d+"/g)].length
    check(
      inRow > 0 && inRow === underMore && more.includes('href="/hotel-and-travel"') && PAGES.every((p) => !more.includes(`href="${p}"`)),
      `the header's bar keeps the convention's pages in its row and offers the menu's ${underMore} other links under More, a <details>, each also in the row, hidden until it fits`,
    )
    check(/<p class="footer-host"[^>]*>Harlow County candidate forum is hosted by Pine Valley for Liberty\.<\/p>/.test(html), 'the footer names the organization as the convention\'s host, as text while `/site` has no `org_url`')
    const sponsorCall = (page) => /<p class="sponsor-call"[^>]*>\s*<a class="button button-quiet" href="([^"]+)"[^>]*>Become a sponsor<\/a>/.exec(page)?.[1] ?? null
    const purchaseUrl = fixture.data.events.conventions['candidate-forum'].convention.sponsors.purchase_url
    check(sponsorCall(html) === purchaseUrl && /href="\/sponsors"[^>]*>Every sponsor</.test(html), `the home's sponsors strip links Every sponsor to /sponsors and its quiet Become a sponsor to the read's purchase_url (${sponsorCall(html)})`)
    check(!/class="speaker-bio"/.test(html), "the home's speakers strip draws no bio")
    check(/<p class="cv-crumbs"[^>]*>Pine Valley for Liberty<\/p>/.test(html), "the hero's eyebrow is the organization's name")
    const written = /<section class="bg-section bg-band-plain bg-bleed-full cv-written"[\s\S]*?<\/section>/.exec(html)?.[0] ?? ''
    check(
      />Before you go<\/h2>/.test(written) && /<a href="\/hotel-and-travel"[^>]*>Hotel and travel<\/a><\/h3>\s*<p class="card-summary"[^>]*>The room block and the airport\.<\/p>/.test(written) && /<a href="\/questions"[^>]*>Questions<\/a><\/h3>\s*<\/li>/.test(written) && !written.includes('href="/endorsements"'),
      'the home draws "Before you go", a card for each page the organization wrote (its description when it has one), never a link that is not a page',
    )
    check(/class="bg-section bg-band-tint bg-bleed-full cv-news"[\s\S]*?href="\/blog"[^>]*>All news<[\s\S]*?class="card"/.test(html), 'and the newest posts as cards, with All news')
    check(!/cv-fact-away/.test(html), 'a convention whose start has passed says nothing of how far off it is')
    const soon = new Date(Date.now() + 30 * 86_400_000 + 3_600_000).toISOString()
    fixture.data.events.fields = { 'candidate-forum': { starts_at: soon, ends_at: null } }
    await republish()
    html = await (await get(origin, '/')).text()
    check(/<p class="cv-fact-more cv-fact-away"[^>]*>(30|31) days away<\/p>/.test(html), 'before it starts, the facts say how far off it is ("30 days away")')
    delete fixture.data.events.fields
    await republish()
    for (const [query, sent] of [[`?package=${encodeURIComponent(packageId)}`, `package=${encodeURIComponent(packageId)}`], ['?package=ett_not_this_event', null], ['', null]]) {
      html = await (await get(origin, `/register${query}`)).text()
      const frame = /<iframe[^>]*data-bg-embed[^>]*src="([^"]+)"/.exec(html)?.[1] ?? ''
      check(sent ? frame.includes(`&amp;${sent}`) || frame.includes(`?${sent}`) : !/[?&](amp;)?package=/.test(frame), `/register${query || ' with no package'}: the registration frame ${sent ? `carries ${sent}` : 'carries no package'}`)
    }
    res = await get(origin, '/events/candidate-forum.ics')
    const ics = await res.text()
    check(res.status === 200 && ics.includes(`URL:${origin}/\r\n`), `the event's calendar file names the site's home as its page`)
    res = await get(origin, '/no-such-page')
    html = await res.text()
    check(res.status === 404 && html.includes('Back to the convention') && !html.includes('Read the news'), "the 404's one way back is the convention's home")
    for (const path of [...PAGES, '/register']) {
      res = await get(origin, path)
      html = await res.text()
      check(res.status === 200 && /no-store/.test(res.headers.get('cache-control') ?? '') && tags(html, 'h1').length === 1, `${path} answers 200 with one <h1>, never stored (got ${res.status})`)
      if (path === '/sponsors') {
        check((html.match(/>Become a sponsor<\/a>/g) ?? []).length === 1 && sponsorCall(html) === purchaseUrl && /class="sponsorship-price"/.test(html), '/sponsors lists each sponsorship with its price and draws one Become a sponsor, to purchase_url')
      }
      if (path === '/speakers') {
        const bio = fixture.data.events.conventions['candidate-forum'].convention.program.speakers.find((sp) => sp.bio)?.bio ?? ''
        check(bio !== '' && /class="convention-speakers speakers-profiles"/.test(html) && html.includes(`<div class="speaker-bio"`) && html.includes(bio), '/speakers draws each bio, the speakers as profiles')
      }
    }
    check(/<meta name="robots" content="noindex"/.test(html) && /<iframe[^>]*data-bg-embed[^>]*src="https:\/\/secure\.backgold\.com\/embed\/e\/pine-valley\/candidate-forum\?/.test(html), "/register is never indexed and draws BackGold's registration frame")
    // Null: no purchase page (no call, and no "closed" while sponsorships are open), no bio (the grid), and an org_url (the host's name links there).
    const held = fixture.data.events.conventions['candidate-forum'].convention
    const heldSponsors = held.sponsors
    const heldSpeakers = held.program.speakers
    held.sponsors = { ...heldSponsors, purchase_url: null }
    held.program = { ...held.program, speakers: heldSpeakers.map((sp) => ({ ...sp, bio: null })) }
    fixture.data.orgUrl = 'https://pinevalleyliberty.org'
    await republish()
    html = await (await get(origin, '/sponsors')).text()
    check(sponsorCall(html) === null && !html.includes('Sponsorships have closed'), 'with no purchase_url, /sponsors lists the sponsorships with no call')
    html = await (await get(origin, '/')).text()
    check(sponsorCall(html) === null, "and the home's sponsors strip draws none")
    check(/<p class="footer-host"[^>]*>Harlow County candidate forum is hosted by <a href="https:\/\/pinevalleyliberty\.org"[^>]*>Pine Valley for Liberty<\/a>\.<\/p>/.test(html), "with an org_url, the footer's host line links the organization's name there")
    check(/class="brand-rest"[^>]*>Pine Valley for Liberty</.test(header(html)) && !/<a[^>]*>Pine Valley for Liberty<\/a>/.test(header(html)), "and the header's line under the wordmark stays text")
    html = await (await get(origin, '/speakers')).text()
    check(/class="convention-speakers speakers-grid"/.test(html) && !/class="speaker-bio"/.test(html), 'with no bio, /speakers is the grid')
    held.sponsors = heldSponsors
    held.program = { ...held.program, speakers: heldSpeakers }
    fixture.data.orgUrl = null
    await republish()

    // Before sales: announced with no day registration opens, every package closed, and the organization's email sign-up in the event's areas.
    await control('/__convention?shape=announced')
    await control('/__convention?signup=on')
    await republish()
    for (const path of ['/', '/packages', '/register']) {
      html = await (await get(origin, path)).text()
      const words = plain(html)
      check(
        !/registration (is )?closed|registration has closed/i.test(words) && words.includes('Registration is not open yet') && !/>Choose<\/a>/.test(html) && !/cv-left/.test(html),
        `before sales, ${path} says "Registration is not open yet", never that registration has closed, with no Choose and no places left`,
      )
    }
    html = await (await get(origin, '/')).text()
    const signupFrame = /<div id="convention-updates"[\s\S]*?<iframe[^>]*src="([^"]+)"/.exec(html)?.[1]?.replace(/&amp;/g, '&') ?? ''
    check(signupFrame.startsWith(`${fixture.origin}/embed/convention-signup/`), `before sales, Home draws the organization's sign-up under the hero, its frame BackGold's (here the fixture's, ${signupFrame.split('?')[0]})`)
    check(/<a class="button button-small header-button" href="#convention-updates"[^>]*>\s*Get updates\s*<\/a>/.test(header(html)), "and the header's one call is Get updates, to it")
    check(/<h2 id="cv-closing-heading"[^>]*>Registration is not open yet<\/h2>/.test(html) && !/>Register<\/a>/.test(html), 'the closing band says the same line, and nothing on Home is a Register call')
    const before = (fixture.state.signups ?? []).length
    const posted = await fetch(signupFrame.split('?')[0], { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'email=reader%40example.org' })
    await posted.text()
    check(posted.status === 200 && (fixture.state.signups ?? []).length === before + 1, 'and the sign-up posts to the frame it names')
    html = await (await get(origin, '/register')).text()
    check(
      !/data-bg-embed[^>]*src="https:\/\/secure\.backgold\.com\/embed\/e\//.test(html) && /<div id="convention-updates"[\s\S]*?\/embed\/convention-signup\//.test(html) && />The packages</.test(html),
      '/register before sales draws no registration frame: the line, the packages as a preview and the sign-up',
    )
    html = await (await get(origin, '/packages')).text()
    check(/href="\/#convention-updates"[^>]*>\s*Get updates/.test(header(html)), "on /packages the header's Get updates leads to Home's sign-up")
    const announced = fixture.data.events.conventions['candidate-forum'].convention
    announced.sales_open_at = new Date(Date.now() + 60 * 86_400_000).toISOString()
    html = await (await get(origin, '/packages')).text()
    check(/Registration opens [A-Z][a-z]+ \d{1,2}, \d{4}/.test(plain(html)) || /cv-word[^>]*>Opens [A-Z][a-z]{2} \d{1,2}</.test(html), 'with the day sales open, the packages say when they open')
    check(!plain(html).includes('Registration is not open yet') && (html.match(/class="cv-word"[^>]*>Opens /g) ?? []).length >= announced.offer.packages.length, 'and each package says the day, with no line for the block')
    await control('/__convention?signup=off')
    await republish()
    html = await (await get(origin, '/')).text()
    check(!html.includes('id="convention-updates"') && !/header-button/.test(header(html)), 'with no sign-up on the site, none is drawn and the header has no call')
    await control('/__convention?shape=full')
    await control('/__convention?phase=on_sale')
    await republish()
    html = await (await get(origin, '/')).text()
    check(registerButton(html) && !html.includes('id="convention-updates"') && />Choose<\/a>/.test(html), 'on sale again: Register is the call, no sign-up, and Choose is back')
    for (const [from, to] of [['/events/candidate-forum', '/'], ['/events/candidate-forum/register?package=ett_7c2', '/register?package=ett_7c2'], ['/events/candidate-forum/program', '/program']]) {
      res = await get(origin, from)
      await res.text()
      check(res.status === 302 && res.headers.get('location') === to, `${from} answers 302 to ${to}, never a 301 a browser keeps after the site is unbound (got ${res.status} ${res.headers.get('location')})`)
    }
    res = await get(origin, '/events/gotv-dinner')
    html = await res.text()
    check(res.status === 200 && html.includes('/embed/e/pine-valley/gotv-dinner'), 'another event keeps its own page')

    await checkConventionSections(origin, chrome, { control, republish, header, packageId })

    if (chrome) {
      const browser = await headlessChrome(chrome)
      try {
        for (const width of [1440, 375]) {
          await browser.width(width)
          for (const scheme of ['light', 'dark']) {
            await browser.open(`${origin}/`, scheme)
            const look = await browser.evaluate(`(${conventionSiteLook})()`)
            check(look.wide <= look.screen, `the home at ${width} ${scheme}: nothing is wider than the screen (${look.wide} in ${look.screen})`)
            check(look.button >= 4.5, `the home at ${width} ${scheme}: the header's Register reads at AA (${look.button.toFixed(2)}:1)`)
          }
        }
        await browser.width(1440)
        await browser.open(`${origin}/`, 'light')
        const row = await browser.evaluate(`(${conventionHeaderLook})()`)
        check(row.port === new URL(origin).port, `the header is read on this run's site (${row.port})`)
        check(row.oneRow, `at 1440 the header is one row (its parts span ${row.span}px of a ${row.height}px bar)`)
        check(row.every === row.total && row.total > 0, `every menu link is in the row or under More, never both (${row.every} of ${row.total}; ${row.inRow} in the row)`)
        check(row.opens && row.escape && row.outside, `More opens, closes on Escape with focus back on it, and closes on a click outside it (${JSON.stringify({ opens: row.opens, escape: row.escape, outside: row.outside })})`)
        const brandBefore = fixture.data.site.brand
        fixture.data.site.brand = { ...brandBefore, logo_url: 'https://logo.example.invalid/missing.png' }
        await republish()
        await browser.open(`${origin}/`, 'light')
        const brand = await browser.evaluate(`(() => ({ img: document.querySelectorAll('.site-header .brand img, .site-footer .brand img').length, words: [...document.querySelectorAll('.site-header .brand-name, .site-footer .brand-name')].filter((el) => el.offsetParent !== null).map((el) => el.textContent) }))()`)
        check(brand.img === 0 && brand.words.length === 2, `a logo that does not load leaves the wordmark in the header and the footer, never a broken picture (${JSON.stringify(brand)})`)
        fixture.data.site.brand = brandBefore
        await republish()
      } finally {
        await browser.close()
      }
    }

    await control('/__convention?shape=thin')
    html = await (await get(origin, '/')).text()
    const thin = headerLinks(html)
    check(registerButton(html) && !PAGES.some((p) => thin.includes(p)), `a county convention with one package and nothing else: the header has Register and none of the convention's pages (${thin.join(' ')})`)
    res = await get(origin, '/register')
    await res.text()
    const absent = []
    for (const path of PAGES) {
      const r = await get(origin, path)
      await r.text()
      absent.push(`${path} ${r.status}`)
    }
    check(res.status === 200 && absent.every((a) => a.endsWith(' 404')), `and only Home and Register exist (${absent.join(', ')})`)
    await control('/__convention?shape=full')

    await control('/__site-event?slug=no-such-event')
    await republish()
    res = await get(origin, '/')
    html = await res.text()
    check(
      res.status === 200 && plain(html).includes('This convention’s page is not open yet.') && /<meta name="robots" content="noindex"/.test(html) && !/header-button/.test(header(html)),
      'bound to an event with no public page, / is the holding page: never indexed, no call',
    )
    res = await get(origin, '/packages')
    await res.text()
    check(res.status === 404, `and the convention's other addresses are a 404 (got ${res.status})`)
  } finally {
    unwrite()
    delete fixture.data.events.fields
    await control('/__convention?signup=off')
    await control('/__convention?shape=full')
    await control('/__site-event?slug=')
    await republish()
  }
  res = await get(origin, '/')
  const after = await res.text()
  check(after === unbound, 'unbound again, / is the home page it was, byte for byte')
}

/**
 * The pages a convention site's organization made of convention sections
 * (/__convention-pages), by slug: a home of the eight default home sections
 * in another order (the program's heading its own, the speakers left out, a
 * Faq and a Locations section that shows the venue between them; with
 * `only`, neither), /program of the program in full
 * and /register of the registration frame.
 */
function conventionSectionPages(only) {
  const section = (id, type, band, variant = null, copy = {}, extra = {}) => ({ id, type, band, bleed: 'full', variant, copy, media: {}, links: [], options: {}, ...extra })
  const home = [
    section('cv-hero', 'ConventionHero', 'contrast'),
    section('cv-facts', 'ConventionFacts', 'plain'),
    section('cv-program', 'ConventionProgram', 'tint', 'teaser', { heading: 'What happens each day' }),
    ...(only
      ? []
      : [
          section('cv-faq', 'Faq', 'plain', null, { heading: 'Questions about the weekend' }, { data: { items: [{ question: 'Is parking free?', answer: 'Yes, in the north lot.' }] } }),
          section('cv-places', 'Locations', 'plain', null, { heading: 'Where to stay' }, {
            options: { showVenue: true },
            data: { source: 'locations', items: [{ name: 'Harlow Station Hotel', label: 'Headquarters hotel', location: '12 Depot Street, Harlow', note: null, href: null, linkLabel: null, lat: 39.502, lng: -105.247 }] },
          }),
        ]),
    section('cv-packages', 'ConventionPackages', 'plain', 'cards'),
    section('cv-sponsors', 'ConventionSponsors', 'tint'),
    section('cv-pages', 'ConventionPages', 'plain'),
    section('cv-register', 'ConventionRegister', 'contrast', 'band'),
  ]
  return {
    home: { url: '/', title: 'Home', sections: home },
    program: { url: '/program', title: 'Program', sections: [section('cv-program-full', 'ConventionProgram', 'tint', 'full')] },
    register: { url: '/register', title: 'Register', seoTitle: 'Sign up for the forum', sections: [section('cv-register-frame', 'ConventionRegister', 'plain', 'frame')] },
  }
}

/** One of those pages as GET /pages lists it (`summary`) and GET /pages/<slug> answers it (`response`). */
function madePage(examples, data, slug, made) {
  const id = `lp_cv_${slug}`
  const home = slug === 'home'
  const at = '2026-12-01T14:00:00.000Z'
  return {
    summary: { id, slug, title: made.title, url: made.url, is_home: home, published_at: at, updated_at: at },
    response: {
      // `meta.title` as the api answers it: the page's SEO title, else its name, never null for a named page.
      page: { ...examples.PageResponse.page, id, slug, title: made.title, url: made.url, is_home: home, meta: { title: made.seoTitle ?? made.title, description: null, image_url: null } },
      sections: made.sections,
      areas: { top_banner: [], sidebar: [], above_footer: [] },
      legal: data.legal,
    },
  }
}

/**
 * The convention site's pages as pages the organization made of convention
 * sections (packages/template-kit/src/components/sections/Convention*): a
 * home of the eight in another order, one heading changed, the speakers left
 * out and a Faq and a Locations section among them (the bound event's venue
 * its first place); /program of the program in full; /register of
 * the registration frame. Each draws the bound event live (never stored, its
 * prices and phase following the fixture's /__convention with no new content
 * version), and with the pages taken down again the three addresses are what
 * the kit drew before, byte for byte. Runs with the site bound, on sale, the
 * whole convention read; the pages are the fixture's (/__convention-pages).
 * With Chrome (the party template), the home and /register are read at 375
 * wide: nothing wider than the screen.
 */
async function checkConventionSections(origin, chrome, { control, republish, header, packageId }) {
  log('\nA convention site made of convention sections')
  const ADDRESSES = ['/', '/program', `/register?package=${encodeURIComponent(packageId)}`]
  const before = {}
  for (const path of ADDRESSES) before[path] = await (await get(origin, path)).text()
  const at = (html, type) => html.indexOf(`data-type="${type}"`)
  try {
    await control('/__convention-pages?pages=on')
    await republish()
    let res = await get(origin, '/')
    let html = await res.text()
    check(res.status === 200 && /no-store/.test(res.headers.get('cache-control') ?? ''), `/ made of convention sections answers 200, never stored (got ${res.status}, ${res.headers.get('cache-control')})`)
    const order = ['ConventionHero', 'ConventionFacts', 'ConventionProgram', 'Faq', 'ConventionPackages', 'ConventionSponsors', 'ConventionPages', 'ConventionRegister'].map((t) => at(html, t))
    check(order.every((i, n) => i > 0 && (n === 0 || i > order[n - 1])), `the sections draw in the page's order, the Faq among them (${order.join(' ')})`)
    check(
      tags(html, 'h1').length === 1 && plain(/<h1\b[^>]*>([\s\S]*?)<\/h1>/.exec(html)?.[1] ?? '') === 'Harlow County candidate forum' && !/class="page-header"/.test(html),
      "its one <h1> is the hero's, the event's title, with no page title over it",
    )
    check(
      /<title>Harlow County candidate forum<\/title>/.test(html) && !/<title>Home\b/.test(html),
      `with no SEO title of its own (the api answers its name, Home), its <title> is the event's, as the template's is (${plain(/<title>([\s\S]*?)<\/title>/.exec(html)?.[1] ?? '')})`,
    )
    check(/>What happens each day<\/h2>/.test(html) && !/Each day’s first sessions/.test(html), "the program's heading is the section's own")
    check(at(html, 'ConventionSpeakers') === -1 && !html.includes('Who is speaking'), 'the speakers, left out of the page, are not drawn')
    check(/>Questions about the weekend<\/h2>/.test(html) && html.includes('Is parking free?'), 'the ordinary section between them draws as it does anywhere')
    const places = sectionWith(html, 'Locations', 'Where to stay')
    const placeNames = [...places.matchAll(/<span class="loc-name-text"[^>]*>([^<]*)<\/span>/g)].map((m) => m[1])
    check(
      JSON.stringify(placeNames) === JSON.stringify(['Harlow Civic Hall', 'Harlow Station Hotel']) &&
        /<span class="chip chip-wash"[^>]*>Venue<\/span>/.test(places) &&
        /data-n="1"[^>]*data-lat="39\.5"[^>]*data-lng="-105\.25"/.test(places) &&
        /data-n="2"/.test(places) &&
        /<p class="loc-address"[^>]*>12 Depot Street, Harlow<\/p>/.test(places) &&
        places.includes('href="https://www.google.com/maps/dir/?api=1&amp;destination=39.5%2C-105.25"') &&
        places.includes('href="https://www.google.com/maps/dir/?api=1&amp;destination=39.502%2C-105.247"'),
      `a Locations section with showVenue draws the bound event's venue first, labeled Venue, pinned 1, with the event's directions; then its own place, pinned 2 (${placeNames.join(', ')})`,
    )
    check(/href="\/packages"[^>]*>Compare all packages/.test(html) && /href="\/program"[^>]*>The whole program/.test(html) && /href="\/sponsors"[^>]*>Every sponsor/.test(html), "the sections lead to the convention's pages")
    check(/>Before you go<\/h2>/.test(html) && html.includes('href="/hotel-and-travel"'), "the pages section draws the organization's pages")
    check(/<a class="button" href="\/register"[^>]*>Register<\/a>/.test(html) && /<h2 id="cv-closing-heading"[^>]*>Register<\/h2>/.test(html) && /data-cv-bar/.test(html), 'on sale: the hero and the closing band say Register, and the phone has its register bar')
    const price = (page) => plain(/<p class="cv-price-line"[^>]*>([\s\S]*?)<\/p>/.exec(page)?.[1] ?? '')
    check(/\$\d/.test(price(html)), `the hero prints the price line (${price(html)})`)
    check(/<a class="text-link" href="#packages"[^>]*>See the packages<\/a>/.test(html), "the hero's See the packages leads to the packages section on the page")
    await control('/__convention?phase=announced')
    html = await (await get(origin, '/')).text()
    check(
      !/<a class="button" href="\/register"/.test(html) && /Registration (opens|is not open yet)/.test(price(html)) && !/data-cv-bar/.test(html) && !/\$\d/.test(price(html)),
      `moved to announced with no new content version, the page follows at once: no Register, no price, the one line (${price(html)})`,
    )
    await control('/__convention?phase=on_sale')
    html = await (await get(origin, '/')).text()
    check(/<a class="button" href="\/register"/.test(html) && /\$\d/.test(price(html)), 'and back on sale, Register and the price again')

    res = await get(origin, '/program')
    html = await res.text()
    check(res.status === 200 && /no-store/.test(res.headers.get('cache-control') ?? '') && at(html, 'ConventionProgram') > 0, `/program made of the program in full answers 200, never stored (got ${res.status})`)
    check(
      tags(html, 'h1').length === 1 && /<h1\b[^>]*>The program, day by day<\/h1>/.test(html) && /class="kicker"[^>]*><a href="\/"[^>]*>Harlow County candidate forum<\/a>/.test(html) && /class="program-hour"/.test(html),
      "its heading is the page's one <h1>, under the convention's title linking home, every session under its hour",
    )
    check(/data-cv-bar/.test(html) && !/<meta name="robots" content="noindex"/.test(html), 'it carries the register bar and is indexed')
    check(/<title>Program · Harlow County candidate forum<\/title>/.test(html), `its <title> is Program and the event's (${plain(/<title>([\s\S]*?)<\/title>/.exec(html)?.[1] ?? '')})`)

    res = await get(origin, `/register?package=${encodeURIComponent(packageId)}`)
    html = await res.text()
    const frame = /<iframe[^>]*data-bg-embed[^>]*src="([^"]+)"/.exec(html)?.[1] ?? ''
    check(res.status === 200 && /no-store/.test(res.headers.get('cache-control') ?? '') && /<meta name="robots" content="noindex"/.test(html), `/register made of the registration frame answers 200, never stored, never indexed (got ${res.status})`)
    check(frame.includes(`package=${encodeURIComponent(packageId)}`) && /class="cv-chosen"/.test(html), `the frame carries the chosen package (${frame.split('?')[0]}), shown above it`)
    check(tags(html, 'h1').length === 1 && /<h1\b[^>]*>Register<\/h1>/.test(html) && !/data-cv-bar/.test(html), "its <h1> is Register, with no register bar beside the frame")
    check(/<title>Sign up for the forum<\/title>/.test(html), `an SEO title of the page's own is its <title> (${plain(/<title>([\s\S]*?)<\/title>/.exec(html)?.[1] ?? '')})`)
    check(header(html).includes('href="/register"'), "the header's Register is unchanged")

    if (chrome) {
      const browser = await headlessChrome(chrome)
      try {
        await browser.width(375)
        for (const path of ['/', `/register?package=${encodeURIComponent(packageId)}`]) {
          await browser.open(`${origin}${path}`, 'light')
          const look = await browser.evaluate(`(() => ({ wide: document.documentElement.scrollWidth, screen: window.innerWidth }))()`)
          check(look.wide <= look.screen, `${path} made of convention sections at 375: nothing is wider than the screen (${look.wide} in ${look.screen})`)
        }
      } finally {
        await browser.close()
      }
    }

    // A convention address whose page the event does not hold: the page made only of its section is what the address is without it, a 404.
    await control('/__convention?shape=thin')
    res = await get(origin, '/program')
    await res.text()
    check(res.status === 404 && !res.headers.has('x-backgold-page'), `with no session, /program made only of the program is a 404 naming no page, as without it (got ${res.status})`)
    await control('/__convention?shape=full')
    res = await get(origin, '/program')
    await res.text()
    check(res.status === 200 && res.headers.get('x-backgold-page') === 'lp_cv_program', `with sessions again, /program is the page, named in X-BackGold-Page (${res.headers.get('x-backgold-page')})`)

    // Bound to an event with no public page: a page made only of convention sections draws what its address draws without it.
    await control('/__convention-pages?pages=only')
    await control('/__site-event?slug=no-such-event')
    await republish()
    res = await get(origin, '/')
    html = await res.text()
    check(
      res.status === 200 && plain(html).includes('This convention’s page is not open yet.') && /<meta name="robots" content="noindex"/.test(html) && !res.headers.has('x-backgold-page'),
      'bound to an event with no public page, a home made only of convention sections is the holding page, naming no page in X-BackGold-Page',
    )
    res = await get(origin, '/program')
    await res.text()
    check(res.status === 404, `and /program made only of the program is a 404 (got ${res.status})`)
  } finally {
    await control('/__convention-pages?pages=off')
    await control('/__convention?phase=on_sale')
    await control('/__site-event?slug=candidate-forum')
    await republish()
  }
  for (const path of ADDRESSES) {
    const html = await (await get(origin, path)).text()
    check(html === before[path], `with those pages taken down, ${path} is what the kit drew before, byte for byte`)
  }
}

/** The event's areas with the organization's email sign-up Above the footer, its frame the fixture's stand-in (/embed/convention-signup/). */
function conventionSignupAreas() {
  const section = {
    id: 'SignupCapture-letter',
    type: 'SignupCapture',
    band: 'tint',
    bleed: 'full',
    variant: 'band',
    copy: { kicker: 'The party letter', heading: 'One email a week.' },
    media: {},
    links: [],
    options: {},
    embed: { iframe: 'https://api.backgold.com/embed/convention-signup/pine-valley/SignupCapture-letter', script: 'https://secure.backgold.com/embed.js' },
  }
  return { top_banner: [], sidebar: [], above_footer: [{ key: 'the-letter', label: 'The letter', from: null, until: null, sections: [section] }] }
}

/**
 * Pages the organization wrote (`{ slug, title, description }`), each a page
 * the fixture answers with no sections and a link at the end of its header
 * menu that shows on every page; returns a function that takes them out again.
 */
function withWrittenPages(fixture, examples, pages) {
  const items = fixture.data.menus.primary.items
  const before = items.length
  const own = fixture.data.page
  items.push(
    ...pages.map((p, i) => ({ id: `nav_written_${i}`, label: p.title, kind: 'page', target: { kind: 'page', slug: p.slug }, url: `/${p.slug}`, external: false, header_button: false, shows_on: { rule: 'every_page' }, children: [] })),
  )
  fixture.data.page = (slug, headline) => {
    const p = pages.find((x) => x.slug === slug)
    if (!p) return own(slug, headline)
    const page = { ...examples.PageResponse.page, id: `lp_written_${slug}`, slug, title: p.title, url: `/${slug}`, is_home: false, meta: { title: null, description: p.description ?? null, image_url: null } }
    return { page, sections: [], areas: { top_banner: [], sidebar: [], above_footer: [] }, legal: fixture.data.legal }
  }
  return () => {
    items.splice(before)
    fixture.data.page = own
  }
}

// ── A whole-site preview (every template) ────────────────────────────────────

/**
 * A `site` token on /preview (BackGold's "Copy preview link"): the link's
 * path drawn by the site's own routes with every read carrying the token
 * (the fixture's drafts: a draft page in the menu; on the kit, the site bound
 * to a draft convention with a draft session), under the preview's bar,
 * never stored, every internal link kept inside the preview, and an untrusted
 * path drawn as the site's 404. A live request never sends the header (even
 * when the request carries one) and never sees a draft. In Chrome, the page
 * asks its own host for nothing but /preview and /_astro/ build assets.
 */
async function checkSitePreview(origin, fixture, chrome) {
  log('\nA whole-site preview (a site token on /preview)')
  const link = (path) => `/preview?bg_preview=${encodeURIComponent(SITE_PREVIEW_TOKEN)}&path=${encodeURIComponent(path)}`
  const inside = (href) => href.startsWith('/preview?bg_preview=') || href.startsWith('/_astro/') || href.startsWith('#')
  /** Every anchor's href and form's action that is a site address but not kept inside the preview. */
  const escaped = (html) => {
    const body = html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, '')
    const addresses = [...body.matchAll(/<a\b[^>]*\shref="([^"]*)"/gi), ...body.matchAll(/<form\b[^>]*\saction="([^"]*)"/gi)].map((m) => m[1].replace(/&amp;/g, '&'))
    return addresses.filter((href) => (href.startsWith('/') && !href.startsWith('//') && !inside(href)) || href.startsWith(origin))
  }
  const readsSince = (mark) => fixture.state.seen.slice(mark)
  const paths = ON_KIT ? ['/', '/packages', '/program', '/draft-notes', '/no-such-page'] : ['/draft-notes', '/no-such-page']
  for (const path of paths) {
    const mark = fixture.state.seen.length
    const res = await get(origin, link(path))
    const html = await res.text()
    const reads = readsSince(mark)
    const want = path === '/no-such-page' ? 404 : 200
    check(res.status === want, `the preview of ${path} answers ${want} (got ${res.status})`)
    check(res.headers.get('cache-control') === 'private, no-store' && (res.headers.get('x-robots-tag') ?? '').includes('noindex'), `and carries the preview headers (${res.headers.get('cache-control')})`)
    check(html.includes('data-backgold-preview-bar') && html.includes('Preview of the site as it stands'), "and draws the preview's bar")
    const out = escaped(html)
    check(out.length === 0, `and every internal link stays inside the preview (${out.slice(0, 4).join(' ') || 'all inside'})`)
    // The link's own read (GET /preview/<token>) names the token in its path; the live /site read is the Worker's, beside the preview.
    const bare = reads.filter((read) => read.preview !== SITE_PREVIEW_TOKEN && read.path !== '/site' && !read.path.startsWith('/preview/'))
    check(reads.some((read) => read.preview === SITE_PREVIEW_TOKEN) && bare.length === 0, `and every read it made carried the token (${bare.map((r) => r.path).join(' ') || `${reads.length} reads`})`)
  }
  let html = await (await get(origin, link('/draft-notes'))).text()
  check(html.includes('Notes for delegates'), "an organization's draft page previews at its path")
  if (ON_KIT) {
    html = await (await get(origin, link('/'))).text()
    check(/<h1\b[^>]*>Harlow County convention \(draft\)<\/h1>/.test(html) && html.includes('The convention’s event is not published yet.'), "a convention site's `/` previews the draft convention's home, and the bar says its event is not published")
    html = await (await get(origin, link('/program'))).text()
    check(html.includes('Draft session: the rules committee'), 'its program draws the draft sessions')
    html = await (await get(origin, link('/register'))).text()
    check(html.includes('Registration is not available in a preview') && !/data-bg-embed[^>]*\/embed\/e\//.test(html), 'its registration draws no frame: "Registration is not available in a preview"')
    html = await (await get(origin, link('/register?package=ett_7c2'))).text()
    check(!html.includes('Your package') && html.includes('Registration is not available in a preview'), 'and a chosen package forwards nothing in a preview')
  }
  // What a live page loads from its own host, absent in a preview: the live counts' same-origin api read, and a frame's skin.
  html = await (await get(origin, link('/kitchen-sink'))).text()
  check(!/data-bg-live-api=/.test(html) && !/<iframe[^>]*[?&](amp;)?skin=/.test(html), 'a preview asks for no live counts and no frame skin from its own host')
  const draftReads = () => fixture.state.seen.filter((read) => read.path === '/pages/draft-notes').length
  const first = draftReads()
  await (await get(origin, link('/draft-notes'))).text()
  await (await get(origin, link('/draft-notes'))).text()
  check(draftReads() === first + 2, `nothing a preview reads is stored: each preview reads the draft again (${draftReads() - first} reads for 2)`)
  for (const evil of ['/\\evil.com', '/%5Cevil.com', '//evil.com', 'https://evil.com']) {
    const res = await get(origin, link(evil))
    const page = await res.text()
    check(res.status === 404 && !res.headers.get('location') && page.includes('data-backgold-preview-bar'), `a path that is not a site path (${evil}) draws the site's 404 inside the preview, never a redirect (got ${res.status})`)
  }
  let mark = fixture.state.seen.length
  let res = await get(origin, '/draft-notes', { headers: { 'X-BackGold-Preview': SITE_PREVIEW_TOKEN } })
  html = await res.text()
  check(res.status === 404 && readsSince(mark).every((read) => read.preview === null), 'a live request never sees a draft and never sends the header, even when the request carries one')
  mark = fixture.state.seen.length
  res = await get(origin, '/')
  html = await res.text()
  check(!html.includes('Harlow County convention (draft)') && !html.includes('data-backgold-preview-bar') && readsSince(mark).every((read) => read.preview === null), 'the live site is as it was: no draft, no bar, no header')
  res = await get(origin, '/_astro/no-such-asset.0a1b2c.js')
  const missingAsset = await res.text()
  check(res.status === 404 && !/<html/i.test(missingAsset), `a miss under /_astro/ is a plain 404, never a page of the site (got ${res.status})`)
  if (chrome) {
    const browser = await headlessChrome(chrome)
    try {
      for (const path of ON_KIT ? ['/', '/packages', '/program', '/draft-notes', '/kitchen-sink'] : ['/draft-notes', '/kitchen-sink']) {
        browser.requested()
        await browser.open(`${origin}${link(path)}`, 'light')
        await new Promise((r) => setTimeout(r, 500))
        const own = browser.requested().map((address) => new URL(address)).filter((url) => url.origin === origin)
        // What the preview-only host forwards (the platform's contract, section 3), and the api's own /lp-runtime/ beside it.
        const forwarded = (url) => url.pathname === '/preview' || url.pathname.startsWith('/lp-runtime/') || /^\/_astro\/(?!\.)[A-Za-z0-9_@-][A-Za-z0-9._@-]*\.(js|mjs|css|woff2?|ttf|otf|svg|png|webp|avif|jpe?g|gif|ico|json|map)$/.test(url.pathname)
        const stray = own.filter((url) => !forwarded(url))
        check(stray.length === 0, `in Chrome, the preview of ${path} asks its own host for nothing but /preview and /_astro/ build assets (${stray.map((u) => u.pathname).join(' ') || `${own.length} requests`})`)
      }
      // The editor's frame names a place in the `#` part: the kitchen sink's third section, then an offset.
      const place = `(() => {
        const marker = document.querySelectorAll('[data-bg-section]')[2]
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT)
        walker.currentNode = marker
        let drawn = walker.nextNode()
        while (drawn && drawn.getClientRects().length === 0) drawn = walker.nextNode()
        return { id: marker.id, y: Math.round(scrollY), top: Math.round(drawn.getBoundingClientRect().top), bar: document.querySelector('[data-backgold-preview-bar]').offsetHeight }
      })()`
      const { id } = await browser.evaluate(place)
      await browser.open('about:blank', 'light')
      await browser.open(`${origin}${link('/kitchen-sink')}#${id}`, 'light')
      let at = await browser.evaluate(place)
      check(at.y > 0 && Math.abs(at.top - at.bar) <= 1, `in Chrome, a preview opened at #${id} stands with that section under the preview bar (scrolled ${at.y}, the section ${at.top} from the top, the bar ${at.bar} tall)`)
      await browser.evaluate(`location.hash = '#${id}@120'`)
      at = await browser.evaluate(`new Promise((done) => requestAnimationFrame(() => done(${place})))`)
      check(at.y === 120, `in Chrome, @120 at the end of the # part puts the preview 120 down (got ${at.y})`)
    } finally {
      await browser.close()
    }
  }
}

/**
 * In the page at 1440: whether the header's parts share one row, whether
 * every menu link shows once (in the row or under More), and More's
 * behavior: it opens, Escape closes it and puts focus on its summary, and a
 * click outside closes it.
 */
async function conventionHeaderLook() {
  await document.fonts.ready
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
  const inner = document.querySelector('.site-header-inner')
  const parts = [...inner.children].filter((el) => el.offsetParent !== null && el.getBoundingClientRect().height > 0)
  const boxes = parts.map((el) => el.getBoundingClientRect())
  const top = Math.min(...boxes.map((b) => b.top))
  const bottom = Math.max(...boxes.map((b) => b.bottom))
  // One row: every part's middle sits inside every other part's height.
  const oneRow = boxes.every((a) => boxes.every((b) => a.top + a.height / 2 > b.top && a.top + a.height / 2 < b.bottom))
  const nav = inner.querySelector('.header-bar-menu')
  const inRow = [...nav.querySelectorAll(':scope > ul > li[data-more-item]')]
  const listed = [...nav.querySelectorAll('[data-menu-more] li[data-more-item]')]
  const shown = (li) => !li.hidden
  const every = inRow.filter((li, i) => shown(li) !== shown(listed[i]) && (shown(li) || !nav.querySelector('[data-menu-more]').hidden)).length
  const details = nav.querySelector('[data-menu-more] > details')
  const summary = details.querySelector('summary')
  summary.click()
  const opens = details.open
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  const escape = !details.open && document.activeElement === summary
  summary.click()
  document.querySelector('main').click()
  const outside = !details.open
  return { port: location.port, oneRow, span: Math.round(bottom - top), height: Math.round(inner.getBoundingClientRect().height), total: inRow.length, every, inRow: inRow.filter(shown).length, opens, escape, outside }
}

/** In the page: how wide it is against the screen, and the contrast of the header's Register on its fill (the menu sheet's on a phone). */
async function conventionSiteLook() {
  await document.fonts.ready
  const channels = (value) => {
    const m = /^rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)$/.exec(value)
    return m ? m.slice(1, 4).map(Number) : [255, 255, 255]
  }
  const luminance = (rgb) => {
    const [r, g, b] = rgb.map((c) => (c / 255 <= 0.03928 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  // On a phone a convention site's Register is the menu sheet's (the bar's button gives way to the wordmark).
  const bar = document.querySelector('.site-header .header-button')
  const button = bar && bar.offsetParent !== null ? bar : document.querySelector('.site-header .header-sheet-button')
  const style = button ? getComputedStyle(button) : null
  const [hi, lo] = style ? [luminance(channels(style.color)), luminance(channels(style.backgroundColor))].sort((a, b) => b - a) : [0, 0]
  return { wide: document.documentElement.scrollWidth, screen: document.documentElement.clientWidth, button: style ? (hi + 0.05) / (lo + 0.05) : 0 }
}

// ── Watch Live (every template on the kit) ───────────────────────────────────

/**
 * The organization's YouTube stream (GET /live): the header's Watch Live item
 * while it is live and at no other time, and /live in each of its three
 * states, drawn by the kit's page or the template's `livePage`. Each step
 * moves the fixture's state and calls the Worker's revalidate, which drops
 * the client's held answer, so the edge cache's key moves with the stream.
 */
async function checkWatchLive(origin, fixture) {
  log('\nWatch Live: the header item while the stream is live, and /live live, upcoming and off')
  const to = async (status) => {
    fixture.state.live = status
    const res = await get(origin, '/api/backgold/revalidate', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${WEBHOOK_SECRET}` } })
    await res.text()
    if (res.status !== 204) throw new CheckFailed(`revalidate answered ${res.status}`)
  }
  const read = async (path) => {
    const res = await get(origin, path)
    return { res, html: await res.text() }
  }
  const header = (html) => /<header class="site-header"[\s\S]*?<\/header>/.exec(html)?.[0] ?? ''
  const main = (html) => /<main\b[\s\S]*?<\/main>/.exec(html)?.[0] ?? ''
  const h1 = (html) => plain(/<h1\b[^>]*>([\s\S]*?)<\/h1>/.exec(main(html))?.[1] ?? '')
  const title = (html) => plain(/<title>([\s\S]*?)<\/title>/.exec(html)?.[1] ?? '')
  const AMP = '(?:&amp;|&)'
  const player = new RegExp(`<iframe\\b[^>]*src="https://www\\.youtube\\.com/embed/${LIVE_VIDEO}\\?autoplay=1${AMP}rel=0"[^>]*>`)
  const watch = `https://www.youtube.com/watch?v=${LIVE_VIDEO}`

  await to('off')
  let { res, html } = await read('/')
  check(res.status === 200 && !/href="\/live"/.test(header(html)), 'off the air, the header has no Watch Live')
  ;({ res, html } = await read('/live'))
  const newest = [...new Set([...main(html).matchAll(/href="(\/videos\/[^"]+)"/g)].map((m) => m[1]))]
  check(
    res.status === 200 && h1(html) === 'Not live right now' && plain(main(html)).includes('goes live, the stream plays here.') && !player.test(html),
    `/live off the air: "Not live right now" as its h1, the line under it, no player (h1: ${h1(html)})`,
  )
  check(
    newest.join(' ') === '/videos/ask-the-treasurer /videos/reading-the-levy /videos/the-budget-hearing',
    `and the three newest videos as cards (${newest.join(' ')})`,
  )
  check(title(html).startsWith('Watch Live · ') && /public, max-age=60/.test(res.headers.get('cache-control') ?? ''), `its title is "${title(html)}", and a browser may keep it a minute (${res.headers.get('cache-control')})`)

  await to('live')
  ;({ res, html } = await read('/'))
  const bar = /<nav class="header-bar-menu"[\s\S]*?<\/nav>/.exec(header(html))?.[0] ?? ''
  const barLinks = [...bar.matchAll(/<a\b[^>]*href="([^"]+)"/g)].map((m) => m[1])
  const sheet = /<div class="header-sheet-panel"[\s\S]*?<\/nav>/.exec(header(html))?.[0] ?? ''
  check(
    res.headers.get('x-backgold-cache') === 'MISS' && barLinks.at(-1) === '/live' && /<span class="live-dot"[^>]*><\/span>\s*Watch Live/.test(bar) && /href="\/live"/.test(sheet),
    `live, home renders afresh (${res.headers.get('x-backgold-cache')}) with Watch Live, its dot, as the bar's last item (${barLinks.join(' ')}) and in the phone sheet`,
  )
  ;({ res, html } = await read('/live'))
  const chat = new RegExp(`<iframe\\b[^>]*src="https://www\\.youtube\\.com/live_chat\\?v=${LIVE_VIDEO}${AMP}embed_domain=127\\.0\\.0\\.1(?:${AMP}dark_theme=1)?"`)
  const frame = player.exec(html)?.[0] ?? ''
  check(
    res.status === 200 && /allow="[^"]*autoplay[^"]*picture-in-picture[^"]*fullscreen/.test(frame) && /\ballowfullscreen\b/.test(frame) && chat.test(html),
    '/live live: the stream in YouTube\'s player (autoplay, fullscreen, picture in picture) and its live chat for this host',
  )
  const started = liveStream('live').started_at
  check(
    h1(html) === 'Live from the levy hearing' && new RegExp(`Live now · since <time datetime="${started}" data-bg-local="time"[^>]*>\\d{1,2}:\\d{2}\\s[AP]M UTC</time>`).test(main(html).replace(/ data-astro-[a-z-]+(="[^"]*")?/g, '')),
    `its title as the h1 (${h1(html)}), "Live now · since" its start, written in UTC for the visitor's zone to replace`,
  )
  check(
    new RegExp(`<a\\b[^>]*href="${watch.replace(/[?.]/g, '\\$&')}"[^>]*>\\s*Open on YouTube`).test(main(html)) && /<a href="\/live" aria-current="page"/.test(header(html)) && title(html).startsWith('Live now: Live from the levy hearing · '),
    `Open on YouTube, Watch Live current in the header, and the title "${title(html)}"`,
  )
  ;({ res } = await read('/live'))
  check(res.headers.get('x-backgold-cache') === 'HIT', `and the live page is served from its own stored copy next time (${res.headers.get('x-backgold-cache')})`)

  await to('upcoming')
  ;({ res, html } = await read('/'))
  check(!/href="\/live"/.test(header(html)), 'upcoming, the header has no Watch Live: the item is for a stream on the air')
  ;({ res, html } = await read('/live'))
  check(
    h1(html) === 'Thursday night live: the levy vote' &&
      !player.test(html) &&
      new RegExp(`<a\\b[^>]*href="${watch.replace(/[?.]/g, '\\$&')}"[^>]*>\\s*<img\\b[^>]*src="https://i\\.ytimg\\.com/vi/${LIVE_VIDEO}/hqdefault\\.jpg"`).test(main(html)) &&
      /Next live: <time datetime="[^"]+T23:30:00\.000Z" data-bg-local="day"[^>]*>[A-Z][a-z]+day, [A-Z][a-z]+ \d{1,2} at 11:30\sPM UTC<\/time>/.test(main(html).replace(/ data-astro-[a-z-]+(="[^"]*")?/g, '')) &&
      title(html).startsWith('Next live: '),
    `/live upcoming: the still opening it on YouTube, its title as the h1, "Next live:" its day and time, no player (h1: ${h1(html)})`,
  )

  await to('off')
  ;({ res, html } = await read('/'))
  check(res.headers.get('x-backgold-cache') === 'HIT' && !/href="\/live"/.test(header(html)), `off again, home is its stored off-air copy (${res.headers.get('x-backgold-cache')}), with no Watch Live`)
}

// ── The nonprofit template (--template nonprofit) ────────────────────────────
//
// Its starter pages (templates/nonprofit/template.json) as the fixture serves
// them, with what BackGold fills put in: volunteer shifts over the next three
// weeks with their live counts (spots taken and left), the team, the
// membership program's tiers, the shares of the Financials figures, the
// module frames, photos for the heroes and the closing call, and the
// reusable sections the starter's rules place (the newsletter band above the
// footer on every page but Donate; the drive banner and the sidebar card,
// which a site turns on, on home and Events). The checks read them at
// /nonprofit-<slug> (/nonprofit-home for home); --serve puts them at their
// own addresses with the starter's menus and the boards' brand (Kettle
// blue, Paper, Persimmon; NONPROFIT_BRAND, a JSON { primary_color,
// secondary_color, accent_color }, replaces it), so the site looks like a new
// nonprofit site (boards N1 to N12). Then the checks for the template's own
// layouts and its middleware, in the HTML.

const NONPROFIT = TEMPLATE_NAME === 'nonprofit'

/** The address a nonprofit starter page is served at: its own under --serve, else /nonprofit-<slug>. */
const nonprofitSlug = (slug) => (SERVE ? slug || 'home' : `nonprofit-${slug || 'home'}`)

/** A volunteer shift `days` from now at `hour` UTC, with its live counts. */
function nonprofitShifts() {
  const at = (days, hour) => {
    const d = new Date()
    d.setUTCHours(hour, 0, 0, 0)
    d.setUTCDate(d.getUTCDate() + days)
    return d.toISOString()
  }
  const shift = (id, title, days, hour, location, going, seatsLeft, extra = {}) => ({
    row: { id, title, starts_at: at(days, hour), ends_at: null, timezone: 'America/Chicago', location, is_virtual: false, type: 'volunteer_shift', registration_closed: false, sells_tickets: false, tickets_url: null, url: `https://events.example.org/${id}`, ...extra },
    live: { going, seats_left: seatsLeft },
    // The same shift as GET /shifts lists it: the closed one closed, a full one with a waitlist.
    shift: (i) => ({
      id: id.replace('evt_', 'shf_'),
      slug: `shift-${i + 1}`,
      title,
      starts_at: at(days, hour),
      ends_at: at(days, hour + 2),
      timezone: 'America/Chicago',
      location,
      notes: null,
      capacity: going + seatsLeft,
      signed_up: going,
      waitlisted: seatsLeft === 0 && !extra.registration_closed ? 2 : 0,
      state: extra.registration_closed ? 'closed' : seatsLeft === 0 ? 'waitlist' : 'open',
      subject: { kind: 'standalone', slug: null },
      signup_url: `https://kettle.example.org/volunteer/shift-${i + 1}`,
      // The api's sign-up frame beside each, but the last: an older api's row.
      ...(i < 4 ? { signup_embed: { iframe: `https://api.backgold.com/embed/shift/kettle/shift-${i + 1}` } } : {}),
    }),
  })
  return [
    shift('evt_np1', 'Sort and pack for the Saturday market', 2, 14, 'The market lot', 6, 4),
    shift('evt_np2', 'Garden day', 3, 15, 'The community garden', 3, 5),
    shift('evt_np3', 'Homework club tutor', 4, 21, 'The branch library', 3, 1),
    shift('evt_np4', 'Tool library check-in desk', 9, 23, 'The tool library', 2, 0, { registration_closed: true }),
    shift('evt_np5', 'Sort and pack for the Saturday market', 16, 14, 'The market lot', 10, 0),
  ]
}

/** The membership program's three tiers, as BackGold bakes them. */
const NONPROFIT_MEMBERSHIP = ['Neighbor', 'Regular', 'Keeper'].map((name, i) => ({
  model: 'tiered', name, monthly_cents: null, annual_cents: [2500, 6000, 12000][i], lifetime_cents: null, onetime_cents: null, symbolic: false,
  benefits: ['The newsletter, first', 'A vote at the annual meeting', 'Our thanks, in person'],
}))

/** `data` with the nonprofit's starter pages added (only on --template nonprofit). */
function withNonprofit(data, ex) {
  if (!NONPROFIT) return data
  const { starter } = JSON.parse(readFileSync(join(TEMPLATE, 'template.json'), 'utf8'))
  const donateEmbed = ex.PageResponse.sections.find((s) => s.type === 'Donate').embed
  const signupEmbed = ex.PageResponse.areas.above_footer[0].sections[0].embed
  const shifts = nonprofitShifts()
  const photo = (name, alt) => ({ url: `https://api.backgold.com/api/media-files/med_${name}`, alt })
  const team = [
    { group: 'exec', name: 'Odessa Plume', role: 'Director', bio: 'Started the market with a folding table.', image_url: null, link_url: null },
    { group: 'staff', name: 'Tobias Wren', role: 'Volunteer coordinator', dept: 'Programs', image_url: null, link_url: null },
    { group: 'staff', name: 'Hester Quill', role: 'Garden lead', dept: 'Programs', image_url: null, link_url: null },
    { group: 'open', role: 'Board seat', dept: 'Board', blurb: 'One seat opens each spring. Tell us why you would like it.', link_url: '/contact' },
  ]
  const fill = (pageId) => (section) => {
    const s = { options: {}, ...structuredClone(section) }
    if (s.type === 'EventsList') {
      const rows = [...shifts.map((x) => x.row), ...(s.variant === 'agenda' ? data.events.upcoming : [])]
      s.data = { source: 'events', items: s.options.max ? rows.slice(0, s.options.max) : rows }
    }
    if (s.type === 'Hero' && ['overlap', 'split', 'printed', 'cut_paper'].includes(s.variant)) s.media = { photoUrl: photo('market', 'Volunteers at the Saturday market') }
    if (s.type === 'Hero' && s.copy.caption === undefined && ['overlap', 'printed', 'cut_paper'].includes(s.variant)) s.copy = { ...s.copy, caption: 'Photo: the Saturday market', imageAlt: 'Volunteers at the Saturday market' }
    if (s.type === 'Cta' && s.variant === 'photo') s.media = { photoUrl: photo('potluck', 'The fall potluck') }
    if (s.type === 'TeamGrid') s.data = { source: 'team', items: team }
    if (s.type === 'Financials') s.data = { ...s.data, items: s.data.items.map((row, i) => ({ ...row, share: [78, 14, 8][i] })) }
    if (s.type === 'Donate') s.embed = donateEmbed
    if (s.type === 'Membership') s.data = { source: 'membership', items: NONPROFIT_MEMBERSHIP }
    if (s.type === 'FormBlock') s.embed = { iframe: `https://api.backgold.com/f/${pageId}/${s.id}`, script: 'https://secure.backgold.com/embed.js' }
    if (s.type === 'SignupCapture') s.embed = { ...signupEmbed, iframe: signupEmbed.iframe.replace(/[^/]+$/, s.id) }
    return s
  }
  const reusable = (key, pageId) => {
    const r = starter.sections.find((x) => x.key === key)
    return { key: r.key, label: r.label, from: null, until: null, sections: r.document.map(fill(pageId)) }
  }
  // Home's hero in the template's other new layout, on a page of its own.
  const cutPaper = { slug: 'cut-paper', title: 'Cut paper', sections: [{ ...starter.pages[0].sections[0], id: 'Hero-cut-paper', variant: 'cut_paper' }] }
  const pages = [...starter.pages, cutPaper].map((p) => {
    const slug = nonprofitSlug(p.slug)
    const id = `lp_nonprofit_${p.slug || 'home'}`
    const url = slug === 'home' ? '/' : `/${slug}`
    return {
      summary: { id, slug, title: p.title, url, is_home: slug === 'home', published_at: '2026-10-20T14:00:00.000Z', updated_at: '2026-10-20T14:00:00.000Z', takes_donations: true },
      response: {
        page: { ...ex.PageResponse.page, id, slug, title: p.title, url, is_home: slug === 'home', takes_donations: true, meta: { title: null, description: null, image_url: null } },
        sections: p.sections.map(fill(id)),
        areas: {
          top_banner: p.slug === '' ? [reusable('drive-banner', id)] : [],
          sidebar: p.slug === 'events' ? [reusable('sidebar-card', id)] : [],
          above_footer: p.slug === 'donate' ? [] : [reusable('the-newsletter', id)],
        },
        legal: data.legal,
      },
    }
  })
  const bySlug = new Map(pages.map((p) => [p.summary.slug, p.response]))
  const out = {
    ...data,
    pages: [...data.pages.filter((p) => !bySlug.has(p.slug)), ...pages.map((p) => p.summary)],
    page: (slug, headline) => bySlug.get(slug) ?? data.page(slug, headline),
    events: { ...data.events, live: { ...data.events.live, ...Object.fromEntries(shifts.map((x) => [x.row.id, x.live])) } },
    shifts: shifts.map((x, i) => x.shift(i)),
  }
  if (!SERVE) return out
  // --serve: the starter's menus, the newsletter band on the posts, and the boards' brand with no saved theme.
  let n = 0
  const menuItem = (item) => ({
    id: `nav_n${++n}`,
    label: item.label,
    kind: item.kind,
    target: { kind: item.kind, ...(item.target.slug !== undefined ? { slug: item.target.slug || 'home' } : {}) },
    url: item.kind === 'page' ? (item.target.slug ? `/${item.target.slug}` : '/') : item.kind === 'blog' ? `/${data.types.find((t) => t.key === 'post').url_base}` : item.kind === 'donate' ? '/donate' : null,
    external: false,
    header_button: item.header_button,
    shows_on: item.shows_on,
    children: item.children.map(menuItem),
  })
  const brand = { primary_color: '#2d4fd6', secondary_color: '#fff3d6', accent_color: '#ff6b4a', ...(process.env.NONPROFIT_BRAND ? JSON.parse(process.env.NONPROFIT_BRAND) : {}) }
  return {
    ...out,
    site: { ...out.site, name: 'Kettle Commons', brand: { ...out.site.brand, logo_url: null, ...brand }, theme: null },
    menus: {
      ...out.menus,
      primary: { menu: { key: 'primary' }, items: starter.menus.primary.map(menuItem) },
      footer: { menu: { key: 'footer' }, items: starter.menus.footer.map(menuItem) },
    },
    entryAreas: { top_banner: [], sidebar: [], above_footer: [reusable('the-newsletter', 'lp_nonprofit_news')] },
  }
}

/** The template's own layouts and its middleware, in the HTML of its starter pages. */
async function checkNonprofit(origin) {
  log('\nNonprofit: its own layouts (programs, shifts, cards, doors, split, team, form), the marked words and the sprite')
  const at = (slug) => `/${nonprofitSlug(slug)}`
  let res = await get(origin, at(''))
  let html = await res.text()
  check(res.status === 200 && html.split('class="np-sprite"').length === 2 && /<body[^>]*><svg class="np-sprite"/.test(html), 'home carries the doodle sprite once, right after <body>')
  check(
    /<h1[^>]*>Everyone eats\. Everyone <span class="np-mark"><span class="np-mark-word">helps<\/span><svg class="np-mark-u"/.test(html) && !/\*helps\*/.test(html.replace(/<script[\s\S]*?<\/script>/g, '')),
    "the hero's starred word is marked, and its asterisks are gone from the page",
  )
  const heroImage = /<img src="[^"]+" alt="Volunteers at the Saturday market" loading="eager" fetchpriority="high"/g
  const printed = sectionsOf(html).find((s) => s.type === 'Hero')?.html ?? ''
  check(
    /data-variant="printed"/.test(printed) && printed.includes('class="printed-dots"') && (printed.match(heroImage) ?? []).length === 1 && (printed.match(/<img/g) ?? []).length === 1 && printed.includes('data-motion-control="moving ring"'),
    'home opens on Hero · printed: one photo, with its alt text, under the dots, and the Pause button',
  )
  res = await get(origin, at('cut-paper'))
  const cut = sectionsOf(await res.text()).find((s) => s.type === 'Hero')?.html ?? ''
  check(
    res.status === 200 && /data-variant="cut_paper"/.test(cut) && cut.includes('cut-scrap') && /<h1 class="cut-headline"/.test(cut) && (cut.match(heroImage) ?? []).length === 1 && (cut.match(/<img/g) ?? []).length === 1,
    'Hero · cut_paper draws the headline as the h1 and one photo, with its alt text, over its scrap of paper',
  )
  const shifts = sectionsOf(html).find((s) => s.type === 'EventsList')?.html ?? ''
  check(
    (shifts.match(/class="np-shift np-card"/g) ?? []).length === 3 && !shifts.includes('np-week-head') && (shifts.match(/class="np-live" data-np-shift="shf_np\d"/g) ?? []).length === 3 && (shifts.match(/>Sign up for this shift</g) ?? []).length === 3 && shifts.includes('href="/volunteer/shift-1"') && shifts.includes('6 of 10 filled · 4 spots left'),
    "home's EventsList · shifts draws the next three shifts from GET /shifts in one run, each with its counts and Sign up for this shift to its signup card",
  )
  const programs = sectionsOf(html).find((s) => s.type === 'Issues')?.html ?? ''
  check((programs.match(/<use href="#d-(sprout|book|wrench)">/g) ?? []).length === 3 && (programs.match(/class="np-when"/g) ?? []).length === 3, "home's Issues · cards draws each row's icon as a doodle and its note")
  res = await get(origin, at('programs'))
  html = await res.text()
  const services = sectionsOf(html).find((s) => s.type === 'Services')?.html ?? ''
  check(
    /data-variant="programs"/.test(services) && (services.match(/class="np-program np-card"/g) ?? []).length === 4 && (services.match(/<dt>/g) ?? []).length === 12 && !/featured/.test(services),
    'Programs draws Services · programs: four cards, For / When / Where each, nothing featured',
  )
  const doors = sectionsOf(html).find((s) => s.type === 'Pathways')?.html ?? ''
  check((doors.match(/class="door door-linked"/g) ?? []).length === 3 && doors.includes('<use href="#d-heart">'), 'Pathways · doors draws three linked doors with their icons')
  res = await get(origin, at('get-involved'))
  html = await res.text()
  const weeks = sectionsOf(html).find((s) => s.type === 'EventsList')?.html ?? ''
  check(res.status === 200 && (weeks.match(/class="np-week-head"/g) ?? []).length >= 2 && /<span class="np-week-name">Week of [A-Z][a-z]{2} \d{1,2}<\/span><small>/.test(weeks), 'Get involved groups its shifts by week under "Week of …" with the dates')
  check(weeks.includes('>Closed<') && weeks.includes('>Full · join the waitlist<') && !weeks.includes('data-bg-live='), "a closed shift says Closed and a full one offers its waitlist; the rows are the feed's, not the events'")
  check(/data-np-shifts-live="[^"]*\/api\/content\/v1\/shifts\/live"/.test(weeks), "the shifts' live counts are read from /shifts/live")
  const form = sectionsOf(html).find((s) => s.type === 'FormBlock')?.html ?? ''
  check(/class="np-form-words"/.test(form) && /<h2>Tell us, and we’ll find you a <span class="np-mark">/.test(form) && /title="Tell us, and we’ll find you a spot"/.test(form), 'FormBlock · wide draws its intro column beside the form, the frame titled without the asterisks')
  res = await get(origin, at('about'))
  html = await res.text()
  const team = sectionsOf(html).find((s) => s.type === 'TeamGrid')?.html ?? ''
  check((team.match(/class="np-person np-card"/g) ?? []).length === 3 && (team.match(/np-person-initials/g) ?? []).length === 3 && (team.match(/class="np-open-role"/g) ?? []).length === 1, 'TeamGrid · grid draws the people as cards with their initials, and the open seat as an invitation')
  res = await get(origin, at('programs'))
  html = await res.text()
  check(/<p class="kicker">Programs<\/p>\s*<h1 class="split-headline"/.test(html.replace(/ data-astro-cid-[a-z0-9]+(="[^"]*")?/g, '')), 'Hero · split draws its kicker over the headline')
  res = await get(origin, at('donate'))
  html = await res.text()
  check(res.status === 200 && !html.includes('data-type="SignupCapture"'), 'Donate carries no newsletter band, by its rule')
  res = await get(origin, '/blog')
  html = await res.text()
  check(res.status === 200 && html.includes('class="np-post-lead"') && /class="np-lead-photo np-post-photo/.test(html) && /class="np-post-card np-card"/.test(html), "the post list is the template's own: the lead framed, the rest pen-outlined cards")
  const postHref = /<h2 class="np-post-lead-title"><a href="([^"]+)"/.exec(html)?.[1]
  res = await get(origin, postHref ?? '/blog/none')
  html = await res.text()
  check(res.status === 200 && html.includes('np-article') && /class="share np-share"/.test(html) && /<a class="button button-quiet button-small" href="mailto:/.test(html), "a post is the template's own article: Share as outline stickers")
  res = await get(origin, '/_backgold/frame.css')
  const frameCss = await res.text()
  check(
    res.status === 200 &&
      (res.headers.get('content-type') ?? '').startsWith('text/css') &&
      res.headers.get('access-control-allow-origin') === '*' &&
      !/same-(origin|site)/.test(res.headers.get('cross-origin-resource-policy') ?? '') &&
      frameCss.includes('html[data-bg-look] .bg-fr .bg-fr-submit') &&
      !/@import/.test(frameCss),
    "/_backgold/frame.css serves the frames' skin (FRAME-SKINS.md's parts, nothing imported from another host) to any origin",
  )
  res = await get(origin, '/_backgold/fonts/s/nunito/v32/not-a-font.css')
  check(res.status === 404, `/_backgold/fonts/ answers only a font file's path (got ${res.status})`)
}

// ── The business template (--template business) ──────────────────────────────
//
// Its starter pages (templates/business/template.json) as the fixture serves
// them, with what BackGold fills put in: the meeting types, the events, the
// module frames, and the reusable sections the starter's rules place (the
// letter band above the footer on every page but Book). A section that
// waits for the organization's own rows (quotes, the work, the team) is
// served without them, as a new business's is. The checks read the pages at
// /business-<slug> (/business-home for home); --serve puts them at their own
// addresses with the starter's menus and the boards' brand (Larch & Vane;
// BUSINESS_BRAND, a JSON { primary_color, secondary_color, accent_color },
// replaces it), the shop's page above the fixture's store and the Journal's
// above its posts at /news. Then the checks for the template's own heroes, its
// post list and its frames' stylesheet, and, on the organization at /news,
// the Journal as the list's intro.

const BUSINESS = TEMPLATE_NAME === 'business'

/** The address a business starter page is served at: its own under --serve, else /business-<slug>. */
const businessSlug = (slug) => (SERVE ? slug || 'home' : `business-${slug || 'home'}`)

/** The business's frames under --serve, which the fixture answers itself (businessStubFrame). */
const BUSINESS_FRAMES = /https:\/\/api\.backgold\.com\/embed\/business\//g

/**
 * A stand-in for the BackGold frames the business's starter draws
 * (`/embed/business/<store|form|signup>`), for --serve: the frame-skin
 * contract's parts in the look's colors, light and dark, the site's own
 * /_backgold/frame.css linked last (from the page that frames it, since an
 * http site asks for no `skin`), and its height reported as the api's frames
 * report it.
 */
function businessStubFrame(kind, search) {
  const names = ['ink', 'muted', 'accent', 'link', 'button', 'button-ink', 'button-2', 'button-2-ink', 'surface', 'line', 'line-strong']
  const colors = (param) => {
    const look = (new URLSearchParams(search).get(param) ?? '').split('.')
    return names.map((name, i) => (/^[0-9a-f]{6}$/.test(look[i] ?? '') ? `--bg-look-${name}:#${look[i]};` : '')).join('')
  }
  const css =
    `:root{color-scheme:light dark;${colors('look')}}@media(prefers-color-scheme:dark){:root{${colors('look_dark')}}}html,body{margin:0;background:transparent;color:var(--bg-look-ink);font:16px/1.5 system-ui,sans-serif}` +
    '.bg-fr{display:grid;gap:16px;padding:4px 0}.bg-fr p{margin:0}.bg-fr-field{display:grid;gap:6px}.bg-fr-label{display:grid;gap:6px}.bg-fr-input{box-sizing:border-box;width:100%;padding:8px 14px}.bg-fr-submit{justify-self:start;padding:0 22px}' +
    '.items{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:16px}.bg-fr-item{padding:14px}.bg-fr-item i{display:block;aspect-ratio:1;margin-bottom:10px;background:var(--bg-look-line)}' +
    '@media(min-width:480px){[data-bg-fr=signup]{grid-template-columns:1fr auto;align-items:end}}'
  const field = (label, control) => `<div class="bg-fr-field"><label class="bg-fr-label">${label}${control}</label></div>`
  const input = '<input class="bg-fr-input" type="text">'
  const body =
    kind === 'store'
      ? `<div class="items">${['First', 'Second', 'Third', 'Fourth'].map((n) => `<div class="bg-fr-item"><i></i>${n} product</div>`).join('')}</div>`
      : kind === 'signup'
        ? `${field('Email address', input)}<button class="bg-fr-submit" type="button">Get the letter</button>`
        : `${field('Your name', input)}${field('Email address', input)}${field('What do you need?', '<textarea class="bg-fr-input" rows="4"></textarea>')}<button class="bg-fr-submit" type="button">Send</button>`
  const script =
    "var l=document.createElement('link');l.rel='stylesheet';l.href=new URL('/_backgold/frame.css',document.referrer);l.onload=h;document.head.append(l);" +
    "function h(){parent.postMessage({type:'givegold:resize',height:document.querySelector('.bg-fr').offsetHeight+8},'*')}addEventListener('load',h)"
  return `<!doctype html><html lang="en" data-bg-look><head><meta charset="utf-8"><title>Fixture stand-in</title><style>${css}</style></head><body><div class="bg-fr" data-bg-fr="${kind}">${body}</div><script>${script}</script></body></html>`
}

/** Two meeting types as BackGold bakes them: no price, every row's today. */
const BUSINESS_BOOKING = [
  { name: 'A first conversation', description: 'Tell us what you need and we will say if we can help.', duration_minutes: 30, location_kind: 'phone', price_cents: null, url: 'https://secure.backgold.com/book/larch/first-conversation' },
  { name: 'A visit', description: 'We come to you and look at the work.', duration_minutes: 60, location_kind: 'in_person', price_cents: null, url: 'https://secure.backgold.com/book/larch/visit' },
]

/** `data` with the business's starter pages added (only on --template business). */
function withBusiness(data, ex) {
  if (!BUSINESS) return data
  const { starter } = JSON.parse(readFileSync(join(TEMPLATE, 'template.json'), 'utf8'))
  const signupEmbed = ex.PageResponse.areas.above_footer[0].sections[0].embed
  const script = 'https://secure.backgold.com/embed.js'
  const fill = (pageId) => (section) => {
    const s = { options: {}, ...structuredClone(section) }
    if (s.type === 'Booking') s.data = { source: 'booking', items: BUSINESS_BOOKING }
    if (s.type === 'EventsList') s.data = { source: 'events', items: data.events.upcoming }
    if (s.type === 'Store') s.embed = { iframe: `https://api.backgold.com/embed/store/${pageId}/${s.id}`, script }
    if (s.type === 'FormBlock') s.embed = { iframe: `https://api.backgold.com/f/${pageId}/${s.id}`, script }
    if (s.type === 'SignupCapture') s.embed = { ...signupEmbed, iframe: signupEmbed.iframe.replace(/[^/]+$/, s.id) }
    const kind = { Store: 'store', FormBlock: 'form', SignupCapture: 'signup' }[s.type]
    if (SERVE && kind) s.embed = { ...s.embed, iframe: `https://api.backgold.com/embed/business/${kind}` }
    return s
  }
  const reusable = (key, pageId) => {
    const r = starter.sections.find((x) => x.key === key)
    return { key: r.key, label: r.label, from: null, until: null, sections: r.document.map(fill(pageId)) }
  }
  const pages = starter.pages.map((p) => {
    const slug = businessSlug(p.slug)
    const id = `lp_business_${p.slug || 'home'}`
    const url = slug === 'home' ? '/' : `/${slug}`
    return {
      summary: { id, slug, title: p.title, url, is_home: slug === 'home', published_at: '2026-12-20T14:00:00.000Z', updated_at: '2026-12-20T14:00:00.000Z', takes_donations: false },
      response: {
        page: { ...ex.PageResponse.page, id, slug, title: p.title, url, is_home: slug === 'home', takes_donations: false, meta: { title: null, description: null, image_url: null } },
        sections: p.sections.map(fill(id)),
        areas: { top_banner: [], sidebar: [], above_footer: p.slug === 'book' ? [] : [reusable('the-letter', id)] },
        // A business has no legal line.
        legal: { ...data.legal, disclaimer: null },
      },
    }
  })
  // Home's Hero with a photograph, once in each of the template's own layouts, at /business-hero-<layout>.
  const home = pages[0]
  for (const variant of ['tag', 'shop_front', 'split']) {
    const slug = businessSlug(`hero-${variant}`)
    const as = { id: `lp_business_hero_${variant}`, slug, title: `Hero ${variant}`, url: `/${slug}`, is_home: false }
    const [hero] = structuredClone(home.response.sections)
    const photo = { ...hero, variant, copy: { ...hero.copy, imageAlt: 'The counter' }, media: { imageUrl: { url: 'https://api.backgold.com/api/lp-assets/ks/counter.webp', alt: '' } } }
    pages.push({ summary: { ...home.summary, ...as }, response: { ...home.response, page: { ...home.response.page, ...as }, sections: [photo] } })
  }
  const bySlug = new Map(pages.map((p) => [p.summary.slug, p.response]))
  const out = {
    ...data,
    pages: [...data.pages.filter((p) => !bySlug.has(p.slug)), ...pages.map((p) => p.summary)],
    page: (slug, headline) => bySlug.get(slug) ?? data.page(slug, headline),
  }
  if (!SERVE) return out
  // --serve: the starter's menus, the letter band on the posts, and the boards' brand with no saved theme.
  let n = 0
  const menuItem = (item) => ({
    id: `nav_b${++n}`,
    label: item.label,
    kind: item.kind,
    target: { kind: item.kind, ...(item.target.slug !== undefined ? { slug: item.target.slug || 'home' } : {}) },
    url: item.kind === 'page' ? (item.target.slug ? `/${item.target.slug}` : '/') : item.kind === 'blog' ? `/${data.types.find((t) => t.key === 'post').url_base}` : null,
    external: false,
    header_button: item.header_button,
    shows_on: item.shows_on,
    children: item.children.map(menuItem),
  })
  const brand = { primary_color: '#3b2a4a', secondary_color: '#f6f3ee', accent_color: '#1f7a6d', ...(process.env.BUSINESS_BRAND ? JSON.parse(process.env.BUSINESS_BRAND) : {}) }
  return {
    ...out,
    legal: { ...out.legal, disclaimer: null },
    site: { ...out.site, name: 'Larch & Vane', brand: { ...out.site.brand, logo_url: null, ...brand }, theme: null },
    menus: {
      ...out.menus,
      primary: { menu: { key: 'primary' }, items: starter.menus.primary.map(menuItem) },
      footer: { menu: { key: 'footer' }, items: starter.menus.footer.map(menuItem) },
    },
    entryAreas: { top_banner: [], sidebar: [reusable('contact-card', 'lp_business_post')], above_footer: [reusable('the-letter', 'lp_business_post')] },
  }
}

/** The template's own heroes and post list, its starter's shape, and its frames' stylesheet. */
async function checkBusiness(origin) {
  log('\nBusiness: its heroes, the starter pages, the post list, the frames in the look')
  const at = (slug) => `/${businessSlug(slug)}`
  const bare = (s) => s.replace(/ data-astro-cid-[a-z0-9]+(="[^"]*")?/g, '')
  const { starter } = JSON.parse(readFileSync(join(TEMPLATE, 'template.json'), 'utf8'))
  let res = await get(origin, at(''))
  let html = await res.text()
  const home = sectionsOf(html)
  const hero = bare(home[0]?.html ?? '')
  check(
    res.status === 200 && /data-type="Hero"[^>]*data-variant="tag"/.test(hero) && /<h1 class="sign-line">[^<]+<span class="sign-second">[^<]+<\/span><\/h1>/.test(hero) && /class="ht-name"[^>]*>[^<]+</.test(hero) && !hero.includes('<img'),
    "home opens on the hanging tag: the sign's second sentence apart, the site's name on the tag where there is no photograph",
  )
  for (const [variant, holds] of [['tag', 'ht-face'], ['shop_front', 'sf-glass'], ['split', 'hc-photo']]) {
    res = await get(origin, at(`hero-${variant}`))
    html = await res.text()
    const drawn = bare(sectionsOf(html)[0]?.html ?? '')
    const pictures = drawn.match(/<img[^>]*>/g) ?? []
    check(
      res.status === 200 && drawn.includes(`data-variant="${variant}"`) && drawn.includes(`class="${holds}`) && tags(html, 'h1').length === 1 && pictures.length === 1 && pictures[0].includes('alt="The counter"') && pictures[0].includes('fetchpriority="high"') && pictures[0].includes('loading="eager"'),
      `Hero · ${variant} leading a page draws its photograph once, eager, with its alt text, under one <h1> (got ${res.status}, ${pictures.length})`,
    )
  }
  check(home.some((s) => s.type === 'Store') && home.some((s) => s.type === 'Services'), 'home holds a Store section and a Services section')
  const services = bare(home.find((s) => s.type === 'Services')?.html ?? '')
  check((services.match(/class="sv-row"/g) ?? []).length === 3 && !services.includes('sv-row-amount'), "home's Services draws its three rows, none with a price")
  const waiting = ['QuoteStrip', 'Portfolio', 'CaseStudies', 'TeamGrid']
  for (const page of starter.pages) {
    res = await get(origin, at(page.slug))
    html = await res.text()
    const drawn = sectionsOf(html).map((s) => s.type)
    if (page.sections.some((s) => waiting.includes(s.type))) check(!drawn.some((type) => waiting.includes(type)), `${page.title} draws nothing for a section still waiting for its rows (${drawn.join(', ')})`)
    check(
      res.status === 200 && tags(html, 'h1').length === 1 && !/\$\d/.test(JSON.stringify(page)),
      `${page.title} (${at(page.slug)}) is 200 with one <h1>, and its starter types no price (got ${res.status}, ${tags(html, 'h1').length})`,
    )
  }
  res = await get(origin, at('book'))
  html = await res.text()
  check((bare(html).match(/class="bk-row"/g) ?? []).length === 2 && !html.includes('data-type="SignupCapture"'), 'Book lists the meeting types, and carries no letter band, by its rule')
  res = await get(origin, '/blog')
  html = await res.text()
  check(res.status === 200 && html.includes('class="bz-lead"') && html.includes('class="bz-post"') && /class="bz-tag"/.test(html), "the post list is the template's own: the newest post leads, the rest are cards, the category a tag")
  res = await get(origin, '/_backgold/frame.css')
  const frameCss = await res.text()
  check(
    res.status === 200 &&
      (res.headers.get('content-type') ?? '').startsWith('text/css') &&
      res.headers.get('access-control-allow-origin') === '*' &&
      !/same-(origin|site)/.test(res.headers.get('cross-origin-resource-policy') ?? '') &&
      frameCss.includes("html[data-bg-look] .bg-fr .bg-fr-card") &&
      !/@import/.test(frameCss),
    "/_backgold/frame.css serves the frames' skin (FRAME-SKINS.md's parts, nothing imported from another host) to any origin",
  )
  res = await get(origin, '/_backgold/fonts/s/inter/v20/not-a-font.css')
  check(res.status === 404, `/_backgold/fonts/ answers only a font file's path (got ${res.status})`)
}

/** The Journal: the starter's `news` page, on an organization at /news, is the post list's intro. */
async function checkBusinessJournal(origin, fixture) {
  log('\nBusiness: the Journal page is the post list at /news, never a page beside it')
  const { starter } = JSON.parse(readFileSync(join(TEMPLATE, 'template.json'), 'utf8'))
  const links = [...starter.menus.primary, ...starter.menus.footer.flatMap((g) => g.children)].filter((i) => i.label === 'Journal')
  check(links.length === 2 && links.every((i) => i.kind === 'blog') && starter.pages.find((p) => p.slug === 'news')?.sections.length === 1, 'both Journal links lead to the post list, and its page is one Hero')
  const { data } = fixture
  const own = data.page
  const journal = own(businessSlug('news'))
  data.page = (slug, headline) => (slug === 'news' ? { ...journal, page: { ...journal.page, slug: 'news', url: '/news' } } : own(slug, headline))
  await (await fetch(`${fixture.origin}/__bump`, { method: 'POST' })).text()
  let res = await get(origin, '/api/backgold/revalidate', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${WEBHOOK_SECRET}` } })
  check(res.status === 204, `revalidate moves the site to the Journal's page (got ${res.status})`)
  res = await get(origin, '/news')
  const html = await res.text()
  const h1 = tags(html, 'h1')
  check(
    res.status === 200 && h1.length === 1 && /<h1 class="statement-headline[^"]*"[^>]*>Journal<\/h1>/.test(html) && html.includes('class="bz-lead"') && html.indexOf('statement-headline') < html.indexOf('class="bz-lead"'),
    `/news opens with the Journal's Hero, its headline the one <h1>, over the posts (got ${res.status}, ${h1.length})`,
  )
}

// ── The candidate template (--template candidate) ────────────────────────────
//
// Its starter pages (templates/candidate/template.json) as the fixture serves
// them, with what BackGold fills put in: the Countdown's deadline (26 days, 9
// hours and 41 minutes after the run starts, board C1's), the events, the
// module frames, a portrait, and the reusable sections the starter's rules
// place (Get the campaign letter above the footer, Campaign sidebar beside
// Events). The checks read them at /candidate-<slug> (/candidate-home for
// home), next to the organization the other checks read; --serve puts them
// at their own addresses instead, with the starter's menus, so the site looks
// like a new candidate site (boards C1 to C11). Then the look checks for the
// template's own layouts: Hero · sunburst (home's), portrait and name_across
// (home again, at /candidate-portrait and /candidate-name-across), Countdown ·
// tiles and inline, and its QuoteStrip · wall, then what template.css and the starter add to the
// kit's (the heads' All events and All endorsements, the editorial quote, the
// sidebar's cards apart, Join's centred card), in a headless Chrome at 1440
// and 375, light and dark.

const CANDIDATE = TEMPLATE_NAME === 'candidate'
const CANDIDATE_DEADLINE = new Date(Date.now() + ((26 * 24 + 9) * 60 + 41) * 60000 + 30000).toISOString()

/** The candidate's membership program as BackGold bakes it: one plan, by the year. */
const CANDIDATE_MEMBERSHIP = { model: 'single', name: null, monthly_cents: null, annual_cents: 2500, lifetime_cents: null, onetime_cents: null, symbolic: false, benefits: ['Events before anyone else hears', 'A yard sign, if you want one'] }

/** The address a candidate starter page is served at: its own under --serve, else /candidate-<slug>. */
const candidateSlug = (slug) => (SERVE ? slug || 'home' : `candidate-${slug || 'home'}`)

/** `data` with the candidate's starter pages added (only on --template candidate). */
function withCandidate(data, ex) {
  if (!CANDIDATE) return data
  const starter = JSON.parse(readFileSync(join(TEMPLATE, 'template.json'), 'utf8')).starter
  const donateEmbed = ex.PageResponse.sections.find((s) => s.type === 'Donate').embed
  const signupEmbed = ex.PageResponse.areas.above_footer[0].sections[0].embed
  const portrait = { url: 'https://api.backgold.com/api/media-files/med_portrait', alt: 'The candidate on a door-knock' }
  const fill = (pageId) => (section) => {
    const s = { options: {}, ...structuredClone(section) }
    if (s.type === 'Countdown') s.data = { source: 'countdown', items: [{ deadline: CANDIDATE_DEADLINE }] }
    if (s.type === 'EventsList') s.data = { source: 'events', items: s.options.max ? data.events.upcoming.slice(0, s.options.max) : data.events.upcoming }
    if (s.type === 'Blog') s.data = { source: 'blog', items: [] }
    if (s.type === 'Hero' && ['sunburst', 'name_across', 'portrait', 'split'].includes(s.variant)) s.media = { photoUrl: portrait }
    // What an author adds to the starter's home, as board C1 has it: the Countdown's eyebrow, body line and link, the
    // portrait's caption and alt text; the sidebar's Countdown keeps its heading as the kicker and gains C5's link.
    if (s.id === 'Countdown-home') {
      s.copy = { ...s.copy, eyebrow: 'Election Day', body: 'Early voting runs October 19 to 31 at every county clerk’s office.', linkText: 'Find where to vote' }
      s.links = [{ label: 'Find where to vote', target: { kind: 'external' }, url: 'https://vote.example.gov/polling-places' }]
    }
    if (s.id === 'Countdown-campaign-sidebar') s.links = [{ label: 'Find where to vote', target: { kind: 'external' }, url: 'https://vote.example.gov/polling-places' }]
    if (s.id === 'Hero-home') s.copy = { ...s.copy, caption: 'Photo: the candidate at the county fair', imageAlt: 'The candidate at the county fair' }
    if (s.id === 'Hero-about') s.copy = { ...s.copy, caption: 'Photo: the candidate at home' }
    if (s.type === 'Donate') s.embed = donateEmbed
    if (s.type === 'Membership') s.data = { source: 'membership', items: [CANDIDATE_MEMBERSHIP] }
    if (s.type === 'FormBlock') s.embed = { iframe: `https://api.backgold.com/f/${pageId}/${s.id}`, script: 'https://secure.backgold.com/embed.js' }
    if (s.type === 'SignupCapture') s.embed = { ...signupEmbed, iframe: signupEmbed.iframe.replace(/[^/]+$/, s.id) }
    return s
  }
  const reusable = (key, pageId) => {
    const r = starter.sections.find((x) => x.key === key)
    return { key: r.key, label: r.label, from: null, until: null, sections: r.document.map(fill(pageId)) }
  }
  // Endorsements as board C4 groups them: the starter's wall, then two more walls on its ground, each a group under its heading.
  const wallOf = (id, heading, items) => ({ id, type: 'QuoteStrip', band: 'plain', bleed: 'full', variant: 'wall', copy: { heading }, media: {}, links: [], options: {}, data: { source: 'quotes', items } })
  const moreWalls = [
    wallOf('QuoteStrip-elected', 'Elected officials', ['A mayor', 'A county commissioner', 'A city council member', 'A school board chair'].map((attribution) => ({ attribution, role: 'Their office' }))),
    wallOf('QuoteStrip-neighbors', 'Neighbors', [
      { quote: 'A neighbor who said something can have it here.', attribution: 'A neighbor', role: 'Their town' },
      ...['A second neighbor', 'A third neighbor', 'A fourth neighbor', 'A fifth neighbor', 'A sixth neighbor'].map((attribution) => ({ attribution, role: 'Their town' })),
    ]),
  ]
  const withWalls = (sections) => sections.flatMap((s) => (s.type === 'QuoteStrip' && s.variant === 'wall' ? [s, ...moreWalls] : [s]))
  // The starter's home again with each of the template's other two heroes, at /candidate-portrait and /candidate-name-across.
  const home = starter.pages.find((p) => p.slug === '')
  const heroPages = ['portrait', 'name_across'].map((variant) => ({
    ...home,
    slug: variant.replace('_', '-'),
    title: `Hero · ${variant}`,
    sections: home.sections.map((s) => (s.type === 'Hero' ? { ...s, variant } : s)),
  }))
  const pages = [...starter.pages, ...heroPages].map((p) => {
    const slug = candidateSlug(p.slug)
    const id = `lp_candidate_${p.slug || 'home'}`
    return {
      summary: { id, slug, title: p.title, url: slug === 'home' ? '/' : `/${slug}`, is_home: slug === 'home', published_at: '2026-10-13T14:00:00.000Z', updated_at: '2026-10-13T14:00:00.000Z', takes_donations: true },
      response: {
        page: { ...ex.PageResponse.page, id, slug, title: p.title, url: slug === 'home' ? '/' : `/${slug}`, is_home: slug === 'home', takes_donations: true, meta: { title: null, description: null, image_url: null } },
        sections: withWalls(p.sections.map(fill(id))),
        areas: {
          top_banner: [],
          sidebar: p.slug === 'events' ? [reusable('campaign-sidebar', id)] : [],
          above_footer: [reusable('get-the-campaign-letter', id)],
        },
        legal: data.legal,
      },
    }
  })
  const bySlug = new Map(pages.map((p) => [p.summary.slug, p.response]))
  const page = data.page
  // C10 and C11's terms: the posts filed under categories the organization
  // orders by position, not by label, one post also under the featured Press
  // releases; and an entry's Sidebar ends with More from the campaign.
  const categories = {
    taxonomy: { key: 'category', label: 'Categories', hierarchical: false },
    terms: ['On the road', 'Schools', 'Endorsements', 'Press releases'].map((label, position) => ({
      id: `term_c${position}`, slug: label.toLowerCase().replaceAll(' ', '-'), label, parent_id: null, position,
    })),
  }
  const category = (slug) => ({ taxonomy: 'category', slug, label: categories.terms.find((t) => t.slug === slug).label })
  const filed = { 'levy-explained': [category('schools')], 'open-books': [category('endorsements'), category('press-releases')] }
  const file = (entry) => (filed[entry.slug] ? { ...entry, terms: [...entry.terms, ...filed[entry.slug]] } : entry)
  const out = {
    ...data,
    pages: [...data.pages.filter((p) => !bySlug.has(p.slug)), ...pages.map((p) => p.summary)],
    page: (slug, headline) => bySlug.get(slug) ?? page(slug, headline),
    entries: { ...data.entries, post: data.entries.post.map(file) },
    entry: { ...data.entry, post: Object.fromEntries(Object.entries(data.entry.post).map(([slug, entry]) => [slug, file(entry)])) },
    terms: { ...data.terms, category: categories },
    entryAreas: { ...data.entryAreas, sidebar: [...data.entryAreas.sidebar, reusable('more-from-the-campaign', 'lp_candidate_news')] },
  }
  if (!SERVE) return out
  // --serve: the starter's menus, the reusable sections on the posts, the
  // boards' brand with no saved theme, and no custom type at /endorsements
  // (the starter page is there).
  let n = 0
  const menuItem = (item) => ({
    id: `nav_c${++n}`,
    label: item.label,
    kind: item.kind,
    target: { kind: item.kind, ...(item.target.slug !== undefined ? { slug: item.target.slug || 'home' } : {}) },
    url: item.kind === 'page' ? (item.target.slug ? `/${item.target.slug}` : '/') : item.kind === 'blog' ? `/${data.types.find((t) => t.key === 'post').url_base}` : item.kind === 'donate' ? '/donate' : null,
    external: false,
    header_button: item.header_button,
    shows_on: item.shows_on,
    children: item.children.map(menuItem),
  })
  // The news list's intro as the seed writes one (C10): its Hero, the name and the subhead, and nothing else.
  const intro = {
    page: { ...ex.PageResponse.page, id: 'lp_news', slug: 'news', title: 'News', url: '/news', is_home: false, meta: { title: null, description: null, image_url: null } },
    sections: [
      {
        id: 'Hero-news', type: 'Hero', band: 'plain', bleed: 'full', variant: 'statement',
        copy: { headline: 'News', subheadline: 'Updates from Your campaign, newest first.' },
        media: {}, links: [], options: {},
      },
    ],
    areas: { top_banner: [], sidebar: [], above_footer: [] },
    legal: data.legal,
  }
  return {
    ...out,
    page: (slug, headline) => (slug === 'news' ? intro : out.page(slug, headline)),
    // The boards' brand (spruce, marigold, chalk) and no saved theme, so the template's own faces draw.
    site: { ...out.site, name: 'Your campaign', brand: { ...out.site.brand, logo_url: null, primary_color: '#123d38', secondary_color: '#f4f2ea', accent_color: '#f2b233' }, theme: null },
    types: out.types.filter((t) => t.url_base !== 'endorsements'),
    menus: {
      ...out.menus,
      primary: { menu: { key: 'primary' }, items: starter.menus.primary.map(menuItem) },
      footer: { menu: { key: 'footer' }, items: starter.menus.footer.map(menuItem) },
    },
    entryAreas: {
      top_banner: [],
      sidebar: [reusable('campaign-sidebar', 'lp_candidate_news'), reusable('more-from-the-campaign', 'lp_candidate_news')],
      above_footer: [reusable('get-the-campaign-letter', 'lp_candidate_news')],
    },
  }
}

/** The template's own layouts: present in the HTML, then in Chrome at 1440 and 375, light and dark. */
async function checkCandidateLook(origin, chrome, fixture) {
  log('\nCandidate: Hero · sunburst, name_across and portrait, Countdown · tiles and inline, QuoteStrip · wall, and what template.css adds')
  const at = (slug) => `/${candidateSlug(slug)}`
  let res = await get(origin, at(''))
  let html = await res.text()
  const heroOf = (page) => sectionsOf(page).find((s) => s.type === 'Hero')?.html ?? ''
  /** One <img>, with the section's alt text and loaded first; the name whole in the page's one <h1>; the office line. */
  const leads = (page, name) =>
    (heroOf(page).match(/<img\b/g) ?? []).length === 1 &&
    /<img[^>]*alt="The candidate at the county fair"[^>]*fetchpriority="high"/.test(heroOf(page)) &&
    tags(page, 'h1').length === 1 &&
    plain(new RegExp(`<h1\\b[^>]*class="${name}[^>]*>([\\s\\S]*?)</h1>`).exec(page)?.[1] ?? '') === 'The candidate’s name' &&
    heroOf(page).includes('>The office · The district<')
  check(res.status === 200 && /data-variant="sunburst"/.test(heroOf(html)) && leads(html, 'sb-name'), 'home opens on Hero · sunburst: the office line, the name as the one <h1>, the portrait one <img>')
  const across = await (await get(origin, at('name-across'))).text()
  check(/data-variant="name_across"/.test(heroOf(across)) && leads(across, 'na-name'), 'Hero · name_across draws the same: the office line, the name as the one <h1>, the portrait one <img>')
  const hero = heroOf(await (await get(origin, at('portrait'))).text())
  check(
    /data-variant="portrait"/.test(hero) && /<h1 class="hp-name[^"]*"[^>]*>The candidate’s name<\/h1>/.test(hero) && /class="hp-office[^"]*"[^>]*>The office · The district</.test(hero) && /<img class="hp-portrait/.test(hero),
    'Hero · portrait draws the office line, the name as the <h1> and the portrait',
  )
  check(
    /<p class="photo-caption hp-caption[^"]*"[^>]*>Photo: the candidate at the county fair<\/p>/.test(hero) && /<img class="hp-portrait[^"]*"[^>]*alt="The candidate at the county fair"/.test(hero),
    "Hero · portrait draws the photo's caption as a chip and its alt text from the section (C1)",
  )
  const tiles = sectionsOf(html).find((s) => s.type === 'Countdown')?.html ?? ''
  check(
    /data-variant="tiles"/.test(tiles) && tiles.includes(`data-countdown-ends="${CANDIDATE_DEADLINE}"`) && /<dl class="ct-tiles[^"]*"[^>]*hidden/.test(tiles) && /<time datetime=/.test(tiles),
    'Countdown · tiles writes the deadline and the day, its tiles hidden until the browser counts them',
  )
  check(
    /<p class="kicker ct-eyebrow[^"]*"[^>]*>Election Day<\/p>\s*<h2 class="ct-heading[^"]*"[^>]*>Election Day\. Make your plan to vote\.<\/h2>/.test(tiles) &&
      /<p class="ct-body[^"]*"[^>]*>\s*Early voting runs October 19 to 31 at every county clerk’s office\. <a class="text-link[^"]*" href="https:\/\/vote\.example\.gov\/polling-places"[^>]*>Find where to vote<\/a>/.test(tiles),
    'Countdown · tiles draws the eyebrow over the heading and the body line with its link after it (C1)',
  )
  html = await (await get(origin, at('about'))).text()
  const split = sectionsOf(html).find((s) => s.type === 'Hero')?.html ?? ''
  // Astro writes an empty alt as a bare `alt`; the photo's own media alt is not the section's alt text.
  check(
    /<p class="photo-caption[^"]*"[^>]*>Photo: the candidate at home<\/p>/.test(split) && /<img class="split-image[^"]*"[^>]*\salt(?:="")?[\s>]/.test(split) && !/<img class="split-image[^>]*door-knock/.test(split),
    "Hero · split draws the photo's caption, and an empty alt where the section has no alt text",
  )
  res = await get(origin, at('events'))
  html = await res.text()
  const rail = html.slice(html.indexOf('data-bg-area="sidebar"'))
  check(res.status === 200 && /data-variant="inline"/.test(rail) && rail.includes('class="ci-left') && rail.includes('Two hours this Saturday?'), "Events' Sidebar carries Campaign sidebar: Countdown · inline, then the call to action")
  check(
    /<p class="kicker ci-heading[^"]*"[^>]*>Election Day<\/p>/.test(rail) && !rail.includes('class="ci-title') && /<p class="ci-body[^"]*"[^>]*>\s*<a class="text-link[^"]*"[^>]*>Find where to vote<\/a>/.test(rail),
    'Countdown · inline with no eyebrow sets its heading as the kicker, and draws its link under the day (C5)',
  )
  res = await get(origin, at('endorsements'))
  html = await res.text()
  const wall = sectionsOf(html).find((s) => s.type === 'QuoteStrip' && /data-variant="wall"/.test(s.html))?.html ?? ''
  check(
    res.status === 200 && (wall.match(/class="ew-card/g) ?? []).length === 4 && (wall.match(/ew-said/g) ?? []).length === 1 && wall.includes('class="ew-mark ew-initials'),
    'Endorsements draws QuoteStrip · wall as name cards, the one with words spanning two columns',
  )
  res = await get(origin, at('donate'))
  html = await res.text()
  check(res.status === 200 && /<a\b[^>]*data-bg-donate[^>]*>Donate<\/a>/.test(html) && sectionsOf(html).some((s) => s.type === 'Donate'), 'Donate carries the donation form and the header button (drawn as the current page by template.css)')
  // The comp walk's fixes: the section heads' links the boards draw (C1's All events, C2's All endorsements) and C8's Join card.
  const headLink = (sectionHtml, label) => new RegExp(`<p class="section-head-more"[^>]*>(?:(?!</p>).)*<a href="[^"]*"[^>]*>${label}</a>`, 's').test(sectionHtml)
  html = await (await get(origin, at(''))).text()
  check(headLink(sectionsOf(html).find((s) => s.type === 'EventsList')?.html ?? '', 'All events'), "home's EventsList · list carries All events in its head (C1)")
  html = await (await get(origin, at('about'))).text()
  check(headLink(sectionsOf(html).find((s) => s.type === 'QuoteStrip')?.html ?? '', 'All endorsements'), "Meet the candidate's QuoteStrip · row carries All endorsements in its head (C2)")
  res = await get(origin, at('join'))
  html = await res.text()
  const joinSections = sectionsOf(html)
  const joinLink = /<a\b[^>]*href="([^"]*)"[^>]*>\s*Join the team\s*<\/a>/.exec(joinSections[0]?.html ?? '')?.[1]
  check(
    res.status === 200 &&
      /<h1 class="visually-hidden">Join<\/h1>/.test(html) &&
      joinSections[0]?.type === 'Membership' &&
      /data-variant="card"/.test(joinSections[0].html) &&
      joinSections[0].html.includes('Put your name on the team.') &&
      joinLink === '/join' &&
      joinSections[1]?.type === 'Cta' &&
      /data-variant="card"/.test(joinSections[1].html),
    `Join opens with Membership · card (its Join the team to ${joinLink}), then Cta · card, the page's title kept as its <h1> for screen readers`,
  )
  // The kit layouts drawn to the C boards: C1's event rows and counted issue cards, C3's counted sections, C10's lead post.
  html = await (await get(origin, at(''))).text()
  const homeEvents = sectionsOf(html).find((s) => s.type === 'EventsList')?.html ?? ''
  check(
    (homeEvents.match(/<li class="event-row"/g) ?? []).length === 3 &&
      (homeEvents.match(/class="chip chip-wash"/g) ?? []).length === 3 &&
      (homeEvents.match(/class="button button-2 button-small"[^>]*>\s*(?:RSVP|Get tickets|Details)</g) ?? []).length === 3,
    "home's EventsList · list draws each event as a card with its day, its type as a chip and its button in the quieter solid style (C1)",
  )
  check((sectionsOf(html).find((s) => s.type === 'Issues')?.html.match(/<span class="issue-num"/g) ?? []).length === 3, "home's Issues · cards count their three cards in discs (C1)")
  html = await (await get(origin, at('issues'))).text()
  const longread = sectionsOf(html).find((s) => s.type === 'PlatformPlanks')?.html ?? ''
  check(/<a href="#platform-[^"]+"[^>]*>01 · /.test(longread) && /<span class="longread-num"[^>]*>01<\/span>/.test(longread), 'the platform counts its sections in the jump list and the headings, 01 up, with no numbers typed (C3)')
  html = await (await get(origin, '/blog')).text()
  check(/<article class="post-lead"/.test(html) && (html.match(/<li class="post-row"/g) ?? []).length === 1, 'the news list leads with its newest post and lists the rest as rows (C10)')
  // The comp walk's news and post fixes (C10, C11).
  const filterRow = /<nav class="list-filter"[^>]*>([\s\S]*?)<\/nav>/.exec(html)?.[1] ?? ''
  const chipLabels = [...filterRow.matchAll(/<li><a href="[^"]*"[^>]*>([^<]*)<\/a><\/li>/g)].map((m) => m[1])
  check(
    JSON.stringify(chipLabels) === JSON.stringify(['All', 'Schools', 'Endorsements']),
    `the filter's chips follow the categories' positions, not their labels, and leave the featured category out (${chipLabels.join(', ')})`,
  )
  check(
    /<\/ul>\s*<a class="list-featured" href="\/blog\/category\/press-releases"[^>]*>\s*Press releases\s*<svg/.test(filterRow),
    'the filter row ends with the link to the Press releases category (C10)',
  )
  const head = /<div class="list-head">([\s\S]*?)<nav class="list-filter"/.exec(html)?.[1] ?? ''
  check(/<h1>Blog<\/h1>/.test(head) && /<form class="list-search"/.test(head), "with no intro the list's head is its name, the one <h1>, with the search beside it")
  res = await get(origin, '/blog/category/press-releases')
  html = await res.text()
  check(res.status === 200 && /<a class="list-featured"[^>]*aria-current="page"/.test(html) && html.includes('Open books, line by line'), "on the Press releases list its link is marked as the current page")
  res = await get(origin, '/blog/levy-explained')
  html = await res.text()
  check(
    /<nav class="crumbs" aria-label="Breadcrumb">\s*<a href="\/blog">Blog<\/a><span class="crumbs-sep" aria-hidden="true">›<\/span><span>Schools<\/span><span class="visually-hidden" aria-current="page">The levy, explained<\/span>\s*<\/nav>/.test(html),
    "the post's breadcrumb is its list as a link, then its category, the post named as the current page (C11)",
  )
  check(
    /<ul class="entry-terms" role="list">\s*<li><a class="chip chip-wash" href="\/blog\/category\/schools">Schools<\/a><\/li><li><a class="chip" href="\/blog\/tag\/taxes">Taxes<\/a><\/li>\s*<\/ul>/.test(html) && !html.includes('class="kicker entry-terms'),
    "the post's terms are chips over its title, the category on the wash first, then the tag (C11)",
  )
  const byline = /<div class="byline">([\s\S]*?)<\/div>/.exec(html)?.[1] ?? ''
  check(!plain(byline).includes('Written by') && /<a href="\/authors\/dana-k">Dana K\.<\/a>/.test(byline), 'the byline names the writer without "Written by" (C11)')
  const authorBox = /<div class="author-box">([\s\S]*?)<\/section>/.exec(html)?.[1] ?? ''
  check(
    /<span class="author-box-avatar" aria-hidden="true">DK<\/span>/.test(authorBox) &&
      /<p class="kicker author-box-role">Written by<\/p>\s*<p class="author-box-name"><a href="\/authors\/dana-k">Dana K\.<\/a><\/p>/.test(authorBox) &&
      plain(authorBox).includes('Treasurer.'),
    'the author box: the initials disc, "Written by" as its kicker, the name as its heading, the bio (C11)',
  )
  const more = html.slice(html.indexOf('More from the campaign'))
  check(
    /class="blog-row[^"]*"/.test(more) && /<span class="blog-day-short"[^>]*>Sep 20<\/span>/.test(more) && !/class="post-(?:row|byline)/.test(more),
    "the Sidebar's More from the campaign draws its own rows, each with the short date (C11)",
  )

  // The C-board fix wave: endorsement groups, the donate story's ground and kicker, the events list's rows and line, the type tabs.
  html = await (await get(origin, at('endorsements'))).text()
  const walls = sectionsOf(html).filter((s) => s.type === 'QuoteStrip' && /data-variant="wall"/.test(s.html))
  check(
    walls.length === 3 && walls.map((w) => plain(/<h2\b[^>]*>([\s\S]*?)<\/h2>/.exec(w.html)?.[1] ?? '')).join(' | ') === 'Who stands with the candidate | Elected officials | Neighbors',
    'Endorsements draws each group as its own wall under its heading (C4)',
  )
  html = await (await get(origin, at('donate'))).text()
  const story = sectionsOf(html).find((s) => s.type === 'Donate')?.html ?? ''
  check(
    /data-band="tint"/.test(story) && /data-variant="story"/.test(story) && !/<p class="kicker/.test(story) && /<h2\b/.test(story),
    "Donate · story on the panel band sits on the tint, its form the raised card, with no kicker over the story's headline (C7)",
  )
  html = await (await get(origin, at('events'))).text()
  const agendaHtml = sectionsOf(html).find((s) => s.type === 'EventsList')?.html ?? ''
  check(
    /Times are Mountain Time\. <a class="text-link[^"]*" href="\/events\.ics"[^>]*>Add every event to your calendar<\/a>/.test(agendaHtml) &&
      (agendaHtml.match(/<a class="event-link" href="\/events\/[^"]+"/g) ?? []).length === fixture.data.events.upcoming.length,
    'the events list ends on "Times are Mountain Time." and Add every event to your calendar, and every row links to its event (C5)',
  )
  // One event type: no tabs ("All | Event" filters nothing).
  const types = fixture.data.events.types
  fixture.data.events.types = [{ key: 'blank', label: 'Event', upcoming: fixture.data.events.upcoming.length }]
  let version = fixture.bump(fixture.state.headline)
  let hook = await signedWebhook(origin, version, WEBHOOK_SECRET)
  res = await get(origin, '/events')
  html = await res.text()
  const oneType = sectionsOf(html).find((s) => s.type === 'EventsList' && /class="agenda"/.test(s.html))?.html ?? ''
  check(hook.status === 204 && res.status === 200 && oneType !== '' && !oneType.includes('agenda-tabs'), `with one event type the agenda draws no type tabs (got ${res.status})`)
  fixture.data.events.types = types
  version = fixture.bump(fixture.state.headline)
  hook = await signedWebhook(origin, version, WEBHOOK_SECRET)
  html = await (await get(origin, '/events')).text()
  check(hook.status === 204 && (sectionsOf(html).find((s) => /class="agenda"/.test(s.html))?.html ?? '').includes('agenda-tabs'), 'with more than one type the tabs are back')

  const css = (
    await Promise.all([...html.matchAll(/<link rel="stylesheet" href="(\/_astro\/[^"]+\.css)"/g)].map((m) => get(origin, m[1]).then((r) => r.text())))
  ).join('') + html
  check(
    /--font-display:\s*var\(--site-font-heading,\s*["']?Barlow Condensed/.test(css),
    "with no theme heading face the display face is the template's, Barlow Condensed (template.css sets --font-display)",
  )

  const browser = await headlessChrome(chrome)
  try {
    for (const width of [1440, 375]) {
      await browser.width(width)
      for (const scheme of ['light', 'dark']) {
        const where = `${width} ${scheme}`
        await browser.open(`${origin}${at('portrait')}`, scheme)
        const home = await browser.evaluate(`(() => {
          const tiles = document.querySelector('.ct-tiles')
          const name = document.querySelector('.hp-name')
          const portrait = document.querySelector('.hp-portrait')
          const band = document.querySelector('[data-variant="portrait"]')
          return {
            overflow: document.documentElement.scrollWidth - window.innerWidth,
            tiles: tiles && !tiles.hidden ? [...tiles.querySelectorAll('dd')].map((d) => d.textContent) : null,
            face: name ? getComputedStyle(name).fontFamily : '',
            floor: portrait && band ? Math.round(band.getBoundingClientRect().bottom - portrait.getBoundingClientRect().bottom) : null,
            beside: portrait && name ? portrait.getBoundingClientRect().left > name.getBoundingClientRect().left + 100 : null,
            mode: getComputedStyle(document.body).backgroundColor,
          }
        })()`)
        check(home.overflow <= 0, `${where}: home with Hero · portrait has no horizontal scroll (${home.overflow}px over)`)
        // The deadline is 26 days, 9 hours and 41 minutes after the run started; the minutes move with the run.
        check(home.tiles?.[0] === '26' && home.tiles[1] === '09' && /^[0-4]\d$/.test(home.tiles[2]), `${where}: the tiles count the days, hours and minutes left in the browser (${JSON.stringify(home.tiles)})`)
        check(home.face.startsWith('"Roboto Slab"'), `${where}: the name is set in the site's theme heading face, which wins over the template's (${home.face})`)
        check(home.floor !== null && home.floor <= 12, `${where}: the portrait stands on the band's floor (${home.floor}px)`)
        check(home.beside === (width >= 768), `${where}: the portrait is ${width >= 768 ? 'beside' : 'under'} the words`)
        for (const [slug, selector] of [['', '.sb-name'], ['name-across', '.na-name']]) {
          await browser.open(`${origin}${at(slug)}`, scheme)
          const drawn = await browser.evaluate(`(() => {
            const name = document.querySelector('${selector}')
            const band = name?.closest('.bg-section')
            if (!name || !band) return null
            const words = document.createRange()
            words.selectNodeContents(name)
            const room = band.getBoundingClientRect()
            return {
              overflow: document.documentElement.scrollWidth - window.innerWidth,
              fits: [...words.getClientRects()].every((r) => r.left >= room.left && r.right <= room.right),
              still: band.getAnimations({ subtree: true }).length === 0 && !band.querySelector('[data-motion-control]:not([hidden])'),
            }
          })()`)
          check(drawn !== null && drawn.overflow <= 0 && drawn.fits, `${where}: ${slug || 'home'}'s name fits its band in the theme's own face, with no horizontal scroll (${JSON.stringify(drawn)})`)
          check(drawn.still, `${where}: ${slug || 'home'}'s hero stands still under reduced motion, with no pause button`)
        }
        await browser.open(`${origin}${at('events')}`, scheme)
        const events = await browser.evaluate(`({ overflow: document.documentElement.scrollWidth - window.innerWidth, left: document.querySelector('.ci-left')?.hidden === false ? document.querySelector('.ci-left').textContent : null })`)
        check(events.overflow <= 0 && events.left === '26 days', `${where}: Events has no horizontal scroll and Countdown · inline reads "26 days" (${events.overflow}px over, ${JSON.stringify(events.left)})`)
        const railStart = await browser.evaluate(`(() => {
          const hero = document.querySelector('main [data-type="Hero"]')
          const rail = document.querySelector('.layout-rail')
          const main = document.querySelector('.layout-main')
          if (!hero || !rail || !main) return null
          const [h, r, m] = [hero, rail, main].map((el) => el.getBoundingClientRect())
          return { underHero: r.top >= h.bottom - 1, beside: ${width} < 768 ? r.top >= m.bottom - 1 : Math.abs(r.top - m.top) <= 1 }
        })()`)
        check(railStart !== null && railStart.underHero && railStart.beside, `${where}: the Campaign sidebar starts under the hero, ${width >= 768 ? 'beside' : 'under'} the list (${JSON.stringify(railStart)})`)
        await browser.open(`${origin}${at('endorsements')}`, scheme)
        const endorse = await browser.evaluate(`(() => {
          const said = document.querySelector('.ew-said')
          const card = document.querySelector('.ew-card:not(.ew-said)')
          return { overflow: document.documentElement.scrollWidth - window.innerWidth, ratio: said && card ? said.getBoundingClientRect().width / card.getBoundingClientRect().width : null }
        })()`)
        const wide = width >= 640
        check(
          endorse.overflow <= 0 && endorse.ratio !== null && (wide ? endorse.ratio > 1.9 : Math.abs(endorse.ratio - 1) < 0.01),
          `${where}: Endorsements has no horizontal scroll and the quote card spans ${wide ? 'two columns' : 'the one column'} (${endorse.overflow}px over, ${endorse.ratio?.toFixed(2)}×)`,
        )
        await browser.open(`${origin}${at('donate')}`, scheme)
        const donate = await browser.evaluate(`(() => {
          const b = document.querySelector('.site-header .header-button[data-bg-donate]')
          return { overflow: document.documentElement.scrollWidth - window.innerWidth, fill: b ? getComputedStyle(b).backgroundColor : null }
        })()`)
        check(donate.overflow <= 0 && donate.fill === 'rgba(0, 0, 0, 0)', `${where}: on Donate the header button is an outline, the form's Donate the one gold affordance (${donate.fill})`)
        await browser.open(`${origin}/blog`, scheme)
        const news = await browser.evaluate(`(() => {
          const h1 = document.querySelector('.list-head h1')
          const words = document.querySelector('.list-head-words')
          const search = document.querySelector('.list-head .list-search')
          const filter = document.querySelector('.list-bar')
          if (!h1 || !words || !search || !filter) return null
          const w = words.getBoundingClientRect()
          const q = search.getBoundingClientRect()
          return {
            overflow: document.documentElement.scrollWidth - window.innerWidth,
            size: parseFloat(getComputedStyle(h1).fontSize),
            caps: getComputedStyle(h1).textTransform,
            beside: q.left >= w.right - 1 && Math.abs(q.bottom - w.bottom) <= 2,
            under: q.top >= w.bottom - 1,
            searchWidth: Math.round(q.width),
            rule: getComputedStyle(filter).borderBottomWidth + ' ' + getComputedStyle(filter).borderBottomStyle,
          }
        })()`)
        check(
          news && news.overflow <= 0 && news.caps === 'uppercase' && Math.abs(news.size - (width >= 1440 ? 104 : 64)) <= 1 && (width >= 768 ? news.beside && news.searchWidth <= 270 : news.under) && news.rule === '2px solid',
          `${where}: the news list's name in capitals at C10's size, the search a pill ${width >= 768 ? 'beside it' : 'under it'}, a line under the filter (${JSON.stringify(news)})`,
        )
        await browser.open(`${origin}/blog/levy-explained`, scheme)
        const post = await browser.evaluate(`(() => {
          const box = document.querySelector('.author-box')
          const disc = box?.querySelector('.author-box-avatar')
          const meta = document.querySelector('.rail .blog-meta')
          const probe = document.createElement('i')
          probe.style.background = 'var(--band-tint)'
          document.body.append(probe)
          const tint = getComputedStyle(probe).backgroundColor
          probe.remove()
          const title = document.querySelector('.entry-header h1')
          const entry = document.querySelector('.layout-main .entry')
          const main = document.querySelector('.layout-main')
          return {
            overflow: document.documentElement.scrollWidth - window.innerWidth,
            title: title ? Math.round(parseFloat(getComputedStyle(title).fontSize)) : null,
            start: entry && main ? Math.round(entry.getBoundingClientRect().left - main.getBoundingClientRect().left) : null,
            tinted: box ? getComputedStyle(box).backgroundColor === tint : false,
            disc: disc ? Math.round(disc.getBoundingClientRect().width) + ' ' + getComputedStyle(disc).backgroundImage.startsWith('linear-gradient') : null,
            meta: meta ? meta.innerText.trim() : null,
            metaLines: meta ? Math.round(meta.getBoundingClientRect().height / parseFloat(getComputedStyle(meta).lineHeight)) : null,
          }
        })()`)
        check(
          post.overflow <= 0 && post.title === (width >= 1440 ? 60 : 38) && post.start === 0 && post.tinted && post.disc === '56 true' && post.meta === 'Sep 20' && post.metaLines === 1,
          `${where}: the post's title at C11's size at the start of the main column, the author box on the tint with the large disc, and More from the campaign's rows read "Sep 20" on one line (${JSON.stringify(post)})`,
        )
        // The comp walk's fixes, measured.
        await browser.open(`${origin}${at('portrait')}`, scheme)
        const stripe = await browser.evaluate(`(() => {
          const band = document.querySelector('.hero-portrait')
          const office = document.querySelector('.hp-office')
          const probe = document.createElement('i')
          probe.style.background = 'var(--bg-brand-accent)'
          document.body.append(probe)
          const accent = getComputedStyle(probe).backgroundColor
          probe.remove()
          return { accent, stripe: band ? getComputedStyle(band, '::after').backgroundColor : null, rule: office ? getComputedStyle(office, '::before').backgroundColor : null }
        })()`)
        check(stripe.stripe === 'rgba(0, 0, 0, 0)' && stripe.rule === stripe.accent, `${where}: Hero · portrait draws no stripe under the band, and its office-line rule is the brand's accent (${stripe.stripe}, ${stripe.rule}; accent ${stripe.accent})`)
        await browser.open(`${origin}${at('endorsements')}`, scheme)
        const editorial = await browser.evaluate(`(() => { const p = document.querySelector('.single-quote blockquote p'); return p ? getComputedStyle(p).fontStyle + ' ' + getComputedStyle(p).fontWeight : null })()`)
        check(editorial === 'normal 700', `${where}: QuoteStrip · single sets the editorial upright and bold, template.css over the kit's italic (${editorial})`)
        await browser.open(`${origin}${at('events')}`, scheme)
        const railGap = await browser.evaluate(`(() => {
          const [a, b] = document.querySelectorAll('.rail .bg-section')
          return a && b ? Math.round(b.getBoundingClientRect().top - a.getBoundingClientRect().bottom) : null
        })()`)
        check(railGap !== null && railGap >= 16, `${where}: the Campaign sidebar's Countdown and Cta stand apart (${railGap}px)`)
        // The C-board fix wave, measured.
        await browser.open(`${origin}${at('portrait')}`, scheme)
        const name = await browser.evaluate(`(() => { const n = document.querySelector('.hp-name'); return n ? getComputedStyle(n).fontSize : null })()`)
        if (width < 768) check(name === '58px', `${where}: the portrait's name is set at C9's 58px on a phone (${name})`)
        const issues = await browser.evaluate(`(() => {
          const list = document.querySelector('.issue-cards')
          const cards = list ? [...list.children] : []
          if (!list || cards.length !== 3) return null
          return Math.round(list.getBoundingClientRect().right - cards[2].getBoundingClientRect().right)
        })()`)
        check(issues !== null && issues <= 1, `${where}: home's three issue cards fill their row, no empty track at the right (${issues}px left over)`)
        await browser.open(`${origin}${at('events')}`, scheme)
        const rows = await browser.evaluate(`(() => {
          const row = document.querySelector('.event-row')
          const day = row?.querySelector('.event-day')
          const button = row?.querySelector('.event-action .button')
          if (!row || !day || !button) return null
          const at = (el) => { const r = el.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest('a') }
          const list = document.querySelector('.layout-main > .bg-section')
          const rail = document.querySelector('.layout-rail')
          return {
            day: at(day)?.className ?? null,
            button: at(button)?.className ?? null,
            buttonShare: button.getBoundingClientRect().width / row.getBoundingClientRect().width,
            listTop: list ? getComputedStyle(list).paddingTop : null,
            railTop: rail ? getComputedStyle(rail).paddingTop : null,
          }
        })()`)
        check(rows !== null && rows.day === 'event-link' && /\bbutton\b/.test(rows.button ?? ''), `${where}: a press anywhere on an event row opens the event, the button its own link above it (${JSON.stringify(rows)})`)
        check(width >= 640 ? rows.buttonShare < 0.3 : rows.buttonShare > 0.8, `${where}: the row's button is ${width >= 640 ? 'at the right' : 'the row\'s full width (C9)'} (${rows.buttonShare.toFixed(2)} of the row)`)
        check(rows.listTop === '0px' && (width < 768 || rows.railTop === '0px'), `${where}: under the Hero on its own ground the list ${width >= 768 ? 'and the rail start' : 'starts'} at the Hero's floor, no doubled gap (${rows.listTop}, ${rows.railTop})`)
        await browser.open(`${origin}/events/gotv-dinner`, scheme)
        const map = await browser.evaluate(`(() => {
          const map = document.querySelector('.event-map')
          const column = document.querySelector('.event-words')
          const fallback = document.querySelector('[data-event-map-fallback]')
          if (!map || !column || !fallback) return null
          return { share: map.getBoundingClientRect().width / column.getBoundingClientRect().width, fallback: !fallback.hidden && fallback.getBoundingClientRect().height > 0, overflow: document.documentElement.scrollWidth - window.innerWidth }
        })()`)
        check(map !== null && Math.abs(map.share - 1) < 0.01 && map.fallback && map.overflow <= 0, `${where}: the event's map is the main column's width (C6), and with no tiles to draw it shows the place and its OpenStreetMap link (${JSON.stringify(map)})`)
        await browser.open(`${origin}${at('endorsements')}`, scheme)
        const groups = await browser.evaluate(`(() => {
          const walls = [...document.querySelectorAll('[data-type="QuoteStrip"][data-variant="wall"]')]
          const width = (w) => w.querySelector('.ew-card:not(.ew-said)')?.getBoundingClientRect().width ?? null
          const disc = document.querySelector('.ew-initials')
          return { tops: walls.slice(1).map((w) => getComputedStyle(w).paddingTop), widths: walls.map((w) => Math.round(width(w))), disc: disc ? getComputedStyle(disc).backgroundImage : null }
        })()`)
        check(
          groups.tops.length === 2 && groups.tops.every((t) => t === '0px') && new Set(groups.widths).size === 1 && /linear-gradient/.test(groups.disc ?? ''),
          `${where}: the groups follow on one ground with no doubled gap, their cards one width, the initials on the brand's spruce-to-gold ground (${JSON.stringify(groups)})`,
        )
        await browser.open(`${origin}${at('about')}`, scheme)
        const stats = await browser.evaluate(`(() => {
          const band = document.querySelector('[data-type="StatCards"][data-bleed="contained"]')
          const list = band?.querySelector('.stat-list')
          const hero = document.querySelector('[data-type="Hero"] .bg-section-inner')
          if (!band || !list || !hero) return null
          return { list: Math.round(list.getBoundingClientRect().width), column: Math.round(hero.getBoundingClientRect().width), margin: getComputedStyle(band).marginTop }
        })()`)
        check(stats !== null && Math.abs(stats.list - stats.column) <= 1 && stats.margin === '0px', `${where}: a contained StatCards on the page's own ground is the column's width, no extra margin or inset (C2) (${JSON.stringify(stats)})`)
        await browser.open(`${origin}${at('join')}`, scheme)
        const join = await browser.evaluate(`(() => {
          const card = document.querySelector('.layout-main [data-type="Cta"][data-variant="card"] .cta-card-box')
          const title = document.querySelector('.page-header')
          const button = card?.querySelector('.actions .button')
          if (!card || !button) return null
          const c = card.getBoundingClientRect()
          const b = button.getBoundingClientRect()
          return {
            overflow: document.documentElement.scrollWidth - window.innerWidth,
            align: getComputedStyle(card).textAlign,
            centred: Math.abs((c.left + c.right) / 2 - document.documentElement.clientWidth / 2) <= 1 && Math.abs((b.left + b.right) / 2 - (c.left + c.right) / 2) <= 1,
            titleShown: title ? title.getBoundingClientRect().height > 1 : false,
          }
        })()`)
        check(
          join && join.overflow <= 0 && join.align === 'center' && join.centred && !join.titleShown,
          `${where}: Join's Cta · card is one centred card, its button centred, with no title band over it (${JSON.stringify(join)})`,
        )
      }
    }
  } finally {
    await browser.close()
  }
}
/** At /news, with the intro page's Hero as the list's head (C10): its headline at the list's title size, the search beside its subhead. */
async function checkCandidateNewsIntro(origin, chrome) {
  log('\nCandidate: the news list under its intro (C10)')
  const res = await get(origin, '/news')
  const html = await res.text()
  const head = /<div class="list-head">([\s\S]*?)<nav class="list-filter"/.exec(html)?.[1] ?? ''
  check(
    res.status === 200 && /<h1 class="statement-headline[^"]*"[^>]*>From the party<\/h1>/.test(head) && head.includes('Announcements and the occasional argument.') && /<form class="list-search"[^>]*action="\/news"/.test(head),
    "the intro's Hero is the list's head, its headline the <h1> and its subhead under it, with the search",
  )
  check(head.indexOf('list-search') > head.indexOf('Announcements') && head.indexOf('Hear it from us first') > head.indexOf('list-search'), "the intro's other sections follow the head, before the filter")
  const browser = await headlessChrome(chrome)
  try {
    for (const width of [1440, 375]) {
      await browser.width(width)
      await browser.open(`${origin}/news`, 'light')
      const intro = await browser.evaluate(`(() => {
        const h1 = document.querySelector('.list-head h1')
        const lede = document.querySelector('.list-head .statement-lede')
        const search = document.querySelector('.list-head .list-search')
        if (!h1 || !lede || !search) return null
        const l = lede.getBoundingClientRect()
        const q = search.getBoundingClientRect()
        return {
          overflow: document.documentElement.scrollWidth - window.innerWidth,
          size: parseFloat(getComputedStyle(h1).fontSize),
          caps: getComputedStyle(h1).textTransform,
          gap: Math.round(l.top - h1.getBoundingClientRect().bottom),
          beside: q.left >= l.right - 1 && Math.abs(q.bottom - l.bottom) <= 4,
          under: q.top >= l.bottom - 1,
        }
      })()`)
      check(
        intro && intro.overflow <= 0 && intro.caps === 'uppercase' && Math.abs(intro.size - (width >= 1440 ? 104 : 64)) <= 1 && intro.gap >= 12 && intro.gap <= 20 && (width >= 768 ? intro.beside : intro.under),
        `${width}: the intro's headline at the list's title size, the subhead under it, the search ${width >= 768 ? 'beside the subhead' : 'under it'} (${JSON.stringify(intro)})`,
      )
    }
  } finally {
    await browser.close()
  }
}
// ── end of the candidate template's block ────────────────────────────────────

// ── Main ─────────────────────────────────────────────────────────────────────

// ── The academy template (--template academy) ────────────────────────────────
//
// The academy as BackGold serves it: first-party, the site's Worker reading
// the Content API through its BACKGOLD_API service binding (here a stand-in
// api Worker that forwards to the fixture with the site key), so the visitor
// routes answer and the header offers Sign in (`visitorSignIn`). The
// fixture's organization is an academy on the template's starter
// (withAcademy): its pages at their own addresses, its menus, the course
// type at /courses with the fixture's two courses, and the letter above the
// footer. A visitor signs in through the portal's return leg
// (`/_backgold/visitor?code=`), and the checks read the classroom, the
// courses list, a course's syllabus, a lesson's player and the locked
// lessons' doors signed out and signed in, then save a lesson's progress
// through the page's form, then all of it in a headless Chrome at 1440 and
// 375, light and dark, with no sideways scroll.

const ACADEMY = TEMPLATE_NAME === 'academy'
const SHOTS_FLAG = process.argv.indexOf('--shots')
const SHOTS = SHOTS_FLAG === -1 ? null : resolve(process.argv[SHOTS_FLAG + 1] ?? '.')
const COURSE_TYPE = { key: 'course', singular_label: 'Course', plural_label: 'Courses', routable: true, url_base: 'courses', built_in: true, index: null, fields: [] }
/** The site id the first-party Worker is configured with. */
const ACADEMY_SITE_ID = 'site_e2e_academy'

/** A course's own page is its entry (GET /entries/course/:slug); the lessons are the course's. */
const courseEntry = (c) => ({
  id: c.id, slug: c.slug, type: 'course', title: c.title, summary: c.summary, url: c.url, hero: null, media_url: null, renditions: null,
  publish_at: c.publish_at, updated_at: c.updated_at, terms: [], authors: [], access: c.access, locked: false, lock: null, duration_seconds: null,
})

/** `data` with the course type and `courses`' entries. */
const withCourseEntries = (data, courses) => ({
  ...data,
  types: [...data.types.filter((t) => t.key !== 'course'), COURSE_TYPE],
  entries: { ...data.entries, course: courses.map(courseEntry) },
  entry: { ...data.entry, course: Object.fromEntries(courses.map((c) => [c.slug, { ...courseEntry(c), body: { markdown: '' }, fields: {} }])) },
})

/** `data` as an academy on the academy template's starter (the first-party run's fixture). */
function withAcademy(data, ex) {
  const manifest = JSON.parse(readFileSync(join(TEMPLATE, 'template.json'), 'utf8'))
  const { starter } = manifest
  const signupEmbed = ex.PageResponse.areas.above_footer[0].sections[0].embed
  const fill = (section) => {
    const s = { options: {}, ...structuredClone(section) }
    if (s.type === 'Classroom') s.data = { source: 'courses', items: classroomRows() }
    if (s.type === 'SignupCapture') s.embed = { ...signupEmbed, iframe: signupEmbed.iframe.replace(/[^/]+$/, s.id) }
    if (s.type === 'FormBlock') s.embed = { iframe: `https://api.backgold.com/f/lp_academy_contact/${s.id}`, script: 'https://secure.backgold.com/embed.js' }
    return s
  }
  const letter = starter.sections.find((r) => r.rules.some((rule) => rule.area_key === 'above_footer'))
  const areas = { top_banner: [], sidebar: [], above_footer: letter ? [{ key: letter.key, label: letter.label, from: null, until: null, sections: letter.document.map(fill) }] : [] }
  // The starter Home's hero with a photo, as each of the template's two photo layouts, on a page of its own.
  const heroPage = (variant, band) => {
    const [hero] = starter.pages[0].sections
    const media = { imageUrl: { url: 'https://api.backgold.com/api/lp-assets/a1/hero.webp' } }
    return { slug: `hero-${variant.replace('_', '-')}`, title: variant, sections: [{ ...hero, id: `Hero-${variant}`, variant, band, media, copy: { ...hero.copy, imageAlt: 'A crew at work on a trail', caption: 'A work day' } }] }
  }
  const pages = [...starter.pages, heroPage('marked', 'tint'), heroPage('press_play', 'contrast')].map((p) => {
    const slug = p.slug || 'home'
    const url = p.slug ? `/${p.slug}` : '/'
    const id = `lp_academy_${slug}`
    return {
      summary: { id, slug, title: p.title, url, is_home: slug === 'home', published_at: '2026-10-13T14:00:00.000Z', updated_at: '2026-10-13T14:00:00.000Z', takes_donations: false },
      response: {
        page: { ...ex.PageResponse.page, id, slug, title: p.title, url, is_home: slug === 'home', takes_donations: false, meta: { title: null, description: null, image_url: null } },
        sections: p.sections.map(fill),
        areas,
        legal: data.legal,
      },
    }
  })
  const bySlug = new Map(pages.map((p) => [p.summary.slug, p.response]))
  const withCourses = withCourseEntries(data, ACADEMY_COURSES)
  const { types } = withCourses
  let n = 0
  const menuItem = (item) => ({
    id: `nav_a${++n}`,
    label: item.label,
    kind: item.kind,
    target: { kind: item.kind, ...item.target },
    url:
      item.kind === 'page'
        ? item.target.slug ? `/${item.target.slug}` : '/'
        : item.kind === 'content_list'
          ? `/${types.find((t) => t.key === item.target.type_key)?.url_base ?? item.target.type_key}`
          : null,
    external: false,
    header_button: item.header_button,
    shows_on: item.shows_on,
    children: item.children.map(menuItem),
  })
  return {
    ...withCourses,
    site: { ...data.site, name: 'Your Academy', chrome: { header: { layout: 'bar' }, footer: { ...data.site.chrome.footer, layout: 'columns', blurb: 'Short video courses for people who want to lead where they live.' } } },
    pages: pages.map((p) => p.summary),
    page: (slug) => bySlug.get(slug),
    entryAreas: areas,
    menus: {
      ...data.menus,
      primary: { menu: { key: 'primary' }, items: starter.menus.primary.map(menuItem) },
      footer: { menu: { key: 'footer' }, items: starter.menus.footer.map(menuItem) },
    },
  }
}

/**
 * The built academy on `wrangler dev`, first-party: a copy of the build's
 * deploy config with the BACKGOLD_API service binding to a stand-in api
 * Worker in the same session, which forwards each request to the fixture
 * with the site key. BACKGOLD_SITE_ID names the site; no site key is set.
 * The webhook's secret is in a .dev.vars beside the copy (wrangler reads the
 * one beside the config it is given), so a check can move the content
 * version. `name` names the run's log and its local storage.
 */
async function startFirstPartyWorker(siteDir, fixture, name = 'first-party') {
  const proxyDir = join(work, 'api-proxy')
  mkdirSync(proxyDir, { recursive: true })
  writeFileSync(
    join(proxyDir, 'index.mjs'),
    `export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    const headers = new Headers(request.headers)
    headers.set('Authorization', 'Bearer ' + env.SITE_KEY)
    const body = request.method === 'GET' || request.method === 'HEAD' ? undefined : await request.arrayBuffer()
    return fetch(new URL(url.pathname + url.search, env.FIXTURE_ORIGIN), { method: request.method, headers, body, redirect: 'manual' })
  },
}
`,
  )
  writeFileSync(
    join(proxyDir, 'wrangler.json'),
    JSON.stringify({ name: 'backgold-e2e-api', main: 'index.mjs', compatibility_date: '2026-10-04', vars: { FIXTURE_ORIGIN: fixture.origin, SITE_KEY } }, null, 2),
  )
  const built = JSON.parse(readFileSync(join(siteDir, 'dist/server/wrangler.json'), 'utf8'))
  const config = join(siteDir, 'dist/server/wrangler.first-party.json')
  const port = await freePort()
  writeFileSync(
    config,
    JSON.stringify({
      ...built,
      services: [{ binding: 'BACKGOLD_API', service: 'backgold-e2e-api' }],
      vars: { BACKGOLD_SITE_ID: ACADEMY_SITE_ID, BACKGOLD_API_ORIGIN: fixture.origin, SITE_URL: `http://127.0.0.1:${port}` },
    }),
  )
  writeFileSync(join(siteDir, 'dist/server/.dev.vars'), `BACKGOLD_WEBHOOK_SECRET=${WEBHOOK_SECRET}\n`)
  return startWorker(siteDir, { vars: {}, logFile: join(work, `wrangler-${name}.log`), persist: `.wrangler-e2e-${name}`, configs: [config, join(proxyDir, 'wrangler.json')], port })
}

const COOKIE = `bg_visitor=${ACADEMY_TOKEN}`
const signedIn = (origin, path, init = {}) => get(origin, path, { ...init, headers: { Cookie: COOKIE, ...(init.headers ?? {}) } })
const courseAt = '/courses/reading-the-budget'
const lessonAt = (slug) => `${courseAt}/${slug}`

/** The academy's pages in the HTML, signed out and signed in, and a lesson's progress saved through its form. */
async function checkAcademy(origin, fixture) {
  log('\nAcademy (first-party): the classroom, a course, a lesson and its doors, signed out and signed in')
  let res = await get(origin, '/')
  let html = await res.text()
  const classroom = sectionsOf(html).find((s) => s.type === 'Classroom')?.html ?? ''
  check(res.status === 200 && /data-variant="grid"/.test(classroom) && classroom.includes('Reading the Budget') && classroom.includes('Chapter Officers'), 'home draws the Classroom grid with both courses')
  check(/<p class="kicker">The classroom<\/p>/.test(classroom), 'under the starter’s kicker, The classroom')
  check(/class="header-account-link" href="\/_backgold\/sign-in\?return=%2F"[^>]*>Sign in</.test(html), 'the header offers Sign in, back to this page (visitorSignIn)')
  check(!/data-bg-donate/.test(html) && !/>Donate</.test(html), 'and no Donate anywhere on home: the template adds no donate call')
  const headerMenu = /<nav class="header-bar-menu" aria-label="Header menu">[\s\S]*?<\/nav>/.exec(html)?.[0] ?? ''
  const menuWords = [...headerMenu.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/g)].map((m) => plain(m[1]))
  check(menuWords.join(' · ') === 'Courses · About · Join' && /href="\/join"/.test(headerMenu), `the header menu is Courses · About · Join (${menuWords.join(' · ')})`)
  check(!/\bheader-button\b/.test(html), 'and the header has no button: Join is a menu item (board D1)')
  const footer = /<footer[\s\S]*?<\/footer>/.exec(html)?.[0] ?? ''
  check(['Academy', 'The organization', 'Courses', 'Newsletter', 'Contact'].every((w) => footer.includes(w)), 'the footer lists the Academy’s links and the organization’s')
  const words = /<h1 class="ak-hero-headline"[^>]*>Learn to lead <em[^>]*>where you live\.<\/em><\/h1>/
  check(/hero-marked[^"]*ak-hero-bare/.test(html) && words.test(html), 'home opens with Hero · marked, no photo, the headline’s last words marked')
  for (const [path, variant, own] of [['/hero-marked', 'marked', 'mk-sheet'], ['/hero-press-play', 'press_play', 'data-motion-control="progress line"']]) {
    res = await get(origin, path)
    const hero = sectionsOf(await res.text()).find((s) => s.type === 'Hero')?.html ?? ''
    const images = hero.match(/<img\b[^>]*>/g) ?? []
    check(
      hero.includes(`data-variant="${variant}"`) && hero.includes(own) && words.test(hero) && images.length === 1 && /alt="A crew at work on a trail"/.test(images[0]) && /fetchpriority="high"/.test(images[0]),
      `Hero · ${variant} draws its headline as the <h1> and its photo once, first, with its alt text (${images.join(' ')})`,
    )
  }

  res = await get(origin, '/courses')
  html = await res.text()
  check(res.status === 200 && /<h1[^>]*>Courses<\/h1>/.test(html) && /class="[^"]*list-courses/.test(html) && html.includes('Reading the Budget') && html.includes('Chapter Officers'), '/courses is the course type’s list, drawn as the classroom, every course from GET /courses')

  res = await get(origin, courseAt)
  html = await res.text()
  const rows = (html.match(/class="cs-row /g) ?? []).length
  check(res.status === 200 && rows === 3 && /<h1 class="cs-title[^"]*"[^>]*>Reading the Budget<\/h1>/.test(html) && html.includes('Where the money goes') && html.includes('The levy line') && html.includes('Asking at the hearing'), `a course's page is its syllabus, every lesson in order (${rows} rows)`)
  const courseSignIn = `/_backgold/sign-in?${new URLSearchParams({ return: courseAt, title: 'Reading the Budget' })}`.replace(/&/g, '&amp;')
  check(html.includes(`href="${courseSignIn}"`), "the course's sign-in names the course to the portal")

  res = await get(origin, lessonAt('where-the-money-goes'))
  html = await res.text()
  check(res.status === 200 && /<video\b/.test(html) && /<h1[^>]*>Lesson 1: Where the money goes<\/h1>/.test(html), 'the free lesson draws its player and its title as the <h1>')
  check(!/action="\/_backgold\/progress"/.test(html), 'signed out, it offers no Mark complete')
  const freeVideo = /<video\b[^>]*>/.exec(html)?.[0] ?? ''
  check(
    /\ssrc="[^"]*\/med_where-the-money-goes\.mp4\?size=1080"/.test(freeVideo) && /\sdata-src-720="[^"]*\/med_where-the-money-goes\.mp4\?size=720"/.test(freeVideo) && /\sdata-src-original="[^"]*\/med_where-the-money-goes\.mp4"/.test(freeVideo),
    `the free lesson's player is drawn on its 1080p copy, the 720p one and the original beside it (${freeVideo})`,
  )

  res = await get(origin, lessonAt('the-levy-line'))
  html = await res.text()
  check(res.status === 200 && !/<video\b/.test(html) && html.includes('Sign in with your email to watch') && /<form class="ls-door-form" method="get" action="\/_backgold\/sign-in"/.test(html), 'a lesson for anyone signed in draws its teaser and the sign-in door')
  const levyTitle = 'Lesson 2: The levy line, in Reading the Budget'
  check(html.includes(`name="title" value="${levyTitle}"`), 'the door names the lesson to the portal: "Lesson 2: The levy line, in Reading the Budget"')
  const levySignIn = `/_backgold/sign-in?${new URLSearchParams({ return: lessonAt('the-levy-line'), title: levyTitle })}`.replace(/&/g, '&amp;')
  check(html.includes(`class="header-account-link" href="${levySignIn}"`), "and so does the header's Sign in on the lesson's page")
  res = await get(origin, `/_backgold/sign-in?${new URLSearchParams({ return: lessonAt('the-levy-line'), title: levyTitle, newsletter: '1' })}`)
  const door = new URL(res.headers.get('location') ?? '', 'https://portal.invalid')
  check(
    res.status === 302 && door.pathname === '/site-signin' && door.searchParams.get('title') === levyTitle && door.searchParams.get('newsletter') === '1',
    `the sign-in route carries the title and the newsletter tick to the portal's door (${res.status}, ${door.search})`,
  )
  res = await get(origin, lessonAt('asking-at-the-hearing'))
  html = await res.text()
  check(html.includes('Join to watch') && html.includes(`Lesson 3 is for members of ${ACADEMY_ORG}.`) && /href="\/join"/.test(html), 'a members lesson draws the Join door, naming the organization')

  // The portal's return leg: the code becomes the HttpOnly cookie, back to the path with the notice.
  res = await get(origin, `/_backgold/visitor?code=${ACADEMY_CODE}&return=%2Fcourses`)
  const cookie = res.headers.getSetCookie().find((c) => c.startsWith('bg_visitor=')) ?? ''
  check(res.status === 302 && res.headers.get('location') === '/courses#signed-in' && cookie.startsWith(`bg_visitor=${ACADEMY_TOKEN};`) && /HttpOnly/i.test(cookie), `the return leg sets the visitor's cookie and goes back to the page (${res.status}, ${res.headers.get('location')}, ${cookie})`)
  res = await get(origin, '/_backgold/visitor?code=not-the-code&return=%2F')
  check(res.status === 400 && (await res.text()).includes('That sign-in link has expired'), 'a code the api would not redeem is the expired page')

  res = await signedIn(origin, '/')
  html = await res.text()
  check(/private|no-store/.test(res.headers.get('cache-control') ?? '') && res.headers.get('x-backgold-cache') !== 'HIT', `a signed-in visitor's page is never cached (${res.headers.get('cache-control')}, ${res.headers.get('x-backgold-cache')})`)
  const account = /<div class="header-account"[^>]*>[\s\S]*?<\/div>/.exec(html)?.[0] ?? ''
  check(/<span class="header-account-name"[^>]*>Robin<\/span>/.test(account) && /href="\/_backgold\/sign-out\?return=%2F"/.test(account), `signed in, the header names the visitor and offers Sign out (${account.replace(/\s+/g, ' ')})`)
  const standing = /You have finished[^.]*\./.exec(plain(html))?.[0]
  check(standing === 'You have finished 0 of 2 courses and have 1 under way.', `the classroom says where the visitor stands (${standing})`)
  check(/<progress class="ac-bar"/.test(sectionsOf(html).find((s) => s.type === 'Classroom')?.html ?? ''), 'and the course under way carries its bar')

  res = await signedIn(origin, courseAt)
  html = await res.text()
  const weekday = WEEKDAYS[new Date(ACADEMY_FINISHED_AT).getUTCDay()]
  check(plain(html).includes(`Lesson 1 finished on ${weekday}`), `the course head says when the newest lesson was finished ("Lesson 1 finished on ${weekday}")`)
  check(/>Continue · Lesson 2</.test(html), 'and Continue opens the next lesson')

  res = await signedIn(origin, lessonAt('the-levy-line'))
  html = await res.text()
  check(/<video\b/.test(html) && !html.includes('Sign in with your email to watch'), 'signed in, the lesson for anyone signed in opens its player')
  check(/action="\/_backgold\/progress"/.test(html) && /name="return" value="\/courses\/reading-the-budget\/the-levy-line"/.test(html), 'with Mark complete, a form that comes back to the lesson')
  check(plain(html).includes('Picks up at 1:12, where you stopped.'), 'and picks up where the visitor stopped')
  res = await signedIn(origin, lessonAt('asking-at-the-hearing'))
  html = await res.text()
  check(html.includes('Join to watch') && html.includes('You are signed in as Robin'), 'the members lesson still draws the Join door, naming who is signed in')

  // The page without its script: the form posts, the Worker saves it and sends the visitor back.
  const form = new URLSearchParams({ course: 'reading-the-budget', lesson: 'the-levy-line', completed: 'true', return: lessonAt('the-levy-line') })
  res = await signedIn(origin, '/_backgold/progress', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: origin }, body: form.toString() })
  check(res.status === 303 && res.headers.get('location') === lessonAt('the-levy-line'), `Mark complete without the script saves and comes back to the lesson (${res.status}, ${res.headers.get('location')})`)
  const saved = fixture.state.progress.at(-1)
  check(saved?.lesson === 'the-levy-line' && saved.completed === true, `the api was told the lesson is finished (${JSON.stringify(saved)})`)
  res = await signedIn(origin, lessonAt('the-levy-line'))
  html = await res.text()
  check(/<form method="post" action="\/_backgold\/progress" data-complete="true" hidden/.test(html), 'and the lesson now reads Completed')
  res = await get(origin, '/_backgold/progress', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: 'https://evil.example', Cookie: COOKIE }, body: form.toString() })
  check(res.status === 403, `a form from another site is refused (${res.status})`)
  res = await get(origin, '/_backgold/progress', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: origin }, body: form.toString() })
  check(res.status === 303 && res.headers.get('location') === `/_backgold/sign-in?return=${encodeURIComponent(lessonAt('the-levy-line'))}`, `without the cookie the form goes to the sign-in door, back to the lesson (${res.headers.get('location')})`)
  // Put the lesson back, for the look checks.
  await signedIn(origin, '/_backgold/progress', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin }, body: JSON.stringify({ course: 'reading-the-budget', lesson: 'the-levy-line', completed: false }) })
}

/** The academy in Chrome at 1440 and 375, light and dark, signed out then signed in. */
async function checkAcademyLook(origin, chrome) {
  log('\nAcademy: the classroom, the courses list, a course, a lesson and its doors in Chrome at 1440 and 375, light and dark')
  if (SHOTS) mkdirSync(SHOTS, { recursive: true })
  const browser = await headlessChrome(chrome)
  try {
    for (const width of [1440, 375]) {
      await browser.width(width)
      for (const scheme of ['light', 'dark']) {
        const where = `${width} ${scheme}`
        const look = async (path, name, expression) => {
          await browser.open(`${origin}${path}`, scheme)
          const at = await browser.evaluate('location.pathname')
          check(at === path.replace(/[?#].*$/, ''), `${where}: Chrome is on ${path} (${at})`)
          const found = await browser.evaluate(`(() => ({ overflow: document.documentElement.scrollWidth - window.innerWidth, dark: document.documentElement.dataset.theme ?? null, value: (${expression})() }))()`)
          check(found.overflow <= 0, `${where}: ${name} has no horizontal scroll (${found.overflow}px over)`)
          if (SHOTS) await browser.shot(join(SHOTS, `${name}-${width}-${scheme}.png`))
          return found.value
        }
        await browser.clearCookies()
        const home = await look('/', 'home-signed-out', `() => ({
          cards: document.querySelectorAll('[data-type="Classroom"] .cr-card').length,
          signIn: [...document.querySelectorAll('.site-header a')].some((a) => a.textContent.trim() === 'Sign in'),
          bg: getComputedStyle(document.body).backgroundColor,
        })`)
        check(home.cards >= 2 && home.signIn, `${where}: home draws the classroom's cards and the header's Sign in (${JSON.stringify(home)})`)
        const list = await look('/courses', 'courses', `() => document.querySelectorAll('.list-courses .cr-card').length`)
        check(list >= 2, `${where}: /courses draws both courses (${list})`)
        const syllabus = await look(courseAt, 'course-signed-out', `() => ({ rows: document.querySelectorAll('.cs-row').length, h1: document.querySelector('h1')?.textContent.trim() })`)
        check(syllabus.rows === 3 && syllabus.h1 === 'Reading the Budget', `${where}: the course's syllabus lists its three lessons (${JSON.stringify(syllabus)})`)
        const door = await look(lessonAt('the-levy-line'), 'lesson-door-sign-in', `() => {
          // A computed colour as sRGB bytes, through a canvas (color-mix answers in color(srgb …)).
          const rgb = (css) => {
            const c = document.createElement('canvas').getContext('2d')
            c.fillStyle = css
            c.fillRect(0, 0, 1, 1)
            return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3)
          }
          const lum = (bytes) => bytes.map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0)
          const words = document.querySelector('.ls-teaser .ls-veil p')
          const ground = document.querySelector('.ls-teaser')
          const [a, b] = [lum(rgb(getComputedStyle(words).color)), lum(rgb(getComputedStyle(ground).backgroundColor))]
          return { door: !!document.querySelector('.ls-door .ls-door-form'), video: !!document.querySelector('video'), teaser: Math.round(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)) * 100) / 100 }
        }`)
        check(door.door && !door.video, `${where}: the locked lesson draws its sign-in door, no player (${JSON.stringify(door)})`)
        check(door.teaser >= 4.5, `${where}: the teaser's words read at AA on its ground (${door.teaser}:1)`)
        const free = await look(lessonAt('where-the-money-goes'), 'lesson-free', `() => document.querySelector('video')?.getAttribute('src') ?? null`)
        const size = width <= 768 ? 720 : 1080
        check(free?.endsWith(`/med_where-the-money-goes.mp4?size=${size}`), `${where}: the free lesson plays its ${size}p copy (${free})`)

        // Signed in through the portal's return leg, as a browser follows it.
        await browser.open(`${origin}/_backgold/visitor?code=${ACADEMY_CODE}&return=%2F`, scheme)
        const back = await browser.evaluate('location.pathname + location.hash')
        check(back === '/#signed-in', `${where}: the return leg lands on the page with the signed-in notice (${back})`)
        const mine = await look('/', 'home-signed-in', `() => ({ name: document.querySelector('.site-header .header-account-name')?.textContent.trim() ?? null, bars: document.querySelectorAll('[data-type="Classroom"] .ac-bar').length })`)
        check(mine.name === 'Robin' && mine.bars >= 1, `${where}: signed in, the header names the visitor (${JSON.stringify(mine)})`)
        await look(courseAt, 'course-signed-in', `() => null`)
        const player = await look(lessonAt('the-levy-line'), 'lesson-player', `() => {
          const video = document.querySelector('video')
          const main = document.querySelector('.layout-main')
          return { video: !!video, fits: video && main ? video.getBoundingClientRect().width <= main.getBoundingClientRect().width + 1 : null, complete: !!document.querySelector('.ls-complete form:not([hidden]) button') }
        }`)
        check(player.video && player.fits && player.complete, `${where}: the lesson's player fits its column, Mark complete under it (${JSON.stringify(player)})`)
        const joinDoor = await look(lessonAt('asking-at-the-hearing'), 'lesson-door-join', `() => document.querySelector('.ls-door .ls-door-title')?.textContent.trim() ?? null`)
        check(joinDoor === 'Join to watch', `${where}: the members lesson draws the Join door (${joinDoor})`)
      }
    }
  } finally {
    await browser.clearCookies().catch(() => {})
    await browser.close()
  }
}

async function main() {
  // Before the long build: --lighthouse or the party template without a Chrome fails now, never skips.
  const chrome = LIGHTHOUSE || PARTY || PETITION_DRIVE || CANDIDATE || ACADEMY ? chromeBin(LIGHTHOUSE ? '--lighthouse' : `--template ${TEMPLATE_NAME}`) : null
  // The starter's run uses a Chrome when $CHROME_BIN names one: the checks that need a browser (a page's script, the bot check) run only then.
  const starterChrome = TEMPLATE_NAME === 'astro-starter' && process.env.CHROME_BIN && existsSync(process.env.CHROME_BIN) ? process.env.CHROME_BIN : null
  work = mkdtempSync(join(tmpdir(), 'backgold-starter-e2e-'))
  log(`Working directory: ${work} (${TEMPLATE_PATH ?? `templates/${TEMPLATE_NAME}`})`)
  const packDir = join(work, 'pack')
  const siteDir = join(work, 'site')
  mkdirSync(packDir)
  const tarballs = buildAndPack(packDir)
  installTemplate(siteDir, tarballs)

  log('\nBuild output')
  const firstBuild = builtId(siteDir)
  check(/^[0-9a-f]{12}$/.test(firstBuild), `the build carries a 12-hex build id (${firstBuild})`)
  const leaked = filesUnder(join(siteDir, 'dist')).filter((f) => readFileSync(f, 'utf8').includes(BUILD_CANARY))
  check(leaked.length === 0, `the build machine's environment is not in the built Worker${leaked.length ? ` (found in ${leaked.join(', ')})` : ''}`)

  if (ON_KIT) await checkFirstPartyLive(siteDir)

  const examples = await loadExamples()
  if (PARTY) checkFirstPartyFonts(siteDir, examples.SiteResponse.site.theme)
  const disclaimer = examples.SiteResponse.legal.disclaimer
  const kitchen = await kitchenSink()
  checkSectionsMap(kitchen.blocks, kitchen.areaBlocks, kitchen.kitOnly)
  // --serve --news (and --serve --template candidate, with the intro the seed writes, C10): the organization at /news.
  const fixture = await startFixture(examples, kitchen.sections, SERVE_NEWS ? 'news' : 'blog')
  log(`Fixture Content API: ${fixture.origin}`)
  // --serve with CONVENTION_JSON=<file>: the candidate forum answers that
  // convention read (a GET /events/<slug>/convention answer saved from an
  // api) in place of the contract's example, to look at a convention of
  // another shape.
  if (SERVE && process.env.CONVENTION_JSON) {
    const saved = JSON.parse(readFileSync(process.env.CONVENTION_JSON, 'utf8'))
    const read = saved.convention ?? saved
    // A read saved from an api older than the speakers' `bio` and the sponsors' `purchase_url` answers them null, as such an api's would read.
    const convention = {
      ...read,
      id: 'evt_w1',
      slug: 'candidate-forum',
      program: { ...read.program, speakers: read.program.speakers.map((sp) => ({ ...sp, bio: sp.bio ?? null })) },
      sponsors: { ...read.sponsors, purchase_url: read.sponsors.purchase_url ?? null },
    }
    fixture.data.events.conventions['candidate-forum'] = { convention }
  }
  // --serve with CONVENTION_ORG_URL: the organization's own address (GET /site `org_url`), the convention site's footer's link to its host.
  if (SERVE && process.env.CONVENTION_ORG_URL) fixture.data.orgUrl = process.env.CONVENTION_ORG_URL
  if (SERVE && process.env.CONVENTION_EVENT_JSON) {
    const saved = JSON.parse(readFileSync(process.env.CONVENTION_EVENT_JSON, 'utf8'))
    // The event keeps the fixture's slug and id, so the convention read and the site's binding still find it.
    const { slug: _slug, id: _id, ...fields } = saved.event ?? saved
    fixture.data.events.fields = { 'candidate-forum': fields }
  }
  if (SERVE && process.env.CONVENTION_PAGES_JSON) withWrittenPages(fixture, examples, JSON.parse(readFileSync(process.env.CONVENTION_PAGES_JSON, 'utf8')))
  // ── petition-drive (begin) ──
  // --serve: home and /petition are the drive's starter pages, under its menus; a JSON brand
  // in PETITION_DRIVE_BRAND ({ primary_color, secondary_color, accent_color,
  // logo_url }) replaces the fixture's brand, and the fixture's saved theme is
  // dropped so the template's own faces show: the drive in another
  // organization's colours.
  if (PETITION_DRIVE && SERVE) {
    const drive = petitionDriveFixture(fixture)
    const own = fixture.data.page
    fixture.data.page = (slug, headline) => drive.pages.get(slug) ?? own(slug, headline)
    fixture.data.pages = drive.list(fixture.data.pages)
    fixture.data.menus = { ...fixture.data.menus, ...drive.menus }
    if (process.env.PETITION_DRIVE_BRAND) {
      fixture.data.site.brand = { ...fixture.data.site.brand, ...JSON.parse(process.env.PETITION_DRIVE_BRAND) }
      fixture.data.site.theme = null
    }
  }
  // ── petition-drive (end) ──
  // ── unlabeled (begin) ──
  // --serve: her site as the starter seeds it (unlabeledFixture): every
  // starter page at its slug, her menus, her two areas, her brand and
  // socials, pinned dark, so it can be looked at against boards U1, U6–U9.
  if (UNLABELED && SERVE) unlabeledFixture(fixture)
  // ── unlabeled (end) ──
writeFileSync(join(siteDir, '.dev.vars'), `BACKGOLD_SECRET_KEY=${SECRET_KEY}\nBACKGOLD_WEBHOOK_SECRET=${WEBHOOK_SECRET}\n`)

  // SITE_URL is the Worker's own address, so canonicals point at the page Lighthouse reads.
  const configuredVars = (origin) => ({ BACKGOLD_SITE_KEY: SITE_KEY, BACKGOLD_API_ORIGIN: fixture.origin, SITE_URL: origin })
  const configured = await startWorker(siteDir, { vars: configuredVars, logFile: join(work, 'wrangler-configured.log') })
  if (SERVE) {
    log(`\nServing ${configured.origin} (fixture api ${fixture.origin}). Ctrl-C to stop.`)
    log(`After rebuilding ${siteDir}: curl -X POST ${fixture.origin}/__bump && curl -X POST -H 'Authorization: Bearer ${WEBHOOK_SECRET}' ${configured.origin}/api/backgold/revalidate`)
    log(`The stream (${fixture.state.live}): curl -X POST '${fixture.origin}/__live?state=live' (or upcoming, off), then the same revalidate`)
    log(`The convention at /events/candidate-forum: curl -X POST '${fixture.origin}/__convention?phase=after' (or announced, on_sale, sold_out, during; or ?shape=thin|full); its page is never stored, so a reload shows it`)
    log(`A convention site: curl -X POST '${fixture.origin}/__site-event?slug=candidate-forum' (?slug= unbinds), then the bump and revalidate above`)
    log(`The bills at /bills: curl -X POST '${fixture.origin}/__bills?published=none' (or all; ?page=1 pages the two), then the bump and revalidate above`)
    await new Promise(() => {})
  }
  try {
    await checkConfigured(configured.origin, fixture, disclaimer)
    await checkKitchenSink(configured.origin, kitchen, disclaimer)
    if (TEMPLATE_NAME === 'astro-starter') await checkEverySection(configured.origin)
    if (MEMBERSHIP_PAGE) await checkMembershipOffers(configured.origin, chrome)
    if (TEMPLATE_NAME === 'astro-starter') await checkPartnerVisitor(configured.origin, fixture)
    if (TEMPLATE_NAME === 'astro-starter') await checkStarterSections(configured.origin, fixture, starterChrome)
    if (TEMPLATE_NAME === 'astro-starter') await checkStarterCourses(configured.origin, fixture, starterChrome)
    if (TEMPLATE_NAME === 'astro-starter') await checkStarterConvention(configured.origin, fixture, starterChrome)
    if (TEMPLATE_NAME === 'astro-starter') await checkStarterStore(configured.origin, fixture, starterChrome)
    if (TEMPLATE_NAME === 'astro-starter') await checkStarterVolunteer(configured.origin, fixture, starterChrome)
    if (TEMPLATE_NAME === 'astro-starter') await checkStarterEvents(configured.origin, fixture, starterChrome)
    if (PARTY) await checkPartyBoards(configured.origin, fixture)
    if (PARTY) await checkPartyMap(configured.origin, fixture)
    if (PARTY) await checkPartyUnwired(configured.origin)
    if (PARTY) await checkPartyChrome(configured.origin)
    if (PARTY) await checkPartyLook(configured.origin, fixture, chrome)
    // ── petition-drive (begin) ──
    if (PETITION_DRIVE) await checkPetitionDrive(configured.origin, fixture, chrome)
    // ── petition-drive (end) ──
    if (CANDIDATE) await checkCandidateLook(configured.origin, chrome, fixture)
    if (NONPROFIT) await checkNonprofit(configured.origin)
    if (BUSINESS) await checkBusiness(configured.origin)
    if (PARTY || NONPROFIT) await checkVolunteer(configured.origin, fixture)
    if (TEMPLATE_NAME === 'astro-starter' || ON_KIT) await checkBills(configured.origin, fixture, PARTY ? chrome : null)
    if (ON_KIT) await checkWatchLive(configured.origin, fixture)
    if (ON_KIT) await checkStore(configured.origin, fixture)
    if (ON_KIT) await checkDoorsWithKey(configured.origin)
    if (ON_KIT) await checkConvention(configured.origin, fixture, PARTY ? chrome : null)
    if (ON_KIT) await checkConventionSite(configured.origin, fixture, PARTY ? chrome : null, examples)
    await checkSitePreview(configured.origin, fixture, chrome)
    if (PARTY || CANDIDATE) await checkStoreCart(configured.origin, chrome)
    if (LIGHTHOUSE) await checkLighthouse(configured.origin, chrome, fixture)
  } finally {
    await killTree(configured.child)
  }

  // Follow this bill, first-party, on its own Worker, fixture and local KV:
  // its checks move the content version, which the Workers above and below
  // must not see move.
  const followRun = TEMPLATE_NAME === 'astro-starter' || ON_KIT
  if (followRun) {
    const followFixture = await startFixture(examples, kitchen.sections, 'blog')
    log(`Fixture Content API for Follow this bill: ${followFixture.origin}`)
    // The party run has Chrome; the starter's run has one when $CHROME_BIN names it.
    await checkBillFollow(siteDir, followFixture, PARTY ? chrome : starterChrome)
  }

  // The modules and the doors, first-party, on their own Worker, fixture and local KV.
  if (ON_KIT) {
    const doorsFixture = await startFixture(examples, kitchen.sections, 'blog', { modules: MODULE_VERSIONS[0] })
    log(`Fixture Content API for the modules and the doors: ${doorsFixture.origin}`)
    await checkModulesAndDoors(siteDir, doorsFixture, chrome)
  }

  // The academy first-party, on its own Worker, fixture and local KV.
  if (ACADEMY) {
    const academyFixture = await startFixture(examples, kitchen.sections, 'blog', { academy: true })
    log(`Fixture Content API for the academy: ${academyFixture.origin}`)
    const firstParty = await startFirstPartyWorker(siteDir, academyFixture)
    try {
      await checkAcademy(firstParty.origin, academyFixture)
      await checkAcademyLook(firstParty.origin, chrome)
    } finally {
      await killTree(firstParty.child)
    }
  }

  // A second organization, at /news, on its own Worker and its own local KV.
  const newsFixture = await startFixture(examples, kitchen.sections, 'news')
  log(`Fixture Content API at /news: ${newsFixture.origin}`)
  const atNews = await startWorker(siteDir, {
    vars: (origin) => ({ BACKGOLD_SITE_KEY: SITE_KEY, BACKGOLD_API_ORIGIN: newsFixture.origin, SITE_URL: origin }),
    logFile: join(work, 'wrangler-news.log'),
    persist: '.wrangler-e2e-news',
  })
  try {
    await checkNewsBase(atNews.origin, newsFixture)
    if (CANDIDATE) await checkCandidateNewsIntro(atNews.origin, chrome)
    if (BUSINESS) await checkBusinessJournal(atNews.origin, newsFixture)
  } finally {
    await killTree(atNews.child)
  }

  const unconfigured = await startWorker(siteDir, { vars: { BACKGOLD_API_ORIGIN: fixture.origin }, logFile: join(work, 'wrangler-setup.log') })
  try {
    await checkSetup(unconfigured.origin)
  } finally {
    await killTree(unconfigured.child)
  }
  // A code deploy: the same template built again, served over the same edge
  // cache at the same content version, must not serve the first build's pages.
  log('\nA second build')
  run('npm', ['run', 'build'], siteDir)
  const secondBuild = builtId(siteDir)
  check(/^[0-9a-f]{12}$/.test(secondBuild) && secondBuild !== firstBuild, `a second build carries a different build id (${firstBuild} then ${secondBuild})`)
  // No SITE_URL this time: each Host the site is asked under must get its own cached pages.
  const redeployed = await startWorker(siteDir, {
    vars: { BACKGOLD_SITE_KEY: SITE_KEY, BACKGOLD_API_ORIGIN: fixture.origin },
    logFile: join(work, 'wrangler-redeployed.log'),
  })
  try {
    let res = await get(redeployed.origin, '/')
    await res.text()
    check(res.status === 200 && res.headers.get('x-backgold-cache') === 'MISS', `the redeployed Worker renders home afresh (X-Backgold-Cache: ${res.headers.get('x-backgold-cache')})`)
    res = await get(redeployed.origin, '/')
    await res.text()
    check(res.headers.get('x-backgold-cache') === 'HIT', 'and caches its own render (HIT on the next read)')

    const canonical = (html) => /<link rel="canonical" href="([^"]+)"/.exec(html)?.[1]
    const forged = await getWithHost(redeployed.origin, '/endorsements', 'attacker.example')
    const plain = await get(redeployed.origin, '/endorsements')
    const plainHtml = await plain.text()
    check(
      !canonical(plainHtml)?.includes('attacker.example') && plain.headers.get('x-backgold-cache') === 'MISS',
      `without SITE_URL a page rendered for another Host is not served to this one (forged Host: ${forged.cache}, ${canonical(forged.body)}; then ${plain.headers.get('x-backgold-cache')}, ${canonical(plainHtml)})`,
    )
  } finally {
    await killTree(redeployed.child)
  }

  const workerLog = ['configured', 'news', 'setup', 'redeployed', ...(followRun ? ['follow'] : []), ...(ON_KIT ? ['doors'] : []), ...(ACADEMY ? ['first-party'] : [])].map((name) => readFileSync(join(work, `wrangler-${name}.log`), 'utf8')).join('')
  check(!workerLog.includes(SECRET_KEY) && !workerLog.includes(WEBHOOK_SECRET), 'no secret reached the Worker log')
  log('\nAll checks passed.')
}

async function cleanup() {
  await Promise.all([...children].map(killTree))
  for (const server of servers) server.close()
  servers.clear()
  if (!work) return
  if (KEEP) log(`Kept: ${work}`)
  else rmSync(work, { recursive: true, force: true })
}

for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
  process.on(signal, () => {
    cleanup().finally(() => process.exit(130))
  })
}

try {
  await main()
} catch (error) {
  process.exitCode = 1
  if (error instanceof CheckFailed) log(`\nFAILED: ${error.message}`)
  else log(`\nERROR: ${error instanceof Error ? error.stack : String(error)}`)
  if (work) log(`Logs: ${work}/wrangler-*.log${KEEP ? '' : ' (rerun with --keep to look at them)'}`)
} finally {
  await cleanup()
}
