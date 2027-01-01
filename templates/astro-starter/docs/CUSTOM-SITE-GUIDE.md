# Build a custom site on BackGold

This guide takes you from a finished design (a mock, a Claude artifact, a
Figma file) to a site that runs on BackGold hosting and that the organization
can keep editing in BackGold. It is written for a designer-developer working
with a coding agent. The agent's own instructions are in
[`.claude/skills/backgold-custom-site/SKILL.md`](../.claude/skills/backgold-custom-site/SKILL.md);
this file is the reference both of you read.

The [README](../README.md) covers the other way to run this project, on a
Cloudflare account of your own with site keys. Everything here is about
BackGold hosting and the `backgold` command.

Contents:

1. [What a custom site is](#1-what-a-custom-site-is)
2. [What you need](#2-what-you-need)
3. [Start the project](#3-start-the-project)
4. [The project, file by file](#4-the-project-file-by-file)
5. [How content arrives](#5-how-content-arrives)
6. [Turn a design into a site](#6-turn-a-design-into-a-site)
7. [The /preview route](#7-the-preview-route)
8. [Develop locally](#8-develop-locally)
9. [Deploy, preview, promote, roll back](#9-deploy-preview-promote-roll-back)
10. [Connect a domain](#10-connect-a-domain)
11. [Working for clients](#11-working-for-clients)
12. [Finished-site checklist](#12-finished-site-checklist)
13. [Troubleshooting](#13-troubleshooting)

## 1. What a custom site is

A BackGold site is drawn in one of four ways. The site's **Developer** page
in BackGold names the one in use.

| Mode | Who draws the pages | Whose code |
| --- | --- | --- |
| Hosted by BackGold | BackGold's own renderer | BackGold's |
| Template | One of BackGold's templates (party, candidate, academy, nonprofit and the rest) | BackGold's, shared by every site on the template |
| Built elsewhere | A site on someone else's hosting, reading with site keys | Yours, on your hosting (the README's path) |
| **Custom** | Your own build, pushed to BackGold with the `backgold` command | Yours, on BackGold hosting |

A custom site is an Astro project you own. You build it, `backgold deploy`
uploads the build, and BackGold runs it as a Worker for that one site. The
organization still writes its pages, menus, posts, events and brand in
BackGold; your code reads them and draws them your way. You need no
Cloudflare account, no KV namespace and no site keys in production.

A template site becomes a custom site directly: you take the template's
source (or this starter), get a deploy token, deploy, and promote. The first
deploy you make live flips the site to custom. From then on changes to
BackGold's templates no longer reach it. Its pages, content and domain stay
as they are, and the Developer page can switch it back (**Go back to the
… template**, or **Switch to BackGold hosting**).

### When a template is the better choice

Stay on a template when:

- the design is a template's look with the organization's colors, fonts and
  logo. Those are settings in BackGold, not code;
- nobody will maintain the code. A custom site stops receiving template
  improvements on the day it goes live, so new section layouts and fixes are
  yours to write from then on;
- the organization wants to choose between several layouts of a section in
  BackGold. The templates draw several for many types; the starter draws one
  plain layout of most, and any other is yours to write;
- the organization has no domain of its own to put the site on. A custom
  site is served only on a verified custom domain
  ([section 10](#10-connect-a-domain)).

Go custom when the design has its own structure, type and motion that no
template's layouts reach, and someone will own the code.

### What makes a custom site finished

Three rules decide whether a custom site is done. They are BackGold's rules
for every custom site; nothing in the deploy checks them for you.

1. **Every address the site serves is a BackGold page made of sections**, so
   the organization can edit it in BackGold. Entries are the exception:
   posts, episodes, courses, events, products, volunteer shifts, bills and
   other records have their own editors, and your code draws them from their
   own reads. A site that hard-codes its pages is not finished.
2. **`/preview` draws drafts exactly as the live site would.** BackGold's
   page editor shows your site's own `/preview` route in a frame beside the
   editor. A placeholder there passes BackGold's check and shows the editor
   the wrong thing ([section 7](#7-the-preview-route)).
3. **Money and consent stay with BackGold.** Donations, forms, petitions,
   RSVPs, convention registrations, sign-ups, polls and advocacy modules
   arrive as frames. The store's checkout, booking a meeting and joining as a
   member are pages of BackGold's that your site links to. You style around
   the frames, follow the links, and never rebuild either.

## 2. What you need

- **Node 22.12 or later.**
- **The packages**, already in this project's `package.json`:
  [`@backgold/astro`](https://www.npmjs.com/package/@backgold/astro) (the
  integration, the middleware, the components),
  [`@backgold/content`](https://www.npmjs.com/package/@backgold/content)
  (the typed client) and, as a dev dependency,
  [`@backgold/cli`](https://www.npmjs.com/package/@backgold/cli) (the
  `backgold` command). They need Astro 7 and `@astrojs/cloudflare` 14.
- **An organization with custom sites on.** Turn them on in BackGold: on a
  template site, open the site's **Overview** and find **A design of your
  own**; on any other site, open its **Developer** page. The card shows the
  monthly price, which comes out of the organization's credits, and what
  turning on today takes. It takes a member whose role can edit
  **Settings**. Without custom sites no deploy token can be made and every
  deploy and promote is refused (`NOT_ENTITLED`, exit code 3).
- **A site in BackGold** that is Hosted by BackGold or on a template. A site
  set to **Built elsewhere** takes no deploy (`SITE_MODE`).
- **A deploy token for that site.** In BackGold open **Sites**, choose the
  site, then **Developer**. Under **Deploys → Deploy tokens** press **Make a
  token**, give it a **Name** (name it for where it will live, so you know
  which one to revoke) and, if you like, **Expires after** a number of days.
  The token starts with `bg_deploy_`, is shown once, and opens only that one
  site. Making one takes an owner, an admin, or a member whose role can edit
  **Reach** ([section 11](#11-working-for-clients)).
- **A domain for the site**, connected in BackGold before you make your
  first deploy live ([section 10](#10-connect-a-domain)).

Keep the token in the environment variable `BACKGOLD_DEPLOY_TOKEN`: in your
shell, a password manager, or your CI's secret variables. It is never
written to a file by the CLI, and it must never be committed.

## 3. Start the project

Two starting points. Pick by how much of the look you intend to replace.

### From the starter

Use the starter when the design is your own from the ground up. Every file
that draws anything is in `src/` and is yours.

```bash
git clone https://github.com/BackGoldHQ/backgold-starter.git juniper-bakehouse-site
cd juniper-bakehouse-site
git remote set-url origin <your repository's URL>
npm install
npx backgold link
```

Never push to `BackGoldHQ/backgold-starter` itself: it is a mirror, and
anything pushed there is overwritten.

`link` asks for the deploy token (it is not shown as you type), checks it
with BackGold and fills in `backgold.json`:

```json
{ "site": "<the site's id>", "api": "https://api.backgold.com" }
```

Commit `backgold.json`; it holds nothing secret. `npx backgold whoami` shows
the site and scopes the token in your environment opens, and warns when
`backgold.json` names a different site.

### From a template, with eject

Use `eject` when the site is on one of BackGold's templates today and the
design is that template with changes.

```bash
npx @backgold/cli eject --from party ./juniper-bakehouse-site
cd juniper-bakehouse-site
npm install
npx backgold link        # skipped when eject already linked it
```

`eject` writes the template's source into the directory (default
`./<key>-site`; it must be new or empty) from the newest
[`@backgold/templates`](https://www.npmjs.com/package/@backgold/templates)
on npm, whose `templates.json` lists the keys it accepts. For a template
site, the Developer page shows the exact command under **Run your own code
on this site**. With a deploy token in `BACKGOLD_DEPLOY_TOKEN`, `eject` runs
`link` for you; without one it prints `link` among the next steps.

What an ejected project is:

- It keeps the template's `template.json`, so the composer in BackGold keeps
  offering the layouts the template draws and every page keeps its layout.
- Its `@backgold/*` dependencies are pinned to the exact versions that
  publish was built with.
- It is drawn by
  [`@backgold/template-kit`](https://www.npmjs.com/package/@backgold/template-kit):
  the kit holds the section, entry and chrome components, the Site layout,
  the routes (`/preview` among them) and the stylesheets, shipped as source.
  The project itself holds `template.json`, `src/template.ts` (the kit's
  config: the manifest, the sections map, the entry layouts, the fonts) and
  `src/styles/template.css`, loaded after the kit's stylesheet. It has no
  `src/pages`.
- Its `package.json` has no scripts that deploy to or serve from a
  Cloudflare account of your own, and its `wrangler.jsonc` has no
  `BACKGOLD_*` vars: BackGold hosting sets those itself.
- `backgold.json`'s `ejected` and a section at the top of its README record
  the template, the versions, the commit and the date.

An ejected project carries this guide (`docs/CUSTOM-SITE-GUIDE.md`), the
skill (`.claude/skills/backgold-custom-site/`), and `AGENTS.md` and
`CLAUDE.md`, the instructions an agent reads first. A project ejected from
`@backgold/templates` 0.7.1 or earlier has none of them: copy the four from
the starter repository.

### Which one

| | Starter | Ejected template |
| --- | --- | --- |
| Who draws a section | Your components in `src/components/sections/`: one plain file per section type, made to be restyled ([the list](#every-section-type)) | The kit's, until you register your own in `src/template.ts` |
| Layout choices in BackGold's composer | Each section type with its default layout only, unless you add a `template.json` ([section 6](#layouts-and-templatejson)) | The layouts `template.json` lists |
| Fonts | The system stack in `src/styles/site.css` until you set your own | The site's theme in BackGold, else the faces in `src/template.ts` |
| Event, convention, store, course, volunteer and bill pages | Drawn, one plain layout of each, in files you own ([the route readers](#the-route-readers)) | Drawn by the kit, with the template's own layouts of some |
| Picking up fixes | `npm update` the packages; your `src/` is yours | Change the pinned `@backgold/*` versions together |

## 4. The project, file by file

This is the starter. An ejected template's files are in the list above.

| File | What it is |
| --- | --- |
| `backgold.json` | The link to the BackGold site: `site` and `api`. Committed. |
| `astro.config.mjs` | Astro with the Cloudflare adapter and `backgold()`, the integration from `@backgold/astro`. |
| `wrangler.jsonc` | The Worker's config. On BackGold hosting it serves `npm run dev` and `npm run preview`, and the build's copy of it tells `backgold deploy` what to upload. |
| `package.json` | The scripts: `dev`, `build`, `preview`, `deploy:backgold`, `types`, `check`. (`deploy` is the own-Cloudflare path.) |
| `src/layouts/Site.astro` | Every page's frame: the head (`<Seo>`), the header with the primary menu (and Watch Live while the organization's stream is on), its button and, on the store's pages, the Cart link, the Top banner area, the page, the Above the footer area, the footer menu, social links and the legal line. It loads the stylesheets. The Cart link is drawn from the `checkout` prop, which the catch-all passes on the store's addresses; a page of your own on a store address that uses `<Site>` directly passes it too, from `storeCheckout` in `src/lib/store.ts`. |
| `src/pages/[...path].astro` | Every address. It asks `resolveRoute` what the path is in BackGold and draws a page, a list, an entry, an author, a term or a feed itself. Any other address goes to the route readers, and one they have nothing for is the 404. |
| `src/lib/routes/` | [The route readers](#the-route-readers): one file per kind of record page, and `index.ts`, the list of them. |
| `src/pages/preview.astro` | Drafts, for BackGold's editor. |
| `src/pages/404.astro`, `src/components/NotFound.astro` | The not-found page, and its words, which the catch-all shows too. |
| `src/pages/backgold-setup.astro` | Shown while the site is not connected (locally: no `BACKGOLD_SITE_KEY`). |
| `src/pages/auth/` | Visitors signing in on a Cloudflare account of your own, with a secret site key. On BackGold hosting the package's own routes do this and these answer 404; the starter links to the right ones by itself ([section 5](#visitors-signing-in)). |
| `src/components/PageSections.astro`, `LeadingHero.astro` | A page's sections in BackGold's order, each through `<Section>`, and the hero a page opens with. Decides which heading is the page's one `<h1>`. |
| `src/components/sections/index.ts` | The map from a section type to the component that draws it. |
| `src/components/sections/*.astro` | One component per section type, `Band.astro`, the wrapper every section sits in, and `Intro.astro`, the kicker, heading and body many of them open with. |
| `src/components/MissingSection.astro` | The notice `/preview` shows for a section type with no component. |
| `src/components/TreasurerReport.astro` | One published treasurer's report, for the Financials section. |
| `src/components/Prose.astro` | Rich text, sanitized. |
| `src/components/EntryArticle.astro`, `EntryCard.astro`, `FieldValue.astro` | One entry, an entry in a list, and a custom field by its kind. |
| `src/components/NewsSearch.astro` | The search box on the news list ([section 5](#searching-the-news)). |
| `src/components/EventPage.astro`, `EventTypePage.astro`, `EventTypeTabs.astro` | An event's page, one event type's page, and the tabs between the types ([section 5](#events)). |
| `src/components/LivePage.astro`, `LocalTime.astro` | The organization's live stream, and a time on the reader's own clock ([section 5](#the-live-stream)). |
| `src/components/BillsList.astro`, `BillPage.astro` | The published bills and one bill. |
| `src/components/LessonPage.astro`, `LessonList.astro`, `LessonDoor.astro`, `LessonProgress.astro`, `CourseProgress.astro`, `Materials.astro` | A lesson's page, and the parts of a course and a lesson: the syllabus, a locked lesson's way in, marking one finished, how far the visitor is, and the files ([section 5](#courses-and-lessons)). |
| `src/components/convention/` | A convention's pages and their parts, which the Convention sections draw too ([section 5](#conventions)). |
| `src/components/store/` | The store's pages, a listing's card and buy box, and the Cart link ([section 5](#the-store)). |
| `src/components/volunteer/` | The volunteer shifts and one shift's page ([section 5](#volunteer-shifts)). |
| `src/lib/section.ts` | Reading a section safely: `rows`, `nested`, `strings`, `media`, `links`, `linkOf`, `entryCard`. |
| `src/lib/brand.ts` | The brand colors from BackGold as CSS custom properties, with contrast checked. |
| `src/lib/format.ts`, `bills.ts`, `video.ts` | Text, date and price helpers, a bill in words, a YouTube or Vimeo address as its player. |
| `src/lib/petition.ts`, `petition-event.ts` | What the three sections around a petition draw, read from their rows, and how far off the petition's event is. |
| `src/lib/courses.ts`, `convention.ts`, `store.ts`, `cart.ts`, `shifts.ts` | Reading and wording for each of those areas: the addresses, the words, the figures, and for the store the cart. |
| `src/lib/events.ts`, `live.ts`, `moment.ts`, `news-search.ts` | The event types and the calendar files, the live stream and the Watch Live link, a stream's times in words, and the news search. |
| `src/lib/visitor.ts` | Where a visitor signs in, signs out and saves their place, on either kind of hosting. |
| `src/styles/site.css` | The look everything shares: type, bands, buttons, cards, grids, the header and footer, and most sections. |
| `src/styles/petition.css`, `courses.css`, `convention.css`, `store.css`, `volunteer.css`, `events.css` | What each of those areas adds to it. `events.css` has the event type tabs, the news search, the live page and the Watch Live dot; an event's own page is in `site.css`. |

### The route readers

Some addresses are neither a page nor an entry: an event, a listing, a
volunteer shift. The catch-all hands each of them to the readers listed in
`src/lib/routes/index.ts`, in order, and draws the first answer inside the
layout. Each is asked only when nothing the organization published is at the
address, so a page of its own always wins. They are asked in this order, so
an event type's page comes before an event with the same slug, and a
convention's page before the event's plain one:

| Reader | Addresses | Drawn by |
| --- | --- | --- |
| `events.ts` | `/events/<type>`; the calendar files `/events.ics` and `/events/<slug>.ics` | `EventTypePage.astro`; a file draws nothing |
| `store.ts` | `/store`, `/store/<slug>`, `/store/departments/<slug>`, `/collections/<slug>` | `store/StorePage.astro`, `ProductPage.astro`, `CollectionPage.astro` |
| `volunteer.ts` | `/volunteer`, `/volunteer/<slug>` | `volunteer/ShiftList.astro`, `ShiftPage.astro` |
| `courses.ts` | `/<courses>/<course>/<lesson>` | `LessonPage.astro` |
| `live.ts` | `/live` | `LivePage.astro` |
| `convention.ts` | `/events/<slug>` for a convention, `/events/<slug>/program`, `/events/<slug>/register`; on a convention site `/`, `/packages`, `/program`, `/speakers`, `/sponsors`, `/register` | `convention/ConventionPage.astro`, `ConventionSubpage.astro` |
| `event.ts` | `/events/<slug>` | `EventPage.astro` |
| `bills.ts` | `/bills`, `/bills/<slug>` | `BillsList.astro`, `BillPage.astro` |

**To add a kind of page**, write its reader in a file there and add it to
`readers` in `index.ts`. The catch-all needs no change. A reader looks at the
address, reads what it needs from BackGold, and answers with a page, with a
`Response` to send as it is (a redirect, a file), or with `null` when the
address is not its own or BackGold has nothing there. This is the one for
events, a little shortened:

```ts
const EVENT_PATH = /^\/events\/([A-Za-z0-9_-]{1,200})\/?$/

export const readEvent: RouteReader = async ({ bg, pathname, resolved, siteName }) => {
  const slug = resolved.kind === 'not_found' ? EVENT_PATH.exec(pathname)?.[1] : undefined
  const found = slug ? await bg.client.event(slug) : null
  if (!found) return null
  const { event, areas } = found
  return {
    component: EventPage,
    props: { event },
    head: { title: `${event.title} · ${siteName}`, canonicalPath: `/events/${event.slug}` },
    areas,
  }
}
```

Four more things an answer can carry:

- `noStore: true` when the page prints something that moves without a
  publish (a price, a count) or that is one visitor's. Without it the edge
  keeps the page until the next publish.
- `readsQuery`, the names of the query parameters the page reads, such as
  `'cursor'`. Without it a request for `?cursor=…` can be answered by the
  stored first page.
- `page`, as `{ id, takes_donations }`, when the reader draws one of the
  organization's BackGold pages at another address, as an event type's page
  draws the events page. The menus then apply each link's **Shows on** rule
  for that page. Leave it out when no BackGold page is behind the address.
- `status`, when it is not 200.

A reader that draws a page's own sections also sets
`noStore: conventionOn(bg, page).draws`, as `events.ts` does, because on a
convention site those sections can print prices. The catch-all already checks
the areas of every answer.

**A read that is allowed to fail** is made in a route reader or in the page's
frontmatter, and calls `doNotStore()` from `@backgold/astro/server` when it
fails, so the edge does not keep the page that lacks it. Do not make it in the
layout or a component: a page's headers are sent before those run, and by then
it is too late to say so. The catch-all makes two such reads for what is drawn
further down: the types for the events page's tabs (`readTabs`,
`src/lib/events.ts`) and the store's checkout for the Cart link
(`storeCheckout`, `src/lib/store.ts`).

A reader is for a record BackGold holds. A page of words belongs in BackGold,
as a page made of sections.

### What BackGold hosting changes

`backgold deploy` reads the Worker the Cloudflare adapter wrote under
`dist/` and uploads it. BackGold then runs it with its own settings:

- **BackGold sets** `BACKGOLD_API` (the connection your site reads content
  through), `BACKGOLD_SITE_ID`, `BACKGOLD_SITE_TOKEN`, `BACKGOLD_API_ORIGIN`,
  `ENVIRONMENT` and `ASSETS`. Every `BACKGOLD_*` var in your `wrangler.jsonc`
  is left out of the deploy, with a warning; that is expected.
- **Your text `vars` are kept**, up to 64 of 5 KiB each. `SITE_URL` is one of
  them.
- **Your bindings are left out**: KV, D1, R2, queues, Durable Objects,
  services, routes, crons and the rest. BackGold binds no KV, so
  `@backgold/astro` keeps its content reads in the Worker's memory.
- **Secrets your own server code reads** are set with
  `npx backgold secrets set <NAME>`, never in a file. `BACKGOLD_*` names,
  `ENVIRONMENT` and `ASSETS` are reserved.
- **The Worker is handed one cookie**, the signed-in visitor's
  (`bg_visitor`), and no `Authorization` header. Every other `Set-Cookie` on
  its answers is dropped. Do not build anything on a cookie of your own.
- **Some paths on your domain are BackGold's**, and your Worker never sees
  them: everything under `/api`, `/ingest`, `/webhooks`, `/health`,
  `/.well-known`, `/lp-runtime` and `/complete-info`, the pages `/privacy`
  and `/sms-terms`, the volunteer sign-up's own machinery under
  `/volunteer` (the list and each shift's page are your site's), and any path
  whose first segment starts with a dot. Because `/api` is BackGold's, the
  package's webhook and revalidate routes are never reached; a publish shows
  on the site within about a minute, when each copy of the Worker re-checks
  the content version.
- **A request may use 100 ms of CPU.**
- **An HTML answer with no `Cache-Control` of its own** is sent as
  `public, max-age=0, must-revalidate`.
- **`<Analytics />` draws nothing** on a custom site. BackGold counts a
  page view from the `X-BackGold-Page` header that `@backgold/astro` puts on
  each drawn page; keep resolving pages with `resolveRoute` and you keep it.

Limits a deploy is held to: the Worker's modules 10 MiB (unzipped and
zipped) in at most 500 modules; 20,000 static files, 25 MiB each and 250 MiB
in all, each path at most 1,024 characters; `_headers` and `_redirects`
64 KiB each; `template.json` 256 KiB; the compatibility flags may be
`nodejs_compat` and `global_fetch_strictly_public` only. A site can make 30
deploys a day, keeps its newest 10 ready deploys plus the live one and any a
preview uses, and can hold 20 preview names and 32 secrets.

## 5. How content arrives

### The client

The middleware from `@backgold/astro` runs first on every request and puts
what a page needs on `Astro.locals.backgold`. The layout starts like this:

```astro
const bg = Astro.locals.backgold
if (bg.setup !== null) throw new Error('The site key is not configured; the setup page renders instead of this layout.')

const { site, legal, client } = bg
const { page, areas = null, ...head } = Astro.props
const [primary, footer] = await Promise.all([client.menu('primary'), client.menu('footer')])
```

`client` is the `@backgold/content` client, already made for the site. On
BackGold hosting it reads through BackGold's own connection, with no key.
Each method is one read; a thing that does not exist is `null`, and anything
else that fails throws a `BackgoldApiError` with the HTTP `status` and the
API's `code`.

| Read | What it gives |
| --- | --- |
| `site()` | Name, brand, theme, social links, SEO defaults, the legal line, the content version. Already on `locals.backgold` as `site` and `legal`. |
| `menu(key)` | `primary`, `footer` or `utility`, as a tree. |
| `pages()`, `page(slug)` | The published pages; one page as ordered sections (`home` is the home page). |
| `section(key)` | `header`, `footer`, or a reusable section by its key. |
| `types()` | The content types and their fields. |
| `entries(type, …)`, `allEntries(type, …)`, `entry(type, slug)` | Posts, podcasts, videos and every other type's entries. |
| `events(…)`, `event(slug)`, `eventConvention(slug)` | Upcoming public events, one event for its page, a convention's packages and program. |
| `shifts(…)` | Open volunteer shifts. |
| `bills(…)`, `bill(slug)` | The bills the organization has published. |
| `products(…)`, `product(slug)`, `productsLive({ ids })`, `collections()`, `collection(slug)` | The store's catalog. |
| `courses(…)`, `course(slug)`, `lesson(course, lesson)` | Courses and lessons. Pass `visitorReads` and the answer is the signed-in visitor's: their locks and their progress. |
| `live()` | The organization's YouTube stream while it is live or scheduled. |
| `terms(taxonomy)`, `authors()`, `author(slug)` | Tags and bylines. |
| `redirects()`, `sitemap()` | The middleware and the SEO routes use these for you. |
| `areas({ holds })` | The areas for a route of yours with no BackGold page behind it. |
| `raw(path, query?)` | Any other `GET` of the Content API. |

The package's README on npm has every option of every method. Do not call a
method you have not found there or in `node_modules/@backgold/content`.

### Pages are sections

A page in BackGold is an ordered list of sections. Each has an `id`, a
`type` (Hero, About, Issues, …), a `band` (the ground it sits on: `plain`,
`tint`, `panel`, `wash`, `contrast`), a `bleed` (`full` or `contained`), a
`variant` (the layout chosen in BackGold, or `null`), `copy` (words by key),
`media` (images by key), `links`, `options`, and for some types `data` (rows
BackGold fills, such as events or posts) or `embed` (one of BackGold's
frames).

The catch-all route resolves the address and hands a page to
`PageSections`, which draws each section through the package's `<Section>`:

```astro
{heroLeads && first ? <Section section={first} components={{ Hero: LeadingHero, ConventionHero: LeadingHero }} /> : (
  <header class="page-header">
    <h1>{title}</h1>
  </header>
)}
{(heroLeads ? rest : page.sections).map((section) => <Section section={section} components={sections} />)}
```

`<Section>` looks the section up in your map as `'<Type>:<variant>'` first,
then `'<Type>'`, and falls back to the package's `DefaultSection`, so a type
you have no component for (including one BackGold adds later) still shows
its heading, its words and what it can of its rows. On `/preview`, a type
that has no component and is not one of BackGold's frames is also followed
by a notice naming the file to add; the published page never carries it.
The map is `src/components/sections/index.ts`:

```ts
export const sections = {
  Hero,
  About,
  Issues,
  // …
  Services,
  Booking,
  Faq,
  // …
}
```

[Every section type](#every-section-type) is the whole list.

A section component is small. This is the whole of `Cta.astro`:

```astro
---
import type { Section } from '@backgold/content'
import Band from './Band.astro'
import Prose from '../Prose.astro'
import { links } from '../../lib/section'
import { text } from '../../lib/format'

interface Props {
  section: Section
  variant?: string
}

const { section } = Astro.props
const eyebrow = text(section.copy.eyebrow)
const heading = text(section.copy.heading)
const buttons = links(section)
---
<Band section={section} class="cta">
  {eyebrow && <p class="kicker">{eyebrow}</p>}
  {heading && <h2>{heading}</h2>}
  <Prose value={section.copy.body} class="lede" />
  {buttons.length > 0 && (
    <p class="actions">
      {buttons.map((link, i) => <a class:list={['button', i > 0 && 'button-quiet']} href={link.href} rel={link.rel}>{link.label}</a>)}
    </p>
  )}
</Band>
```

Three habits in it are rules for every component you write:

- Wrap the section in `Band`, which writes the classes and data attributes
  the stylesheet and BackGold's bands rely on.
- Read links and images through `links`, `linkOf` and `media` from
  `src/lib/section.ts`. They pass every address through `safeHref` or
  `safeSrc` from `@backgold/astro/server`.
- Put rich text through `Prose` (or `renderMarkdown` and `sanitizeRichText`
  from `@backgold/astro/server`), never straight into `set:html`.

### Anchors: linking to part of a page

A section can be given an anchor id in BackGold, so a menu or a button can
link to it (`/about#platform`). It arrives as `options.anchorId`, and `Band`
writes it as the section's `id`: a letter, then up to 40 letters, digits,
hyphens or underscores; anything else is left off. Every section drawn
through `Band` has it. A section drawn by the package's `DefaultSection`,
BackGold's frames among them, does not: to link to a donation form or a
petition on a page, give the anchor to the section just above it.

### Entries

Posts, podcasts, videos, newsletters and every content type the organization
adds are entries. `resolveRoute` gives each type its list at `/<url base>`,
its entries at `/<url base>/<slug>`, tag pages, author pages and an Atom
feed, from what `types()` reports, so a new type gets its pages with no code
change. The starter draws one entry with `EntryArticle.astro`, a list with
`EntryCard.astro`, and each custom field with `FieldValue.astro`. A course is
an entry too, and its page is its syllabus
([Courses and lessons](#courses-and-lessons)).

To have TypeScript know each type's fields, run `npm run types` with a site
key in `BACKGOLD_SITE_KEY` ([section 8](#8-develop-locally) says where a
key comes from). It writes `src/backgold.d.ts`.

### Searching the news

The news list (posts, podcasts and videos together, at `/news` or `/blog`)
and its categories' and tags' lists carry a search box. It is a plain form
that works without script: it sends the words as `?q=` to the news list,
which shows the matching posts in place of the list, with a link back to all
of them. A search from a tag's list covers all the news, not only that tag.

BackGold does the matching, on titles and summaries, for a search of 2 to 80
characters, and answers at most 20 of each type, so there is no next page.
Anything shorter or longer shows the list as usual. An address with `q` is
never stored.

**What to restyle:** `NewsSearch.astro`, and `.news-search` and `.news-found`
in `src/styles/events.css`. Keep the field's name, `q`, and the form a GET.

### Menus

The organization edits one header menu and one footer menu. Draw them with
the package's `<Menu>` and `<MenuButton>` and pass `page`, the BackGold page
being drawn as `{ id, takes_donations }`, or `null` on a route with no
BackGold page. With it, each link's **Shows on** rule applies, and the link
marked as the header button leaves the menu and is drawn by `<MenuButton>`.
`menuOf` and `headerButtonOf` from `@backgold/astro/server` return the same
as data, for a navigation you draw yourself.

### Areas

An area is a place that holds the same sections on many pages: a banner
under the header, a sign-up in the sidebar. Every page, entry and list
arrives with its `areas`. The starter draws three with the package's
`<Area>`: `top_banner` and `above_footer` in the layout, `sidebar` beside a
page or an entry. Draw another with one more line:

```astro
<Area name="<the area's key>" areas={areas} components={sections} />
```

Give your design a home for all three even when the mock shows none. The
organization can fill them at any time, and an area with nothing in it draws
nothing.

### Brand and theme

`site.brand` carries `logo_url`, `primary_color`, `secondary_color` and
`accent_color`. `src/lib/brand.ts` turns them into CSS custom properties,
which the layout writes into the head:

```astro
<style is:inline set:html={brandCss(site.brand)}></style>
```

That gives `--bg-brand-primary`, `--bg-brand-secondary`, `--bg-brand-accent`
and, for each band, `--band-<band>` with its `-ink`, `-muted`, `-link`,
`-button` and `-button-ink`, each text color chosen to meet WCAG AA on its
ground. Inside a section, style with the short names the band sets: `--ink`,
`--muted`, `--link`, `--button`, `--button-ink`.

`site.theme` is the saved theme the site wears in BackGold, or `null`. With
a theme it carries `heading_transform`, `heading_weight`, `radius_px`,
`light` and `dark` (each with `colors` and resolved `tokens`), `fonts.heading`
and `fonts.body` (each a `family`, a CSS `stack`, a `source` and `files`,
the woff2 addresses by weight), and `css_url`, a stylesheet with the
`@font-face` rules and both modes' custom properties. The starter does not
read the theme; [section 6](#colors-and-fonts) says how to use it. An
ejected template reads it already: the kit declares the theme's faces and
sets `--site-font-heading` and `--site-font-body`.

### Forms, donations and the other frames

Money and consent modules arrive as a section whose `embed` is BackGold's
own frame. That is why the map in `index.ts` lists no Donate, FormBlock,
PollBlock, Petition, Store, Event, Calendar, SignupCapture, SocialFrame or
Advocacy (they are named under it, as `frames`, only so `/preview` does not
call them missing):
they draw through `DefaultSection`, which places the frame with the
package's `<Embed>`. A component of yours that carries an embed places it
the same way, as the Hero does for its sign-up form:

```astro
{section.embed && <Embed embed={section.embed} title="Sign up" />}
```

Style the section around the frame: its heading, its band, its spacing.
Never cover, restyle or imitate what is inside it, and never collect a
donation, a signature, an RSVP, a sign-up, a card, an address or consent in a
form of your own. Follow links to the organization's donate, events and store
pages exactly as BackGold gives them.

The pages the starter draws for records follow the same rule. The event's
RSVP, the convention's registration and the volunteer shift's sign-up are
BackGold's frames inside your page, and the store's checkout is BackGold's
page. The sections below say, for each, what is yours and what is not.

**The one exception is "Follow this bill"**, the card on a bill's page
(`BillPage.astro`) for an organization that lets visitors follow its bills.
It is the starter's own form: it sends an email address to BackGold's own
follow route, with BackGold's bot check where BackGold runs one, and BackGold
sends every email. It is drawn only on BackGold hosting. You may restyle it;
keep its fields and its script as they are. It is not a pattern to copy:
never build a sign-up, a donation, a signature or an RSVP that way.

### Petitions and movements

The petition itself (the Petition section) is BackGold's frame: the
signature and the consent are taken there. Three sections that go around it
are yours to restyle, in `src/styles/petition.css`, with their logic in
`src/lib/petition.ts`. Each draws nothing until BackGold has something to
show in it.

- **Signers by district** (`PetitionDistricts.astro`): how many signers live
  in each council district, with a bar for each. BackGold does the counting.
  A district with fewer than ten signers arrives with no count, so that
  nobody can be picked out: keep the words "Fewer than 10" and the mark of
  one fixed length, and never estimate the number or size its bar.
- **Top recruiters** (`PetitionRecruiters.astro`): whose link brought the
  most signers. Each name arrives as the public may see it, a first name and
  a last initial; print it as it comes.
- **Who decides** (`PetitionOfficials.astro`): the officials, grouped by
  where each stands, and the next event. Keep the link to the source of each
  position, and keep a shape and a word on each mark, never color alone. An
  official who has not said is listed as that.

The movement sections (`MovementMap.astro`, `MovementTicker.astro`) come in
two forms. When the section carries an `embed`, BackGold's live map or feed
is drawn alone: the frame holds the heading, the figures and the map's source
itself, so write none of them beside it and restyle only the space around it.
With no `embed`, the component draws the heading and the figures the
organization wrote, and for the map a link to where they come from.

### Events

An `EventsList` section brings upcoming events as rows. BackGold links every
event to `/events/<slug>` on the site, so the site must draw a page there:
the starter reads `client.event(slug)` (`src/lib/routes/event.ts`) and draws
`EventPage.astro`, with BackGold's RSVP and tickets as the event's `embed`.
An ended event keeps its page; a slug with no public event is the 404. An
event that is a convention has a page of its own kind
([Conventions](#conventions)).

| Address | What it is |
| --- | --- |
| `/events` | The organization's own page, made in BackGold with an EventsList section |
| `/events/<type>` | That page, its first EventsList holding one type's upcoming events |
| `/events/<slug>` | One event, with BackGold's RSVP and tickets frame |
| `/events.ics` | Every upcoming event, up to 200, as one calendar file |
| `/events/<slug>.ics` | One event as a calendar file |

**Event types.** When two or more types have an upcoming event, the first
EventsList on the events page shows them as tabs, each a link to the type's
own address. The page's other sections are the same at every one. A type
with no upcoming event, or one that does not exist, is the 404, and so is
every type when the organization has no page at `/events` with an EventsList.
While a type has an upcoming event, its page wins over an event with the same
slug. Restyle `EventTypeTabs.astro` and `.event-tabs` in
`src/styles/events.css`; the logic is in `src/lib/events.ts` and
`src/lib/routes/events.ts`.

**Calendar files** have nothing to style. An event's page links its own file,
a convention's page does until the convention is over, and the events page's
first list links the whole calendar. Each entry links to the event's page on
the site; on a convention site, the site's own event links to the home page.

### The live stream

`/live` is the organization's YouTube stream, in one of three states: live
now, with the player and YouTube's live chat beside it; coming up, with the
stream's picture and when it starts; or off the air, with the newest videos.
The address always has a page, an organization with no channel included. A
page the organization publishes at `/live` is drawn in its place.

The header's menu ends with **Watch Live** while the stream is live. There is
nothing to set up: the link and the page change within about a minute of the
stream starting or ending. A menu that already links to `/live` keeps its own
link and gets no second one.

**What to restyle:** `LivePage.astro`, and the `.live-*` classes in
`src/styles/events.css`, where the dot beside Watch Live is too. The rule for
the link is `withWatchLive` in `src/lib/live.ts`. The player and the chat are
YouTube's own frames; who may chat is YouTube's to decide. Times are written
in UTC, and in the reader's own time zone once the page's script runs: keep
`LocalTime.astro` for them.

### Conventions

An event that has a package for sale or a published session is a convention.
Nothing has to be switched on: the starter reads `client.eventConvention(slug)`
and draws the convention's page in place of the event's plain one.

| Address | What it is |
| --- | --- |
| `/events/<slug>` | The convention: its days and place, the packages compared, the add-ons, each day's first sessions, the speakers, the sponsors |
| `/events/<slug>/program` | Every session, day by day, and every speaker |
| `/events/<slug>/register` | The registration, in BackGold's frame, opened on the package the visitor chose |

**A convention site** is a site BackGold binds to one event. There the
convention has the site's own addresses, each wherever the organization has
published no page of its own: `/` is the convention's page, and `/packages`,
`/program`, `/speakers`, `/sponsors` and `/register` are its parts, each only
when the event holds what it shows. The event's `/events/<slug>` addresses
redirect to them. The header menu is the organization's own, as on any site,
so link the pages you want there. While the event has no public page yet, `/`
says so in one line and the others are the 404.

The eight Convention sections (Convention hero, facts, packages, program,
speakers, sponsors, registration and pages) draw the same parts on a page the
organization makes. They draw the event a convention site is bound to, and
nothing on any other site. Three things about such a page:

- It keeps its own title, the page's in BackGold.
- Four of the sections have a second layout, which the starter draws too:
  packages with the add-ons (Full), the whole program (Full), every speaker
  (Grid) and the registration itself (Frame). BackGold offers them once the
  project has a `template.json` that lists them
  ([section 6](#layouts-and-templatejson)). The site's own `/packages`,
  `/program`, `/speakers` and `/register` show the same with no page to make.
- While the event has no public page, a page made only of Convention
  sections shows just its title. Publish it once the event is public, or put
  an ordinary section on it.

Prices, seats and what is on sale move without a publish, so the convention's
own pages are never stored, and neither is any address that draws a
Convention section, whether the section is on the page, above a list or in an
area. A page that holds the registration frame is never indexed. The starter
sees to both.

**What to restyle:** `src/styles/convention.css`, and the markup in
`src/components/convention/`. To change the order of the convention's page,
reorder the parts in `ConventionPage.astro`. How its prices, dates and states
are worded is in `src/lib/convention.ts`.

**What stays BackGold's:** registering, with the access codes, the choice of
add-ons and the payment; the email sign-up a convention site shows before
sales open; and buying a sponsorship, which is a link. A package's **Choose**
button only opens the registration on that package. There is no map of the
venue; the page links to directions.

### Volunteer shifts

| Address | What it is | Drawn by |
| --- | --- | --- |
| `/volunteer` | The shifts the organization is recruiting for, soonest first, 50 a page | `volunteer/ShiftList.astro` |
| `/volunteer/<slug>` | One shift: when it is, in its own time zone, where, with a link to a map, the event it is part of, how full it is, the organizer's notes and the sign-up | `volunteer/ShiftPage.astro` |

A page the organization publishes at either address is drawn in its place.

**What to restyle:** `src/styles/volunteer.css`, and the markup in
`src/components/volunteer/`. The times and the words on a shift kept for some
people are in `src/lib/shifts.ts`; the words for how full a shift is are in
the script of `ShiftLive.astro`.

**What stays BackGold's:** the sign-up card, with its fields, consent,
waitlist and confirmation, is BackGold's frame; never build a sign-up form.
The cancel link a volunteer is sent (`/volunteer/cancel/<token>`) is
BackGold's too.

Two things to know before you change these pages:

- **Do not print `signed_up`, `waitlisted` or `state` from the server.** They
  move as people sign up, and the page is stored until the next publish, so
  the number would be an old one. `ShiftLive.astro` reads them in the
  visitor's browser when the page is opened.
- **A shift can be kept for some people only.** It arrives with a `lock` and
  without its place and notes, and its page says who it is for and how to get
  in, in place of the sign-up. On BackGold hosting that is the site's own
  sign-in. On a Cloudflare account of your own, signing in on the site needs
  `BACKGOLD_SECRET_KEY`; without it the button leads to the shift's page on
  BackGold. There, someone a kept shift is open to also signs up on
  BackGold's page, by a link where the frame would be.

### The store

An organization with a published listing has a store on its site, with
nothing to set up:

| Address | What it is | Drawn by |
| --- | --- | --- |
| `/store` | Every listing, 24 a page, with the departments and the collections | `store/StorePage.astro` |
| `/store/departments/<slug>` | One department, with its filters in the address (`?attr=<key>:<value>`) | `store/StorePage.astro` |
| `/store/<slug>` | One listing: its pictures, price, choices, questions and Add to cart | `store/ProductPage.astro`, `BuyBox.astro` |
| `/collections/<slug>` | One collection | `store/CollectionPage.astro` |

A page the organization publishes at `/store` is drawn whole, in place of the
shop. A Store **section** on a page is a different thing: it is BackGold's
frame.

**What to restyle:** `src/styles/store.css`, and the markup in
`src/components/store/`. The addresses and the words for what is in stock are
in `src/lib/store.ts`.

**What to keep:**

- **The live figures.** A price and an availability move without a publish.
  The reader asks for them with `liveFigures` (the client's `productsLive`)
  each time a page is viewed, and answers `noStore` so the page is never
  stored. Keep both, and never print a price from `products()` or
  `product()`. Availability is a word, never a count.
- **The contribution sentence.** When a purchase counts as a political
  contribution, the page says so before the buyer adds it.
- **The shape of a cart line** (`CartLine` in `src/lib/cart.ts`). BackGold's
  checkout reads it.

**The cart** is kept in the visitor's own browser. The header shows a Cart
link on the store's addresses once something is in it, and following it hands
the lines to BackGold's checkout in the part of the link after the `#`, which
no server sees. The cart here is then forgotten; the checkout has it.

**What stays BackGold's:** the checkout, which takes the name, the address
and the card. A listing whose questions ask for contact details or consent
has no Add to cart; its button leads to the listing's page on BackGold.

### Courses and lessons

A course is an entry of BackGold's Course type; its lessons are video
entries, put in order in the course. The starter draws both, at the
addresses BackGold gives them:

| Address | What it is | Drawn by |
| --- | --- | --- |
| `/courses` | Every course (a page of your own with a Classroom section can replace it) | The entry list, `EntryCard.astro` |
| `/courses/<course>` | The syllabus: the course, every lesson, how far the visitor is | `sections/Course.astro` |
| `/courses/<course>/<lesson>` | One lesson: video, notes, materials, previous and next | `LessonPage.astro`, through `sections/Lesson.astro` |

`courses` is the Course type's address in BackGold; the code reads it and
never assumes it. The same two components draw the Course and Lesson
sections, which put a course, or the visitor's next lesson in it, on any
page.

**Who may open a lesson** is set in BackGold, on the course or on one lesson:
anyone, anyone who signs in with their email, members, or people with a
certain tag. BackGold decides for each visitor and answers `locked` and, in
`lock.reason`, why. A locked lesson arrives with no video, notes or
materials, so a component cannot leak them. It still has its page, where
`LessonDoor.astro` shows the way in:

- `signed_in`: a link to BackGold's sign-in, and back to the lesson.
- `members`: a link to the site's own page at `/join`. Make that page in
  BackGold with a Membership section, whose button leads to BackGold's join
  page. With no published page there the door shows its words and no button,
  because BackGold does not send the join page's address with a lesson.
- `tag`: says to ask the organization, with a link to the page at `/contact`
  when there is one.

The two addresses are at the top of `src/lib/courses.ts`. Do not put a
price, a payment or a sign-up form of your own in the door.

**Progress** is saved for a signed-in visitor, in BackGold, so it follows
them to another device. **Mark as finished** is a form that works without
script. With script, an uploaded video or a YouTube one also saves where the
visitor stopped and marks the lesson finished at its end; a Vimeo one is
finished with the button. The syllabus and the lesson show what is finished,
what is next and how much is left. No one else's page carries any of it.

**What to restyle:** `src/styles/courses.css`, and the markup of the two
section files and of the parts they share (`LessonList`, `LessonDoor`,
`CourseProgress`, `Materials`). In `LessonProgress.astro` keep the two forms,
their hidden fields and the `data-` attributes its comment names; the script
finds everything by them. Keep locked lessons in the syllabus as links.

**Linking to a lesson.** In a lesson read, `lesson.url` is the video entry's
own address, not the lesson's. Use `lessonPath(answer)` from
`src/lib/courses.ts`, or the `url` of the lesson's row in `course.lessons`.

**How to test it:**

- Locally with a site key, and on a preview deploy
  (`npx backgold deploy --preview <name>`): the syllabus, a lesson open to
  anyone, each kind of door, a course with no lessons, a lesson with no
  video.
- On the site's own domain, once the deploy is live: sign in from a locked
  lesson, see it open, stop a video partway and reload, mark the lesson
  finished, see it on the syllabus, and sign out. Do it again with an email
  that is not a member's.
- With script turned off: the video plays and Mark as finished still saves.

### Visitors signing in

An entry, a lesson or a volunteer shift kept for people the organization
knows comes back locked, as its teaser, until the visitor signs in with their
email through BackGold's giving portal. `Astro.locals.backgold.visitor` says
who is signed in, and `visitorReads` is what to pass to a read made for them.

Signing in, coming back, signing out and saving a place in a lesson are
server routes, and there are two sets of them:

| Where the site runs | The routes | How they reach BackGold |
| --- | --- | --- |
| BackGold hosting | `/_backgold/…`, served by `@backgold/astro` | BackGold's own connection. Nothing to set up |
| Your own Cloudflare account | `/auth/…`, in `src/pages/auth/` | The secret site key `BACKGOLD_SECRET_KEY` |

Each set answers 404 where the other one works: BackGold hosting never has a
`BACKGOLD_SECRET_KEY` (the name is reserved), and the package's routes need
BackGold's connection. So never write either address in a component. Ask
`src/lib/visitor.ts`, which links to the project's routes when the Worker has
the secret key and to the package's when it does not:

```ts
signInReady(Astro.locals)   // does this site sign visitors in?
signInHref(path, title)     // a Sign in link, back to `path` afterwards
signOutHref(path)           // a Sign out link
progressPath()              // where a lesson saves the visitor's place
```

Show a sign-in link only when `signInReady` says yes. A page drawn for a
signed-in visitor is never cached.

The portal sends a visitor back only to the site's own address in BackGold:
its connected domain, or, while it has none, the host of the preview address
on its Developer page. It never sends one back to `localhost`, or to a
deploy's preview address once the domain is connected, so try signing in all
the way through on the site's domain, once your deploy is live there.

### The legal line

`<Disclaimer legal={legal} />` in the footer draws the organization's
disclaimer ("Paid for by …"). It is required by law, and BackGold checks the
live home page for it every hour. Restyle it; keep it on every page, as text
in the HTML the server sends, and never type its words into code.

## 6. Turn a design into a site

Work in this order. The first three steps produce a plan you can read
before any code is written.

### Step 1: inventory the design

List every page in the mock and, for each, its regions from top to bottom.
Note for each region what it holds: words, pictures, buttons, a list of
things, a form, a number that changes. Then list the chrome: header, menus,
footer, anything that repeats on every page.

### Step 2: map each region to BackGold

| In the mock | In BackGold | In the project |
| --- | --- | --- |
| A page | A page, at the same address | Nothing: `resolveRoute` finds it |
| A headline with a picture and a button | A Hero section | `sections/Hero.astro` |
| A story with a photo | An About section | `sections/About.astro` |
| A row of points, steps or features | An Issues section | `sections/Issues.astro` |
| Figures | A StatCards section | `sections/StatCards.astro` |
| A call to action | A Cta section | `sections/Cta.astro` |
| Quotes, testimonials, logos | A QuoteStrip section | `sections/QuoteStrip.astro` |
| A video, a PDF | VideoEmbed, PdfEmbed | their components |
| The newest posts | A Blog section (rows from the posts) | `sections/Blog.astro` |
| Entries of one content type | A Collection section | `sections/Collection.astro` |
| Upcoming events | An EventsList section | `sections/EventsList.astro` |
| Events by type: tabs for rallies, trainings | The events page at `/events`, with an EventsList section | `src/components/EventTypeTabs.astro` |
| A live stream, "Watch live" | The stream, at `/live` | `src/components/LivePage.astro` |
| A search box over the news | The news list | `src/components/NewsSearch.astro` |
| A conference: packages, program, speakers, sponsors | A convention, at its event's address; the Convention sections on a convention site | `src/components/convention/` |
| A shop, a department, a product | The store's listings, departments and collections | `src/components/store/` |
| A list of courses; a course's page; a lesson | A Classroom section; the course and its lessons | `sections/Classroom.astro`, `Course.astro`, `Lesson.astro` |
| Volunteer shifts | The shifts, at `/volunteer` | `src/components/volunteer/` |
| Who signed, who decides, beside a petition | PetitionDistricts, PetitionRecruiters, PetitionOfficials | their components |
| People | A TeamGrid section, or CandidateRoster | their components |
| What you offer, with prices | A Services section | `sections/Services.astro` |
| "Book a call", appointment types | A Booking section (rows from the organization's booking links) | `sections/Booking.astro` |
| Questions and answers | A Faq section | `sections/Faq.astro` |
| A gallery of work, case studies, client stories | A Portfolio, CaseStudies or Stories section | their components |
| Guides and downloads | A Resources section | `sections/Resources.astro` |
| Membership plans | A Membership section (rows from the membership program) | `sections/Membership.astro` |
| An "us and them" table | A Comparison section | `sections/Comparison.astro` |
| Offices, shops, where to park | A Locations section | `sections/Locations.astro` |
| A donate form, a sign-up, a petition, a contact form | That module's section | BackGold's frame, through `DefaultSection` |
| Header and footer links | The primary and footer menus | `<Menu>`, `<MenuButton>` in `Site.astro` |
| A banner on every page, a sidebar box | An area: `top_banner`, `sidebar`, `above_footer` | `<Area>` |
| Logo, colors | The brand | `brandCss(site.brand)`, `site.brand.logo_url` |
| Fonts, corner radius, light and dark | The theme | `site.theme` |
| A blog post, an episode, an event, a product | An entry or a record | the entry and record components |
| "Paid for by …" | The legal line | `<Disclaimer>` |

These are the usual ones. [Every section type](#every-section-type) lists
them all, with the fields each carries. To see exactly what a section holds,
add one to a page in BackGold and read it (`client.page('<slug>')`, or the
page's JSON in the API reference at
<https://api.backgold.com/api/content/v1/docs>).

When a region fits no section type exactly, choose the closest type and draw
it your way. The type decides what the organization can edit (which words,
which pictures, which rows); your component decides how it looks. Do not
invent a section type: the types are BackGold's.

### Step 3: decide what must be editable

Everything a visitor reads is content, and content lives in BackGold. For
each piece of text and each picture in the mock, name the section field,
menu, entry, brand setting or area it comes from. What is left over is
either decoration (yours, in CSS) or a mistake. Three checks:

- **No page of copy in `src/pages/`.** An `about.astro` with the words typed
  in is the usual way a custom site ends up unfinished. Make the page in
  BackGold and let the catch-all draw it.
- **No fallback copy.** A component draws a heading only when the section
  has one (`{heading && <h2>{heading}</h2>}`). An empty field is the
  organization's choice.
- **No typed-in facts.** Phone numbers, addresses, prices, dates, names,
  social links and the disclaimer all come from BackGold.

An address of your own with no BackGold page behind it (allowed for records:
an event, a bill, a product, a shift) is [a route reader](#the-route-readers).
It still gets the site's areas, from `client.areas({ holds })` or the
record's own `areas`.

### Step 4: restyle or write

For each section type the design uses, choose one:

- **Restyle** when the starter's component already has the right markup and
  only the look differs. Change `src/styles/site.css`, or the area's own
  stylesheet beside it (`petition.css`, `courses.css`, `convention.css`,
  `store.css`, `volunteer.css`, `events.css`). Sections carry
  `bg-section bg-band-<band> bg-bleed-<bleed>` and `data-type="<Type>"`, so
  `[data-type='Hero']` targets one type.
- **Rewrite the component** when the markup differs: a different order, an
  extra wrapper, a picture treated another way. Edit the file in
  `src/components/sections/`; keep `Band`, the helpers and the
  empty-field checks.
- **Add a component for one layout** when the design has two or more shapes
  of the same type. Register it in `index.ts` under `'<Type>:<layout>'`, for
  example `'Hero:split'`; every other layout of the type keeps `'<Type>'`.
  The component also receives the layout as its `variant` prop, and `Band`
  writes it as `data-variant`, so a small difference can be CSS alone.
- **Add a component for a type the starter lacks** (one BackGold adds later)
  by writing it and adding it to the map under the type's name. `/preview`
  names each one it meets on a page:
  `No component for <Type>: add src/components/sections/<Type>.astro`. (A
  section in an area is not checked.)

Each list section's file (Services, Booking, Faq and the rest) opens with a
comment that says where its data comes from, which fields it reads, which it
leaves out and why, and which other layouts BackGold has for the type. Read
it before you restyle the file, and keep it true when you change what the
file draws.

In an ejected template the same choices are made in `src/template.ts`:
`sections: { ...kitSections, 'Hero:portrait': HeroPortrait }` registers a
component of yours over the kit's, and `src/styles/template.css` restyles.

### Layouts and template.json

A section's layout is chosen in BackGold's composer. Which layouts the
composer offers for a custom site comes from the `template.json` its live
deploy carries:

- **With no `template.json`** (the starter), the composer offers each
  section type with its default layout only.
- **With one** (an ejected template, or one you add at the project's root),
  it offers the layouts the file lists under `variants` for each type, the
  default first, and the header and footer layouts under `chrome`.

`backgold deploy` sends the file with the deploy and checks it first. It
must be a template manifest BackGold can read: `key`, `name`, `version`,
`variants`, `areas` (with `unknown: "after_page"`), `entryLayouts`, `chrome`
(`header`, `footer`, `takeoverBanner`, `legalLine`) and `starter`. One that
does not parse stops the deploy with exit code 2 and names each problem. An
ejected template's `template.json` is a working example of every key. List
only layouts your code draws, and use the layout names an ejected template's
manifest uses for that type; a section stored with a layout the manifest
does not list draws as the type's default.

Because the manifest comes from the live deploy, a promote or a rollback
changes what the composer offers at once.

### Colors and fonts

Carry the design's colors and fonts through BackGold, so the organization
can change them without you.

1. **Set the brand in BackGold** to the design's primary, secondary and
   accent colors, and upload the logo. Write no hex value for a brand color
   in CSS: use the custom properties `brand.ts` writes. If the design needs
   a ground or a tone the five bands do not give, derive it in `brand.ts`
   from the brand colors, next to the others, with its contrast checked the
   same way.
2. **Map the mock's backgrounds to bands.** A section's `band` is a ground,
   chosen per section in BackGold: `plain` (the page), `tint`, `panel` (the
   card color), `wash` (the page with a little of the primary color) and
   `contrast` (a dark brand ground with light text). Decide which band each
   of the mock's backgrounds is, style the band, and set each section's band
   in BackGold.
3. **Fonts.** For a face that is part of the design itself, add it at the
   top of `src/styles/site.css`, where the system stack and the type scale
   are set. For a face the organization should be able to change, save a
   theme for the site in BackGold and read `site.theme` in the layout:
   `fonts.heading.stack` and `fonts.body.stack` are ready for CSS, and
   `css_url` is a stylesheet with the `@font-face` rules. When `site.theme`
   is `null`, fall back to your own faces. Check every value you write into
   CSS from the theme; `brand.ts` accepts a color only when it is a
   `#rrggbb`.
4. **Spacing, type scale, radii and motion are yours.** They are the design,
   and they live in `site.css`.

### Step 5: build the pages in BackGold

Make each page of the mock in BackGold with the sections you mapped, in
order, with the real words and pictures. Do this early: your components are
only as good as the content you test them with, and the organization is
going to edit these pages after you leave.

### Every section type

Every type below is a section the organization adds to a page in BackGold's
page editor and fills in there, unless **Filled in BackGold** says the rows
come from somewhere else. The files are in `src/components/sections/`.
"Copy" is `section.copy`; "rows" are `rows(section)`, which is
`section.data.items`; "link" and "links" are `links(section)`. Most sections
also carry `kicker`, `heading` and `body`, written here as *the intro*. An
empty field is `null` or missing: draw nothing for it.

Each file draws the type's default layout. When a section is stored with
another layout, the same file draws it unless you register one under
`'<Type>:<layout>'`.

| Type (name in the editor) | What it is for | Starter file | What it reads | Filled in BackGold | What to restyle |
| --- | --- | --- | --- | --- | --- |
| Hero (Hero) | The top of a page | `Hero.astro` | copy headline, subheadline; one link; media imageUrl, photoUrl, videoPosterUrl; an optional sign-up frame | The section | Type scale, picture treatment, `'Hero:<layout>'` |
| About (About) | A story with a photo | `About.astro` | copy heading, body; media photoUrl | The section | Photo side, proportions |
| Issues (Key issues) | Points, steps, features | `Issues.astro` | copy kicker, heading, lead; links; rows title, body | The section | The cards; draw icon, note, imageUrl if the design has them |
| StatCards (Stat cards) | Figures | `StatCards.astro` | copy heading; rows value, label, note, accent | The section | The numerals |
| Cta (Call to action) | One ask | `Cta.astro` | copy eyebrow, heading, body; two links | The section | The band and the buttons |
| QuoteStrip (Press quotes) | Testimonials | `QuoteStrip.astro` | copy heading; rows quote, attribution (also sent: role, logoUrl) | The section | The quote, a logo row |
| Services (Services) | What you offer and what it costs | `Services.astro` | the intro, featuredLabel, note; rows name, summary, price, term, includes[], href, buttonLabel, featured | The section. Prices are words the organization types | The cards, the featured one |
| Booking (Booking) | Meetings people can book | `Booking.astro` | the intro, pickLabel; rows name, description, duration_minutes, durations[], host_first_name, location_kind, price_cents, url | Words in the section; rows from the organization's booking links | The cards. The time is picked on BackGold's booking page, `url` |
| Faq (FAQ) | Questions and answers | `Faq.astro` | the intro, contactHeading; one link; rows question, answer; options.firstOpen | The section | The `<details>`; keep it a `<details>` |
| Portfolio (Portfolio) | Work, with pictures | `Portfolio.astro` | the intro, clientLabel; rows title, kind, client, year, summary, role, result, imageUrl, images[], href | The section | The grid, how more pictures show |
| CaseStudies (Case studies) | Results, case by case | `CaseStudies.astro` | the intro, readLabel, note; one link; media imageUrl; rows title, tag, challenge, approach, result, metric to metric3 with labels, href, imageUrl | The section | The article, the figures |
| Stories (Stories) | One featured story and a list | `Stories.astro` | the intro, and label, title, summary, status, outcome; two links; media imageUrl; rows label, title, body, status, tone, imageUrl, href | The section | The featured story, `data-tone` on the status |
| Resources (Resources) | Guides and downloads | `Resources.astro` | the intro, openLabel, gatedLabel; one link; rows title, kind, detail, summary, href, imageUrl, gated | The section. A gated row leads to the section's link, a page with BackGold's sign-up | The cards |
| Pathways (Pathways) | "Which one is for you?" | `Pathways.astro` | the intro, programsLabel; rows title, summary, outcome, programs[], href | The section | The cards |
| Comparison (Comparison) | Sides, issue by issue | `Comparison.astro` | the intro, usLabel, themLabel, them2Label; rows issue, us, them, them2 | The section | The table, and how it stacks on a phone |
| Membership (Membership) | What joining costs and gives | `Membership.astro` | the intro, benefitsHeading, note; one link; rows name, model, monthly_cents, annual_cents, lifetime_cents, onetime_cents, benefits[] (what that offer includes; the lists can differ), featured, featured_label (the offer the organization leads with, and its words for it) | Words in the section; rows from the membership program | The plans, each with only the benefits it includes, a plan at 0 cents as "Free", the featured one set apart with its label. Joining is on BackGold's join page |
| MediaKit (Media kit) | Bios, photo, downloads | `MediaKit.astro` | copy kicker, heading, role, shortBio, longBio, facts, kitLabel; links; media imageUrl; rows of kind `asset`: title, detail, href | The section | The columns; talks and press mentions are the other layouts' |
| Locations (Places on a map) | Addresses and directions | `Locations.astro` | the intro; rows name, label, location, note, href, linkLabel, lat, lng; options.showVenue | The section | The list; add a map from `lat` and `lng` if the design has one |
| TeamGrid (Team & open roles) | People, open roles | `TeamGrid.astro` | copy heading, teamOpenRolesIntro; one link; rows by `group`: exec, staff, open | Words in the section; rows from the organization's team | The portraits |
| Blog (Blog) | The newest posts | `Blog.astro` | copy heading; reads the posts itself | The posts | `EntryCard.astro` |
| Collection (Collection) | Entries of one type | `Collection.astro` | copy heading; rows title, summary, url, image_url, publish_at, terms, authors | The entries | `EntryCard.astro` |
| ContentPost (Content piece) | One featured entry | `ContentPost.astro` | copy heading; one row title, slug, date | The entry | The feature |
| EventsList (Upcoming events) | What is on | `EventsList.astro` | copy heading; rows title, starts_at, timezone, location, url; options.actions; with no rows, BackGold's events frame when it is sent; on the events page, the types with an upcoming event | The events | The rows; on the events page, the tabs in `../EventTypeTabs.astro` ([section 5](#events)) |
| VideoEmbed (Video) | A video | `VideoEmbed.astro` | copy caption; media url or videoUrl, videoPosterUrl | The section | The frame |
| PdfEmbed (PDF) | A document in the page | `PdfEmbed.astro` | copy title, caption; media pdfUrl | The section | The frame |
| Countdown (Countdown) | Time left | `Countdown.astro` | copy heading; one row deadline | The section, or a campaign's date | The numerals |
| Classroom (Classroom) | The courses | `Classroom.astro` | copy kicker, heading; rows title, summary, url, hero_url, lesson_count, total_seconds, access | The published courses | The cards. Each links to its syllabus |
| Course (Course) | One course and its syllabus | `Course.astro`, `../LessonList.astro`, `../CourseProgress.astro`, `../Materials.astro` | options.courseSlug; then the course itself with `course(slug)`: title, summary, hero, body, materials, lessons, progress | Which course, in the section; the rest is the course and its lessons. Also a course's own page ([section 5](#courses-and-lessons)) | The head, the list of lessons, the bar |
| Lesson (Lesson) | A lesson to watch: the visitor's next one in a course, else its first | `Lesson.astro`, `../LessonDoor.astro`, `../LessonProgress.astro` | options.courseSlug; then the lesson with `lesson(course, lesson)`: title, summary, media_url, renditions, body, materials, lock, previous, next | Which course, in the section; the rest is the lesson. Also a lesson's own page | The player's frame, the door, previous and next; keep the forms and their `data-` attributes |
| Financials (Financials) | Where the money goes | `Financials.astro`, `../TreasurerReport.astro` | the intro, year, sourceNote; one link; rows category, share, amount, note; or, when options.source is `treasurer_report`, the published reports | The section, or the treasurer's reports | The bars, the statement |
| Progress (Fundraising progress) | Raised toward a goal | `Progress.astro` | one row raised_cents, goal_cents | The campaign | The meter |
| QuickDonate (Quick donate) | Amounts that open the donate page | `QuickDonate.astro` | the intro, monthlyLabel, note; one link; options.amounts, defaultAmount, monthly | The section | The amounts. The gift is on BackGold's page |
| ShareKit (Share kit) | Posts to pass on | `ShareKit.astro` | the intro, copyLabel, shareLabel; rows network, text, href, imageUrl | The section | The cards; keep the script's `data-` attributes |
| PlatformPlanks (Platform planks) | A platform | `PlatformPlanks.astro` | copy heading; rows num, title, ethos, planks[] | The organization's platform | The planks |
| CandidateRoster (Candidate roster) | Candidates | `CandidateRoster.astro` | copy heading; rows name, office, region, issues, status, web_url, donate_url | The approved candidates | The cards |
| Scorecard (Scorecard) | Recorded votes | `Scorecard.astro` | the intro, sourceNote; rows bill, issue, vote, position, date, href | The section | The table |
| VoterTools (Voter tools) | Registering and voting | `VoterTools.astro` | the intro, electionDay, earlyVoting, idNote, datesHeading; two links; rows label, date, note; BackGold's lookup frame when it is on | The section | The dates |
| SampleBallot (Sample ballot) | A slate and measures | `SampleBallot.astro` | the intro, printLabel, endorsedLabel, measuresHeading, note; rows kind, office, name, party, region, position, summary, href, endorsed | The section | The slate |
| Map (Coverage map) | Where you are organized | `Map.astro` | copy heading, litLabel, darkLabel; links; rows region, status, url | The section | The lists; draw a map from them if the design has one |
| MovementMap (Movement map) | A live map, or the figures of a movement | `MovementMap.astro` | `embed`, BackGold's map, drawn alone; with none, copy kicker, heading, rows value, label, note and one link, the source | The section. BackGold draws its own map, heading and figures included | The numerals; with the map, only the space around it |
| MovementTicker (Movement ticker) | Live activity, or the figures of a movement | `MovementTicker.astro` | `embed`, BackGold's feed, drawn alone; with none, copy heading, rows value, label | The section. BackGold draws its own feed, heading and figures included | The numerals; with the feed, only the space around it |
| PetitionDistricts (Signers by district) | How many signers live in each district | `PetitionDistricts.astro` | copy kicker, heading; one row place, label_kind, districts[] (label, count, few), elsewhere, total | Words in the section; BackGold counts the signers | The bars and the large number. Keep "Fewer than 10" and its fixed mark ([section 5](#petitions-and-movements)) |
| PetitionRecruiters (Top recruiters) | Whose link brought the most signers | `PetitionRecruiters.astro` | copy heading; rows rank, name, count | The heading in the section; BackGold counts | The list. Names are printed as sent |
| PetitionOfficials (Who decides) | The officials, where each stands, the next event | `PetitionOfficials.astro` | copy kicker, heading, lede, standHeading; options.showHearing; one row officials[] (name, title, stance, source_url, source_label, noted_at), positions.org_name, event | Words in the section; the officials and their sources, which the organization lists in BackGold | The groups and the event card. Keep each source link, and a shape and a word on each mark |
| ConventionHero (Convention hero) | A convention's name, days, place and picture, with Register | `ConventionHero.astro`, `../convention/Hero.astro`, `../convention/SignUp.astro` | copy kicker, heading, body and media photoUrl, each in place of the event's own; the rest from the event the site is bound to | The event. Convention sections draw on a convention site only ([section 5](#conventions)) | The opening |
| ConventionFacts (Convention facts) | Its days, its place, how many have registered | `ConventionFacts.astro`, `../convention/Facts.astro` | No words of its own: the event and its convention | The event | The three facts |
| ConventionPackages (Convention packages) | The packages compared | `ConventionPackages.astro`, `../convention/Packages.astro`; with the Full layout also `../convention/AddOns.astro` | the intro; the convention's packages and add-ons | Words in the section; the event's packages | The table, and how it stacks on a phone. Choosing opens BackGold's registration |
| ConventionProgram (Convention program) | Each day's first sessions; every session with the Full layout | `ConventionProgram.astro`, `../convention/Program.astro` | the intro; the published program | Words in the section; the event's program | The days and the sessions |
| ConventionSpeakers (Convention speakers) | The first eight speakers; all of them with the Grid layout | `ConventionSpeakers.astro`, `../convention/Speakers.astro` | the intro; the program's speakers | Words in the section; the event's speakers | The portraits |
| ConventionSponsors (Convention sponsors) | The sponsors by tier | `ConventionSponsors.astro`, `../convention/Sponsors.astro` | the intro; the sponsors and, at `/sponsors`, the sponsorships for sale | Words in the section; the event's sponsors | The logos. Buying a sponsorship is on BackGold |
| ConventionRegister (Convention registration) | The closing call, with the price and Register; the registration itself with the Frame layout | `ConventionRegister.astro`, `../convention/RegisterCall.astro`, `../convention/Registration.astro` | the intro; the convention's sales; the event's `embed` | Words in the section; the event | The call; with the Frame layout, only the space around the frame |
| ConventionPages (Convention pages) | "Before you go": the pages the organization wrote | `ConventionPages.astro`, `../convention/WrittenPages.astro` | the intro; the page links of the header menu, six at most | Words in the section; the header menu and each page's description | The cards |
| Leaderboard, SocialFeed (Referral leaderboard, Social feed) | Live lists | `Leaderboard.astro`, `SocialFeed.astro` | Nothing yet: the Content API sends no rows for them, so they draw nothing | BackGold keeps the rows | Leave them out of the design |
| TakeoverBanner | A banner in the Top banner area | `TakeoverBanner.astro` | copy headline, pitch | The Top banner area | The bar |
| Donate, FormBlock, PollBlock, Petition, SignupCapture, Store, Event, Calendar, Advocacy (Donation form, Form, Opinion poll, Petition, Email signup, Store, One event, Calendar, Contact your legislators) | Money, consent and sign-ups | BackGold's frame | copy heading; `embed` | The form, petition, store or event itself | The space around the frame only. The store's and an event's own pages are yours ([section 5](#the-store)) |
| SocialFrame (Profile frame) | A picture frame for supporters | BackGold's own pages only | copy heading; no frame is sent | BackGold | Leave it out of the design |

### What the starter does not draw

- **What is inside BackGold's frames.** Forms, polls, sign-ups, the donation
  form, the petition, an event's RSVP, the Store section, the calendar and
  Contact your legislators are BackGold's
  ([section 5](#forms-donations-and-the-other-frames)). There is no version
  of them to build in your own markup.
- **The pages BackGold keeps for itself.** Run for office, the privacy and
  SMS terms pages, and the other addresses BackGold prints or sends in its
  mail (an application, a volunteer's cancel link) are BackGold's own pages
  on the organization's BackGold address. The starter has no page for them:
  link to them as BackGold gives them. On BackGold hosting `/privacy` and
  `/sms-terms` also answer on the site's domain
  ([section 4](#what-backgold-hosting-changes)).
- **Open times.** A Booking section on BackGold's own pages can show a
  meeting's next open times. The starter does not: each meeting links to the
  page that has them.
- **The other layouts of a section.** The starter draws one layout of most
  types, and each list section's opening comment names the others BackGold
  has. For those, start from a template with `eject`
  ([section 3](#from-a-template-with-eject)), or write the one you need.

## 7. The /preview route

BackGold's page editor and post editor show a frame beside the form. For a
custom site that frame is your site's own `/preview` route, on the site's
live deploy, drawing the saved draft. Each time the editor saves, the frame
reloads; when the editor selects a section, the frame scrolls to it.

The starter's `src/pages/preview.astro` does this already. Its core:

```astro
const result = await loadPreview(Astro.request)
if (!result.ok) return result.response
for (const [name, value] of Object.entries(PREVIEW_HEADERS)) Astro.response.headers.set(name, value)
```

and it then draws the draft with the same layout and components the live
route uses:

```astro
<Site title={`Preview: ${title}`} canonicalPath={result.path} noindex page={menuPage} areas={areas}>
  <PreviewBar />
  <div class:list={['layout', sidebar && 'layout-split']}>
    <div class="layout-main">
      {'page' in draft && <PageSections page={draft} siteName={siteName} />}
      {course && <Course section={pageSection('Course', course.slug)} course={course} level={1} />}
      {'entry' in draft && !course && <EntryArticle entry={draft.entry} type={type} />}
    </div>
    {sidebar && <div class="layout-rail"><Area name="sidebar" areas={areas} components={sections} class="rail" /></div>}
  </div>
</Site>
```

A draft is a page or an entry. A course's draft is drawn as its syllabus, the
draft's words over the published course's lessons. A lesson's draft is a
video entry that names no course, so it is drawn as an entry; look at the
lesson itself on the published site. Events, listings, shifts and bills have
no draft here.

On BackGold hosting `loadPreview` reads the draft through BackGold's own
connection; there is no key to set. The link is
`/preview?bg_preview=<token>&path=<path>`; a missing, bad or expired token
answers `400 BAD_PREVIEW_TOKEN`.

What you must keep true:

- **`/preview` uses the same components as the live route.** When you
  change how a page or an entry is drawn in `[...path].astro`, make the same
  change in `preview.astro`. Better, keep the drawing in shared components
  (`PageSections`, `EntryArticle`) so there is one place to change. If you
  add a page-level wrapper, a new area or a new kind of page, it goes in
  both.
- **Sections go through `<Section>`**, and the head through `<Seo>`. On
  `/preview` they write the hidden marker before each section
  (`<span id="bg-section-<id>" data-bg-section hidden>`) and the
  `<meta name="backgold-preview" content="sections">` the editor looks for,
  with the script that scrolls the page to the section being edited and
  keeps your place from one change to the next. If you loop over sections
  yourself, write the same marker and keep `<Seo>`.
- **The page may be framed by BackGold.** Send no `X-Frame-Options` and no
  `frame-ancestors` policy that forbids it, in a `_headers` file or
  anywhere else. When one does, the editor shows no frame and says "Your
  site's live deploy did not draw this draft."

### Why a placeholder is not enough

When the editor opens, BackGold fetches the preview link once and looks at
three things: the status, whether the page may be framed, and whether it
carries the marker meta. A `/preview` that answers 200 with any page at all
passes. The editor then shows that page as "the draft". An operator who
edits a headline and sees a stub, or sees the published page instead of the
draft, cannot trust the editor.

### How to check it

A custom site is done only when each preview has been compared with its
live page. For every kind of page the site draws (the home page, an inner
page, a page with a sidebar, each entry type that has pages):

1. Open the page in BackGold's editor. The frame shows your `/preview`.
2. Open the published page on the site in another tab.
3. Compare them: same layout, same sections in the same order, same menus,
   areas and footer. The only differences should be the "Draft · not
   published" bar and whatever is unsaved.
4. Change a word in the editor and wait for the save. The frame shows it.
5. Select a section lower on the page. The frame scrolls to it.

The editor frames the **live** deploy, so this walk is possible only after a
promote. To look at the `/preview` of a deploy before it is live, take a
preview link from the editor (its preview has **Open in a new tab**) and
replace the host in the address with your deploy's preview address, keeping
the path and the whole query. The link's token names the site and the page,
not the host, and lasts an hour. Do the full walk again after the promote.

## 8. Develop locally

```bash
npm install
npm run dev        # Astro's dev server on workerd, reloading as you edit
npm run check      # astro check
npm run preview    # build, then serve the built Worker with wrangler dev (the starter)
```

Local development reads BackGold over the network with **site keys**; the
keyless connection exists only on BackGold hosting. The starter reads the
publishable key from `BACKGOLD_SITE_KEY` in `wrangler.jsonc` under `vars`
(it is publishable, so that is safe to commit, and BackGold hosting leaves
it out of every deploy). An ejected template has no `BACKGOLD_*` vars in
`wrangler.jsonc`: put `BACKGOLD_SITE_KEY` in `.dev.vars`. Until a key is
set, every page shows the setup page.

Where a key comes from: the Developer page shows a site's keys while its
mode is **Built elsewhere**. Switching a site that is Hosted by BackGold to
Built elsewhere makes its publishable key, and **New secret key** makes a
secret one. While a site is in that mode BackGold does not draw it and it
takes no deploy, so do this only on a site that has no visitors yet, and
switch it back to **Hosted by BackGold** before you deploy. The keys keep
reading the site until someone revokes them.

A template site and a custom site show no keys and no mode switch. For
those, work against preview deploys
([section 9](#9-deploy-preview-promote-roll-back)): each one draws the real
site's content with your code and changes nothing a visitor sees.

For `/preview` locally, put a secret key in `.dev.vars` (git-ignored; never
commit it):

```
BACKGOLD_SECRET_KEY=bg_site_sk_…
```

Local runs differ from BackGold hosting in the ways
[section 4](#what-backgold-hosting-changes) lists. The ones that bite: a
locked entry, lesson or shift offers the site's own sign-in only once
`.dev.vars` holds the secret key, and signing in does not come back to
`localhost` ([section 5](#visitors-signing-in)); `astro dev` has no edge
cache; and no path is taken by BackGold locally, so a route of yours under
`/api` works on your machine and never on the site.

## 9. Deploy, preview, promote, roll back

Every command reads the token from `BACKGOLD_DEPLOY_TOKEN` and the site from
`backgold.json`. Progress goes to stderr and the answer to stdout; `--json`
prints BackGold's answer as JSON.

### Deploy

```bash
npx backgold deploy                       # build, upload, wait until it is ready
npx backgold deploy --preview my-branch   # the same, shown under the preview name my-branch
npx backgold deploy --promote             # the same, then make it the live site
npm run deploy:backgold                   # the starter's script for: backgold deploy --promote
```

`deploy` runs `npm run build` (`--build-command <cmd>` runs another;
`--no-build` deploys what `dist/` already holds), uploads the static files
BackGold does not already have and the Worker, and waits until the deploy is
ready, at most ten minutes. It prints the deploy's id and whether it is
live. A deploy that fails prints the reason and exits 1; nothing about the
live site changes. The build runs with your environment less
`BACKGOLD_DEPLOY_TOKEN`, so the token can never be built into the Worker.

A plain `deploy` is always safe: it changes nothing a visitor sees.

### The preview address

Every deploy has an address of its own, which `deploy` prints as
`Preview: …`. A deploy made with `--preview <name>` also answers at an
address for that name, and deploying again with the same name moves it. A
preview name is lower-case letters, digits and hyphens, at most 63
characters (keep it to 50 or it gets no address), and never `live`.

```bash
npx backgold previews                    # each preview's address
npx backgold previews --delete my-branch
```

A preview address serves the real site's content with that deploy's code.
It is open to anyone who has the link, is never indexed, and counts no page
views. Use it to show the organization the site before it is live.

### Promote

```bash
npx backgold deploys            # the kept deploys, newest first; which one is live
npx backgold promote 7f3a91c2   # make that deploy live (its id, or the start of it)
```

Promote uploads nothing; it moves the live site to a deploy BackGold already
holds, so it takes a second. It prints the address the site is live at, or
says that the site has no domain yet.

**The first promote flips the site to custom.** Until then, the template or
BackGold's renderer draws it. Before you promote for the first time:

- the organization has said yes;
- the site's domain is connected and verified
  ([section 10](#10-connect-a-domain)). A custom site with no verified
  domain is reachable at no address, and its old platform address answers
  "This site isn't ready yet";
- you have walked the preview address with the
  [checklist](#12-finished-site-checklist).

### Roll back

```bash
npx backgold rollback           # the newest ready deploy older than the live one, live again
npx backgold rollback 7f3a91c2  # or the one you name
```

Rollback is a promote of an older deploy. To take the site off your code
altogether, the Developer page's mode card has **Go back to the … template**
(when it came from one) and **Switch to BackGold hosting**; the deploys,
tokens and secrets are kept.

### Secrets

```bash
npx backgold secrets set NEWSLETTER_API_KEY   # asks for the value; it is not shown
npx backgold secrets list                     # names and dates, no values
npx backgold secrets delete NEWSLETTER_API_KEY
```

A value is never a command-line argument; pipe it in from a script. A
change reaches the live site on its next deploy.

### From CI

The same commands, with the token in a masked, protected CI variable named
`BACKGOLD_DEPLOY_TOKEN`. When `CI` is set, deploys are recorded as coming
from CI with the branch and commit. A pipeline that runs
`npx backgold deploy --preview <branch name>` on every branch and leaves
promote to a person is a good default.

### Exit codes

| Code | |
| --- | --- |
| 0 | Done |
| 1 | Failed: the deploy, the build, or a request BackGold refused |
| 2 | Usage, or a limit the build is over |
| 3 | No deploy token, one BackGold refused, or an organization without custom sites |

## 10. Connect a domain

A custom site is served only on a verified custom domain of its own, and on
its deploys' preview addresses. It is never served on the organization's
BackGold address: a request for a custom site's page there is redirected to
the site's verified domain, or answers "This site isn't ready yet" when it
has none.

Connect the domain on the site's **Domain** page in BackGold (**Sites**,
the site, **Domain**) and follow the steps it shows. Connecting a domain
takes an owner or an admin of the organization. Once BackGold has verified
the domain, the live deploy serves on it; `backgold deploys` and `promote`
print the address. Promote does not wait for a domain, which is why the
domain comes first.

Then set `SITE_URL` in `wrangler.jsonc` under `vars` to the site's
`https://` address and deploy. The site uses it for canonical links, the
sitemap and feeds; left blank, it uses the address each request arrives on.

## 11. Working for clients

- **One project per client site.** One repository, one `backgold.json`, one
  site. Do not serve two clients from one project or switch a project
  between sites with `--project` and `--token` tricks.
- **One token per site, per place it lives.** A deploy token opens one site
  and nothing else in the organization. Make one for your machine and
  another for CI, named for where each lives, so either can be revoked
  alone. Give tokens an expiry when the engagement has an end.
- **Never commit a token.** `backgold.json` is safe to commit; the token is
  not. Keep it in `BACKGOLD_DEPLOY_TOKEN`. Prefer the variable to `--token`:
  a command line is visible to other processes on the machine. Every message
  the CLI prints has anything shaped like a token replaced with
  `bg_deploy_…`. If a token leaks, revoke it under **Deploys → Deploy
  tokens** and make a new one.
- **Read the warning before you run someone else's project.** The token is
  sent to the `api` that `backgold.json` names. When that is not
  `https://api.backgold.com`, every command says so on stderr first.

### Getting access to a client's organization

BackGold has no agency or freelancer account. You are added to the client's
organization as a team member, with your own sign-in:

1. An owner or admin of the client's organization opens **Settings → Team &
   roles** and presses **Invite**. They enter your name and email and choose
   your **Access**.
2. For site work you need a role that can edit **Reach**. The client can
   make one under **Settings → Team & roles → Roles → Create role**, setting
   **Reach** to **Edit**, and pick it as your Access; or choose **Admin
   (full access)**.
3. You accept the emailed invite. The link lasts seven days. If your email
   already has a BackGold account, the same sign-in joins the new
   organization.

One sign-in can belong to many organizations. Switch between your clients
with the organization name at the left of the top bar (**Switch
organization**, then **Your organizations**).

What to tell the client before they choose:

- A role that edits Reach can edit and publish the site's pages, open the
  site's Developer page and make deploy tokens. Reach also covers the rest
  of that area (the inbox, forms and text messages), and a role cannot be
  limited to one site.
- Making a site and connecting or verifying its domain are the owner's or
  an admin's. Turning custom sites on, which starts a monthly charge to the
  client's credits, takes a role that can edit Settings. Plan for the client
  to do those three, or to make you an admin for the build.
- A client who would rather not add you can make the deploy token
  themselves and hand it to you through a password manager. You can then
  deploy, promote and manage previews and secrets, and nothing else. You
  will not be able to open the editor to check previews, so someone on their
  side has to do [section 7](#how-to-check-it)'s walk.

When the engagement ends, ask the client to revoke your tokens and remove
your access. Hand over the repository; the site keeps running without it,
and they need it to change the code.

## 12. Finished-site checklist

Content

- [ ] Every page in the design exists as a page in BackGold, made of
      sections, at the address the design gives it.
- [ ] No file under `src/pages/` or `src/lib/routes/` holds page copy. The
      only addresses of your own are for records (entries, events, bills,
      products, shifts).
- [ ] No component prints fallback words, a typed-in name, a price, a date,
      a phone number, an address or the disclaimer.
- [ ] The header and footer links come from the menus, with `page` passed to
      `<Menu>` and `<MenuButton>`.
- [ ] The three areas (`top_banner`, `sidebar`, `above_footer`) are drawn,
      and the design holds up with something in each.
- [ ] `/preview` shows no "No component for …" notice on any page, and the
      section types the design does not use still look acceptable: the
      organization can add any of them.
- [ ] Emptying an optional field in BackGold (no heading, no picture, no
      button) leaves no gap, empty tag or broken layout.

BackGold's frames and the law

- [ ] Donate, form, petition, RSVP, registration, sign-up, poll, calendar
      and advocacy modules and the Store section are BackGold's frames,
      placed with `<Embed>`.
- [ ] The store's checkout, booking and joining are links to BackGold.
      Nothing of yours takes a card, an address or consent; the starter's own
      Follow this bill card is unchanged but for its look.
- [ ] `<Disclaimer>` is on every page, in the HTML the server sends.
- [ ] Links and images go through `safeHref` and `safeSrc`; rich text
      through `Prose`, `renderMarkdown` or `sanitizeRichText`.

Look

- [ ] Brand colors come from the custom properties `brand.ts` writes; no
      brand hex is typed into CSS. Changing the brand colors in BackGold
      changes the site and text stays readable on every band.
- [ ] Every band the organization can pick (`plain`, `tint`, `panel`,
      `wash`, `contrast`) and both bleeds look right.
- [ ] Each page has one `<h1>`.

The organization's records, for each kind it has

- [ ] `/events/<slug>` draws an event, and the 404 answers for an address
      that does not exist.
- [ ] Events of two or more types: the tabs on `/events`, each type's page,
      and Add to calendar on an event ([section 5](#events)).
- [ ] The news: a search that finds something and one that finds nothing
      ([section 5](#searching-the-news)).
- [ ] `/live` looks right with nothing on and, when the organization goes
      live, with the player and the chat; the header has room for Watch Live
      ([section 5](#the-live-stream)).
- [ ] A convention: its page, `/events/<slug>/program` and the registration
      frame at `/events/<slug>/register` (on a convention site, the site's
      own addresses, each linked from the header menu) look right before
      sales open and while they are open
      ([section 5](#conventions)).
- [ ] The store: a listing, a department with a filter on, a collection, a
      listing that is sold out, and Add to cart through to BackGold's
      checkout with the right lines in it ([section 5](#the-store)).
- [ ] Volunteer shifts: the list, a shift whose sign-up shows, and one kept
      for some people ([section 5](#volunteer-shifts)).
- [ ] Courses: every lesson in a syllabus opens or shows its door, the
      members door leads somewhere (a page at `/join`), and signing in,
      finishing a lesson and signing out have been tried on the site's own
      domain ([section 5](#courses-and-lessons)).

Preview

- [ ] `/preview` draws pages and entries with the same components as the
      live route.
- [ ] Each kind of page has been opened in BackGold's editor and its
      preview compared with its live page.
- [ ] A saved edit shows in the frame, and selecting a section scrolls to
      it.
- [ ] Nothing forbids BackGold from framing `/preview`.

Hosting

- [ ] `npm run check` passes.
- [ ] `npx backgold deploy` prints no warning you cannot explain.
- [ ] No route of yours sits under a path BackGold keeps (`/api`,
      `/.well-known`, `/privacy` and the rest).
- [ ] Nothing depends on a cookie of your own, a KV namespace or any other
      binding.
- [ ] No token, secret key or `.dev.vars` is in the repository or its
      history.

Going live

- [ ] The domain is connected and verified, and `SITE_URL` is set to it.
- [ ] The organization has seen the preview address and said yes.
- [ ] After promote: the home page, one inner page, one entry, the 404 and
      a donate or form frame have been opened on the live domain.
- [ ] You know which deploy to roll back to.

## 13. Troubleshooting

### The CLI says

| Message | What it means | What to do |
| --- | --- | --- |
| `no deploy token: set BACKGOLD_DEPLOY_TOKEN …` (exit 3) | No token in the environment. | Export it in this shell, or set the CI variable. |
| `the token must be a deploy token: bg_deploy_ followed by letters and digits` (exit 3) | The variable holds something else: a site key, a truncated paste, quotes. | Paste the whole token, without quotes or spaces. |
| `Invalid or expired deploy token (INVALID_TOKEN, HTTP 401)` and `The deploy token was refused …` (exit 3) | Unknown, revoked or expired, or the site is gone. | Make a new token on the Developer page. |
| `This deploy token lacks the … scope. (SCOPE, HTTP 403)` (exit 3) | The token cannot do this: a token has the scopes `deploy`, `promote` or both, and `npx backgold whoami` lists them. | Use a token that has the scope the message names. |
| `this organization does not have custom sites on BackGold yet …` (`NOT_ENTITLED`, exit 3) | Custom sites are off for the organization. | Turn them on in BackGold ([section 2](#2-what-you-need)). |
| `Site not found (NOT_FOUND, HTTP 404)` | The token is for another site than `backgold.json` names, or the site was removed. | `npx backgold whoami`, then `npx backgold link` again. |
| `no backgold.json in …: run backgold link first`, or `backgold.json in … names no site: run backgold link` (exit 2) | The project is not linked. | `npx backgold link`. |
| `warning: the deploy token goes to …, not https://api.backgold.com` | `backgold.json`'s `api` (or `--api`) names another origin. | Stop unless you know why. Fix `backgold.json`. |
| `This site is built elsewhere and takes no deploy (SITE_MODE, HTTP 409)` | The site's mode is Built elsewhere. | Switch it to Hosted by BackGold on the Developer page. |
| `the build failed (… exited with N)` | Your build. | Run `npm run build` and read its output. |
| `… does not exist: build the site first` | `--no-build` with no `dist/`. | Drop `--no-build`. |
| `no wrangler.json under …/dist: the site must build with the Cloudflare adapter` | The project does not use `@astrojs/cloudflare`. | Add the adapter; see `astro.config.mjs` in the starter. |
| `more than one wrangler.json under …/dist` | A stale build beside a new one. | Delete `dist/` and build again. |
| `… sets compatibility flag … ; BackGold hosting allows only nodejs_compat and global_fetch_strictly_public` (exit 2) | A flag in `wrangler.jsonc`. | Remove it. |
| `the Worker's modules come to …, over BackGold hosting's … Worker limit`, or another "over … limit" line (exit 2) | A limit from [section 4](#what-backgold-hosting-changes). Nothing was uploaded. | Shrink what the message names. |
| `template.json is not a template manifest BackGold can read: …` (exit 2) | The manifest does not parse; each problem is listed as `path: message`. | Fix those keys ([section 6](#layouts-and-templatejson)). |
| `warning: … vars BACKGOLD_SITE_KEY, BACKGOLD_API_ORIGIN are left out …` | Expected: BackGold sets those itself. | Nothing. |
| `warning: … names …; BackGold hosting gives the Worker its own bindings and leaves these out` | A binding in `wrangler.jsonc` will not exist on the site. | Remove the code that needs it, or the binding. |
| `A site can make 30 deploys a day. Try again later. (DEPLOY_RATE, HTTP 429)` | The daily limit. | Wait; build and check locally in the meantime. |
| `A preview name is lower-case letters, digits and hyphens … (BAD_PREVIEW, HTTP 400)` | A branch name with a slash or capitals. | Pass a cleaned name. |
| `A site can hold 20 previews. Remove one first. (ALIAS_LIMIT, HTTP 409)` | Too many preview names. | `npx backgold previews --delete <name>`. |
| `Only a deploy that finished can go live (DEPLOY_NOT_READY, HTTP 409)` | Promoting a deploy that failed or is still deploying. | `npx backgold deploys`, then promote a `ready` one. |
| `This site changed while you were working; try again (SITE_CHANGED, HTTP 409)` | Someone else promoted or switched the site at the same moment. | Run `npx backgold deploys` and decide again. |
| `deploy … failed:` and a reason | BackGold could not start the Worker; the reason is the one given. The live site is unchanged. | Fix what it names and deploy again. |
| `deploy … was still … after 10 minutes` | The CLI stopped waiting. | `npx backgold deploys` shows where it got to. A deploy left deploying is marked failed later; deploy again. |
| `there is no ready deploy older than the live one … to roll back to` | Nothing to roll back to. | Name a deploy, or use the Developer page to leave custom. |
| `Deploys are not set up on this server (DEPLOYS_UNAVAILABLE, HTTP 503)`, `The deploy could not be started. Try again. (QUEUE_UNAVAILABLE, HTTP 503)`, or `(CLOUDFLARE, HTTP 502)` | BackGold's side. | Try again; if it persists, tell BackGold, with the deploy id. |
| `BACKGOLD_* names, ENVIRONMENT and ASSETS are reserved …` (exit 2) | A secret named like something BackGold sets. | Choose another name. |
| `there is no … template in @backgold/templates …; it has …` (eject, exit 2) | A key the publish does not list. | Use one of the keys it lists. |
| `… is not empty; eject writes only into a new or empty directory` (exit 2) | The target directory has files. | Name a new directory. |

### The site says

| What you see | What it means | What to do |
| --- | --- | --- |
| "Almost there: connect this site to BackGold" on every page, locally | `BACKGOLD_SITE_KEY` is missing or not a publishable key. | [Section 8](#8-develop-locally). |
| "This site isn't ready yet." (HTTP 503) on the organization's BackGold address | The site is custom and has no verified domain (`CUSTOM_SITE_NEEDS_DOMAIN`), or no live deploy (`NO_LIVE_DEPLOY`). | Connect the domain; promote a deploy. |
| The live domain shows the old template | No deploy has been promoted, or the promote was rolled back. | `npx backgold deploys`. |
| A publish in BackGold does not show | Each copy of the Worker re-checks the content version at most once a minute. | Wait a minute. There is no webhook on BackGold hosting. |
| A preview address answers 404, or 410 | The name points at nothing; the deploy was deleted. | `npx backgold previews`; deploy again with the name. |
| `/preview` answers `400 BAD_PREVIEW_TOKEN` | The link is missing its token, or the token is bad or more than an hour old. | Open the preview from the editor again. |
| `/preview` answers `502` or `504 PREVIEW_UNAVAILABLE` | Reading or drawing the draft failed, or BackGold did not answer in ten seconds. | Look for an error your components throw on a draft (a field that is `null` on an unpublished entry). |
| The editor: "Your site's live deploy did not draw this draft." | `/preview` on the live deploy did not answer 2xx, or a header forbids framing it. | Open the preview link in a new tab and read the status; remove `X-Frame-Options` and any `frame-ancestors` that excludes BackGold. |
| The editor: "Connect a domain to preview this site." | The site has no verified domain and no live deploy with a preview address. | Connect the domain, or promote a deploy. |
| The editor's frame opens at the top and never scrolls to a section | No section markers. | Draw sections with `<Section>` and keep `<Seo>` in the head. |
| The editor shows the published page, not the draft | `/preview` ignores `loadPreview`'s result and draws the live read. | Draw `result.preview`. |
| A route of yours under `/api/…` answers BackGold's 404 | `/api` is BackGold's on every site. | Move the route. |
| A cookie you set never comes back | Only `bg_visitor` passes. | Do not use cookies of your own. |
| `/auth/sign-in` answers 404 on the site | The `/auth/` routes need a secret site key, which BackGold hosting does not allow; there the routes are under `/_backgold/`. | Something links to `/auth/` by name. Use `signInHref`, `signOutHref` and `progressPath` from `src/lib/visitor.ts` ([section 5](#visitors-signing-in)). |
| A locked entry shows only its teaser | The visitor is not signed in, or is not someone the entry is kept for. | Pass `visitorReads` to the read, as the catch-all does. |
| Signing in on a deploy's preview address ends up on the live site | The portal sends a visitor back to the site's connected domain only. | Expected. Test signing in on the domain. |
| A members-only lesson's door has no button | The site has no published page at `/join`. | Make one in BackGold with a Membership section, or change `JOIN_PAGE` in `src/lib/courses.ts`. |
| A link to a lesson opens the video's own page, outside the course | The link uses `lesson.url`, the video entry's address. | Use `lessonPath(answer)`, or the lesson's row in the course ([section 5](#courses-and-lessons)). |
| `/events/<type>` is the 404 | The type has no upcoming event, or the organization has no page at `/events` with an EventsList section. | Expected for the first. For the second, make the page in BackGold. |
| The events page shows no tabs | Fewer than two types have an upcoming event, or the list is not the page's first EventsList. | Expected. |
| `/events/<slug>` shows a list of events, not the event | The slug is also the name of an event type with an upcoming event, which wins. | Change the event's slug in BackGold. |
| Watch Live is not in the header, or is still there | The stream is not live yet, or the change is less than about a minute old. | Wait a minute. A menu with its own link to `/live` gets no second one. |
| A news search shows the whole list | The search is shorter than 2 characters or longer than 80. | Expected. |
| `/store` is the 404 | The organization has no published listing. | Publish one in BackGold. |
| `/store` shows a page, not the shop | A page is published at that address, and a page always wins. | Move the page, or link its visitors to a department or a collection. |
| "We could not read the prices just now" in the store | The live read failed for that view; no old price is shown in its place. | Reload. If it persists, look for `The live prices could not be read` in the output of `npm run dev`. |
| A Convention section draws nothing | The site is not bound to an event, the event has no public page yet, or the event holds nothing of that kind. | See [section 5](#conventions). |
| A petition section beside the petition draws nothing | BackGold has nothing to show in it yet: no signers in a district, no recruiters, no officials listed. | Expected. It draws when there is something. |
| A shift shows no count of spots | The count is read in the browser when the page opens; scripts are off, or the read failed. | Expected. The sign-up frame says it too. |
| A link to `#<anchor>` lands at the top of the page | The anchor is on a section `DefaultSection` draws, or it is not a letter followed by letters, digits, hyphens or underscores. | Put it on the section above ([section 5](#anchors-linking-to-part-of-a-page)). |
| A read throws `BackgoldApiError` with `BAD_CURSOR` or `BAD_QUERY` | A list's `?cursor=` or search term the API will not take. | Let `resolveRoute` handle paging; trim a search to 2–80 characters. |

When none of this fits, read the installed packages before you guess:
`node_modules/@backgold/astro/README.md`,
`node_modules/@backgold/content/README.md` and
`node_modules/@backgold/cli/README.md` are the references for the versions
this project has, and `npx backgold <command> --help` prints each command's
options.
