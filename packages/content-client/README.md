# @backgold/content

A typed client for the BackGold headless Content API (`/api/content/v1`). It
reads a site's pages, menus, sections, entries, events, types, terms, authors,
redirects and sitemap with a site key, caches every read under the site's
content version, and helps with the two other things a partner site needs:
verifying BackGold's webhooks and serving "Preview on your site".

It has no dependencies and runs anywhere `fetch` and Web Crypto exist: Node
20+, Cloudflare Workers, Deno, Bun and browsers. Responses are the API's own
JSON, unchanged and typed.

The full API reference is at
<https://api.backgold.com/api/content/v1/docs>. The developer guide,
[docs/HEADLESS-CONTENT-API.md](../../docs/HEADLESS-CONTENT-API.md)
(<https://github.com/BackGoldHQ/sites/blob/main/docs/HEADLESS-CONTENT-API.md>),
covers keys, rendering, caching, preview and webhooks in depth.

## Install

```bash
npm install @backgold/content
```

## Create a client

```ts
import { createClient } from '@backgold/content'

const bg = createClient({ key: process.env.BACKGOLD_SITE_KEY! })
```

The key comes from the site's **Developer** page in BackGold.

| Key | Starts with | Where it may live | What it reads |
| --- | --- | --- | --- |
| Publishable | `bg_site_pk_` | Anywhere, a browser included | Published content |
| Secret | `bg_site_sk_` | Your server only | Published content, drafts and previews |

`createClient` throws a `TypeError` for anything that is not a site key as
BackGold mints it (the prefix, then letters and digits; the message never
repeats the key), and `SecretKeyInBrowserError` for a secret key in a browser
page or a browser worker. Cloudflare Workers are servers and may hold one.

**First-party reads.** A site Worker running inside BackGold's own namespace
reads without a key: pass the service binding to the API as `fetch` and the
site's id as `firstParty`. Every request names the site with an
`X-BackGold-Site` header and carries no `Authorization`; the reads are
secret-level (drafts and previews included), so `createClient` refuses them in
a browser with `SecretKeyInBrowserError` too. This only works through
BackGold's binding; a site built elsewhere always uses a key.

```ts
const bg = createClient({
  firstParty: { siteId: env.BACKGOLD_SITE_ID },
  fetch: (input, init) => env.BACKGOLD_API.fetch(input, init),
})
```

Give exactly one of `key` and `firstParty`; anything else is a `TypeError`. A
site id is 1–64 letters, digits, `_` or `-`.

Options:

| Option | Default | |
| --- | --- | --- |
| `key` | | The site key. Exactly one of `key` and `firstParty`. |
| `firstParty` | | `{ siteId }`, for a site Worker inside BackGold's namespace (above). Exactly one of `key` and `firstParty`. |
| `apiOrigin` | `https://api.backgold.com` | Where the API lives. The key (or site id) is sent nowhere else. |
| `cache` | `memoryCache()` | Where reads and the content version are kept. See [Caching](#caching). |
| `maxVersionAgeSeconds` | `60` | How long a known content version is trusted before `/site` is checked again. `0` checks on every read. |
| `cacheTtlSeconds` | `3600` | How long a stored read may live. A value under 1 is raised to 1; each store keeps its own floor (KV's is 60). |
| `sharedEvents` | `false` | Ask for the events other organizations share on every read that can list them (see `events()` below). |
| `onNoStore` | | Called when a published read answers `Cache-Control: no-store` (something in it could not be rendered this time): the client returns it and does not store it, and a page drawn from it is not one to store. |
| `onModuleVersion` | | For BackGold's own templates: called by every published read with the module version its answer is of (see [Caching](#caching)). |
| `fetch` | `globalThis.fetch` | The fetch to use. |

## Reading content

Each method is one endpoint. A 404 for the thing you named (a page, entry,
menu, … that does not exist or is not published) is `null`. A 404 for the site
itself (removed, or its headless access switched off) throws, as does any
other error: a `BackgoldApiError` with the HTTP `status` and the API's `code`
(`INVALID_KEY`, `BAD_CURSOR`, `SECRET_KEY_REQUIRED`, `NOT_FOUND`, …;
`HTTP_<status>` when the answer had no code). A path argument that is `.` or
`..` throws a `TypeError` before any request.

**`site()`**: the site's name, brand, social links, SEO defaults, the legal
line every page must show, and the content version.

```ts
const { site, legal, version } = await bg.site()
```

**`menu(key)`**: `primary`, `footer` or `utility`, as a tree. `null` for a key
the site does not have.

```ts
const primary = await bg.menu('primary')
for (const item of primary?.items ?? []) console.log(item.label, item.url)
```

**`pages()`**: the published pages.

```ts
const { pages } = await bg.pages()
```

**`page(slug, { preview? })`**: one page as ordered sections. `home` is the
home page.

```ts
const home = await bg.page('home')
if (!home) return notFound()
```

**`section(key)`**: `header`, `footer`, or a synced section by its key.

```ts
const header = await bg.section('header')
```

**`types()`**: the content types and their fields.

```ts
const { types } = await bg.types()
```

**`entries(type, { term?, q?, limit?, cursor?, preview? })`**: one page of a
type's entries, newest first, with `next_cursor`. `null` for an unknown type.

```ts
const first = await bg.entries('post', { limit: 10, term: 'taxes' })
const second = first?.next_cursor ? await bg.entries('post', { limit: 10, cursor: first.next_cursor }) : null
```

`q` searches titles and summaries, ignoring case: 2 to 80 characters once
trimmed, else a `BAD_QUERY` error. A search is one page of at most 20
(`next_cursor` is `null`, and it takes no `cursor`); it combines with `term`.

```ts
const found = await bg.entries('post', { q: 'levy', limit: 10 })
```

**`allEntries(type, { term?, limit?, preview? })`**: every entry of a type,
walking the cursor for you. It yields nothing for an unknown type.

```ts
for await (const entry of bg.allEntries('post')) console.log(entry.title, entry.url)
```

**`entry(type, slug, { preview? })`**: one entry with its body and field
values, and the `areas` of the page it is shown on.

```ts
const post = await bg.entry('post', 'levy-explained')
const markdown = post?.entry.body.markdown
const sidebar = post?.areas.sidebar ?? []
```

**`events({ type?, cursor?, limit?, sharedEvents? })`**: the organization's upcoming public
events, soonest first, one page at a time (1 to 50, default 20), with
`next_cursor`. Each row is an EventsList section's row: `sells_tickets` says
whether the event sells tickets now, and `tickets_url` is its own page when it
does. `types` counts every upcoming event by type (`key`, `label`,
`upcoming`), whatever `type` narrowed the page to, so it can drive a filter.

```ts
const { events, types, next_cursor } = await bg.events({ type: 'fundraiser', limit: 12 })
```

Going and seats left change between publishes, so they are not in this read.
Ask `GET /api/content/v1/events/live?ids=<id>,<id>` (1 to 50 ids) with your
key, from the browser if you like: it answers `{ events: [{ id, going,
seats_left }] }` (`seats_left` is `null` without a capacity), is cached for 30
seconds, and is never keyed on the content version, so don't read it through
`raw`.

```ts
const ids = events.map((e) => e.id).join(',')
const res = await fetch(`https://api.backgold.com/api/content/v1/events/live?ids=${ids}`, {
  headers: { Authorization: `Bearer ${publishableKey}` },
})
const { events: counts } = await res.json()
```

**Shared events.** An organization can list the events of organizations it is
connected to in BackGold. They are left out unless a read asks:
`events({ sharedEvents: true })`, `page(slug, { sharedEvents: true })` (an
EventsList section's rows), `menu(key, { sharedEvents: true })` (a shared
event alone then shows the Events link) and `preview(token, { sharedEvents:
true })`, each sent as `?shared=1`. `createClient({ sharedEvents: true })`
asks on all four; a call's own `sharedEvents` wins. A shared row carries
`shared_by`, the other organization's name, and its `url` (and `tickets_url`)
is the event's page on that organization's own address. Link to it as given
and say whose event it is: `event(slug)` is `null` for it, and
`/events/live` has no counts for it.

```ts
const { events } = await bg.events({ sharedEvents: true })
for (const e of events) console.log(e.title, e.url, e.shared_by ? `Shared by ${e.shared_by}` : '')
```

**`event(slug)`**: one public event for its own page, or `null`. BackGold
links every event to `/events/<slug>` on the organization's site (the event's
button in an email, a ticket, its share link), so a site draws a page at that
address from this read: the event's list row, its `description` (sanitized
prose HTML), `venue`, `address`, `image_url` and `directions_url`, and
BackGold's RSVP and tickets as `embed`, plus the page's `areas`. An unlisted
event opens from its link and an ended one stays readable, so an old link
keeps its page; `events()` lists neither. Answer a 404 when it is `null`.

```ts
const found = await bg.event('liberty-dinner')
if (!found) return new Response(null, { status: 404 })
const { event, areas } = found
// event.title, event.starts_at (show it in event.timezone), event.venue,
// event.description, and event.embed.iframe for the RSVP and tickets frame
```

**`eventConvention(slug)`**: one public event as a convention's page reads
it, or `null` (`GET /events/:slug/convention`): its `phase`, `going` and
`seats_left`, the packages, add-ons and sale windows on `offer`, the
published `program` (days with their sessions, rooms, tracks, speakers) and
the `sponsors` by tier with the sponsorships for sale. An event with none of
these answers the same shape with empty lists. Every price, count and the
phase are as of `as_of`: the read is outside the content version, never
stored and never held, so every call is one request (the api caches it 30
seconds). `null` when the organization has no public event with the slug,
for the slug `live` (no request made), and on an api older than the route
(a 404).

```ts
const found = await bg.eventConvention('liberty-dinner')
if (found) {
  const { phase, offer, program, sponsors } = found.convention
}
```

**`shifts({ cursor?, limit?, signupModule? })`**: the organization's open volunteer shifts,
soonest first, one page at a time (1 to 50, default 20), with `next_cursor`.
Each row has its title, `starts_at` and `ends_at` (show them in `timezone`),
`location`, `capacity` (`null` for no limit), `signed_up`, `waitlisted`, its
`state` (`open`, `full`, `waitlist`, `closed`) and `signup_url`, BackGold's
signup card for it: link there. The counts move between publishes, so, as
for events, ask `GET /api/content/v1/shifts/live?ids=<id>,<id>` from the
browser for `{ shifts: [{ id, signed_up, waitlisted, state }] }` (cached 30
seconds, never by version). `signupModule` is for BackGold's own templates:
the slug of the one shift on this page of the list whose signup card to send
rendered, as its `signup_module`.

```ts
const { shifts } = await bg.shifts({ limit: 10 })
```

**`bills({ q?, cursor?, limit? })`**: the bills the organization has published
(BackGold's Bills), of its legislature's current session, newest action first,
one page at a time (1 to 100, default 25), with `next_cursor`. Each row has
its `citation` ("HB 96"), `title`, `stage` (`label`, `detail`, and `step`, 1
to 5), `latest_action`, `next_hearing`, the organization's `stance`
(`support`, `oppose`, or `null` when it takes neither side) and `path`, the
bill's page on the site (`/bills/<slug>`). `q` narrows the list to a bill
number or words of a title; `total` counts the bills matching it.
`legislature` and `session_name` say where the bills are from. An
organization without Bills lists none.

**`bill(slug)`**: one published bill for its own page, or `null`: its list
row, its `steps` (the five points of its path, each `done`, `current` or
`later`, with a day or a committee as `note`), its primary `sponsors`,
`source_url` (the bill at the legislature) and the organization's `position`.
`position` is `null` when the organization has published the bill without one:
draw nothing in its place. `summary` is ComityNews's plain-language summary
(plain text, paragraphs split on blank lines): credit it to ComityNews and
link `comity_url`, the bill's page there, as given. `advocacy_embed` is the
organization's contact-your-legislators module for the bill when it has
published one: place it with `<Embed>` and build no form of your own.
`follow` is `{ open, org_id, turnstile }` while the organization lets
visitors follow its bills by email, and `null` while it does not. A site on
BackGold hosting draws a "Follow this bill" form for it, which posts JSON
`{ slug, email }` to `/api/public/bills/<org_id>/follow` on the site's own
host: a 201 means the address is following and has been sent one note, and
the answer is the same whether or not it followed already. That route
answers no other origin, so a site on a host of its own draws no form.
`follow.turnstile` is `{ site_key, challenge_url }` where the api runs a bot
check on that route, and `null` where it runs none (send no token). With it,
the form frames `challenge_url` for a token and sends it in the same body as
`turnstile_token`; `mountTurnstile` from `@backgold/astro/turnstile` is that
frame. One follow spends a token.

```ts
const { bills, legislature } = await bg.bills()
const found = await bg.bill('136-hb-96')
if (!found) return new Response(null, { status: 404 })
const { bill } = found
// bill.position?.heading ("We support HB 96"), bill.summary, bill.comity_url,
// bill.steps, bill.advocacy_embed for "Tell your legislator", and
// bill.follow for "Follow this bill"
```

**`products({ department?, collection?, attr?, cursor?, limit? })`**: the store's
published listings, newest first, one page at a time (1 to 50, default 20),
with `next_cursor`, the department tree (`departments`, each node counted with
its descendants; only departments whose storefront page is on, each hanging
from its nearest listed ancestor) and the site's published `collections`.
`department` narrows to a node and everything under it; `collection` to a
collection's members in its order; `attr` to listings with those filterable
attribute values, by key (`{ color: ['red', 'blue'], size: 'm' }` is red or
blue, and size m; sent as one `?attr=<key>:<value>` per value, and a malformed
one is a 400 `BAD_ATTR`). With `department`, `facets` lists that
department's filterable attributes for a filter panel, each
`{ key, label, kind, values: [{ value, count }] }`, a value's count taken
under every other key's `attr` (so a chosen value's siblings keep theirs),
most first, at most 50; it is `[]` without `department`. A listing's `department` path names every
department above it, each with `category_page`: false when that department's
page is off, so name it without a link. Each listing carries its `url` on your site (`/store/<slug>`),
`buy_url` (its page on BackGold), photos, `price_from_cents` and
`price_to_cents`, `availability`, a word (`in_stock`, `low`, `out`,
`preorder`), never a count, and `counts_as_contribution` (say so before the
buyer adds a listing that counts).

**`product(slug)`**: one listing for its own page, or `null`: its items,
`manufacturer`, `ship_to` (`buyer`, `store` or `third_party`),
`counts_as_contribution`, `description_html`, the `attributes` its department defines (in their order),
`seo`, `structured_data` (a schema.org `Product` with an `Offer` per item,
ready to serialize into the page), up to eight `related` listings from its
collections, and the `areas` of a page that holds the store.

**`collections()`** and **`collection(slug)`**: the published collections on
the site, and one with its `body.markdown` and its member listings in order
(`null` for an unknown slug). A member that is not published is left out.

```ts
const { products, departments, collections } = await bg.products({ department: 'apparel', limit: 12 })
const page = await bg.product('westmark-liberty-tee')
```

**`productsLive({ ids })`**: each named listing's items' price, compare-at
price and availability now, and the checkout `questions` its line asks (`scope`
`order` or `unit`), from `GET /products/live?ids=` (1 to 50 ids; a TypeError
before any request otherwise). A sale moves these without a publish, so this
read is never stored and never keyed on the content version. From a browser,
ask the address yourself with the publishable key, as for events' live
counts.

**`live()`**: the organization's YouTube stream while its connected channel
is live or has one scheduled, else `null` (`GET /live`). It carries `status`
(`live` or `upcoming`), `video_id`, `url` (the watch address), `embed_url`,
`title`, `thumbnail_url`, `scheduled_start_at`, `started_at` and
`channel_title`. It is never keyed on the content version: the client holds
the answer in memory for 60 seconds (the api's own `max-age`) and never writes
it to the store, so asking on every request costs one api request a minute.
An api that has no `GET /live` answers `null`; any other failure throws.

**`runSurface()`**, **`runApplicationSurface(token)`**,
**`policySurface(kind)`**, **`completeInfoSurface(token)`** and
**`volunteerCancelSurface(token, { done? })`**: the pages at addresses BackGold prints
or mails (`/run`, an applicant's link, `/privacy` and `/sms-terms`, a donor's
missing details, a shift's cancel link), for one of BackGold's own templates
to draw in the site's look. The api answers them only to such a template on
BackGold hosting: a client with a site key, and a custom site, get `null`.
Each answers the page's `title`, for the document alone: what is on the page
draws its own heading. A policy (`privacy` or `sms-terms`) is its `html`;
every other answers the `state` the page is in and exactly one of `module`, a
`SiteModule` to place as it is, and `notice`, `{ heading, body }` in plain
text to set in the site's type. None is stored or held, so every call is one request: the three that
take a token are one person's, and what the other two show changes without
moving the content version. `done` says the cancel was just sent (the page's
address carries `?done=1`), so the answer thanks the volunteer.

```ts
const stream = await bg.live()
if (stream?.status === 'live') console.log('On the air:', stream.title)
```

**`terms(taxonomy)`**: a taxonomy's terms.

```ts
const tags = await bg.terms('tag')
```

**`authors()`** and **`author(slug)`**: the public faces of the site's
bylines.

```ts
const { authors } = await bg.authors()
const dana = await bg.author('dana-k')
```

**`redirects()`**: the site's redirect rules. Your server must honour them.

```ts
const { redirects } = await bg.redirects()
const rule = redirects.find((r) => r.source === pathname)
```

**`sitemap()`**: every public address of the site, each with its `kind`:
`page`, `type_index`, `entry`, and, when the store has a published listing,
`store`, `department`, `product` and `collection`.

```ts
const { urls } = await bg.sitemap()
```

**`areas({ holds })`**: the areas for a route of yours that has no BackGold
page behind it (a donate page you drew around the donate embed, say),
described by the modules it holds: module kinds (`donation_form`, `form`,
`signup`, `petition`, `poll`, `event`, `store`, `advocacy`) and
`form:<form id>` for one form, at least one entry. Cached and versioned like
every read. An empty list, or an entry that is neither, throws a `TypeError`
before any request.

```ts
const { areas } = await bg.areas({ holds: ['form:frm_vol', 'signup'] }) // GET /areas?holds=form:frm_vol,signup
```

Pages, entries and entry lists carry the same `areas` object: every area of
the site by its key, each an ordered list of items whose `sections` you draw
there.

**`visibleNow(item, now?)`**: whether an area item shows at `now` (Unix
milliseconds, default `Date.now()`): its `from` is unset or has come, and its
`until` is unset or still ahead. The API sends items whose `from` is ahead, so
check every item when the page is viewed. An instant that does not parse
counts as unset, so a malformed string never hides content. It is a plain
function, exported beside `createClient`.

```tsx
import { visibleNow, type Areas } from '@backgold/content'

export function Area({ areas, name }: { areas: Areas; name: string }) {
  const items = (areas[name] ?? []).filter((item) => visibleNow(item))
  if (items.length === 0) return null
  return items.map((item) => (
    <aside key={item.key} aria-label={item.label}>
      {item.sections.map((s) => <Section key={s.id} section={s} />)}
    </aside>
  ))
}
```

A site that caches its HTML runs the same check in the browser too.

**`preview(token)`**: the draft a preview link names. Secret key only. See
[Preview](#preview). A page or an entry token answers that draft; a `site`
token answers `{ kind: 'site', site }`, the whole site as it stands.

```ts
const draft = await bg.preview(token)
```

For a `site` token, draw the site with a client made for that one preview,
`createClient({ firstParty: { siteId }, fetch, preview: token })` (or a
secret `key`): every request it sends carries the token as
`X-BackGold-Preview` (`PREVIEW_HEADER`), none of its reads is stored, and on
BackGold's own deploys its reads answer the site as it stands. Elsewhere the
api ignores the header.

**`raw(path, query?, { preview? })`**: any `GET` under `/api/content/v1` this
client does not name yet, cached and versioned like the rest. `null` on a 404
for the thing named. A `preview=1` query or a path under `/preview/` makes it a
preview read: secret key only, never cached.

```ts
const page = await bg.raw<{ page: { title: string } }>('/pages/about')
```

## Caching

Every published read is stored under the site's **content version**, a number
BackGold raises whenever anything the API serves changes. The store key is

```
<scope>:v<version>:<path>?<query sorted by name>
```

where `<scope>` is the first 16 hex characters of the SHA-256 of your key (the
key itself never reaches a store). This is the same rule the API's own edge
cache uses. A new version is a new key, so a publish never needs a purge: the
next read misses, fetches and stores the new answer. Old entries expire on
their own.

How the client knows the version:

- **Every answer** carries `X-Content-Version`, and the client moves to it.
  To one of BackGold's own templates it also carries what draws the modules
  now, which a BackGold deploy changes with no content change: the client
  learns it the same way, keeps it beside the version and stores reads under
  both (`moduleVersion()`). No other reader is sent one.
- **A version older than `maxVersionAgeSeconds`** (60 by default) is checked
  with one `GET /site` and `If-None-Match`. An unchanged site answers `304`,
  which costs nothing. Concurrent reads share that one check. So without a
  webhook, a site is at most a minute behind.
- **`setVersion(n)`** trusts `n` straight away. A webhook receiver calls it.
  It never goes backwards: it re-reads the store's record every time and
  ignores a version lower than the larger of memory and the store, because
  webhooks can arrive out of order, and writes only a version newer than the
  store's. Two processes writing at the same moment can still race (KV has no
  compare-and-swap). Call `bust()` first to go back.
- The version is kept in memory and in the store, so a store shared between
  processes (KV, the filesystem) shares it too. The record is rewritten when
  the version changes or its last confirmation is more than five seconds old,
  not on every fetch (KV takes one write per key per second).

`bg.version()` returns the version the client trusts (`null` before the first
read). `bg.bust()` forgets the version, in memory and in the store, and the
held `live()` answer; the next read re-learns it (another process sharing the store may already have written
a newer one).

While the version is trusted, a read the store already holds makes no request
at all.

### Stores

| Store | Import | Where it keeps reads |
| --- | --- | --- |
| `memoryCache({ max? })` | `@backgold/content` | A `Map` in the process, at most `max` (500) values. The default. |
| `cacheApiStore({ cache?, prefix? })` | `@backgold/content` | The Workers Cache API (`caches.default` unless you pass one). Per data center; may evict early. |
| `kvStore(namespace, { prefix? })` | `@backgold/content` | A Workers KV namespace. KV needs a ttl of at least 60 seconds, so shorter ones are raised to 60. |
| `fsCache(dir)` | `@backgold/content/fs` | One file per key under `dir`, for a Node build step. |

```ts
import { createClient, kvStore } from '@backgold/content'

const bg = createClient({ key: env.BACKGOLD_SITE_KEY, cache: kvStore(env.BACKGOLD_CACHE) })
```

```ts
import { createClient } from '@backgold/content'
import { fsCache } from '@backgold/content/fs'

const bg = createClient({ key: process.env.BACKGOLD_SITE_KEY!, cache: fsCache('.backgold-cache') })
```

A store is any object with `get`, `set`, `delete` and `clear` (the
`CacheStore` type). `clear()` on the Cache API and KV stores removes only the
keys that store wrote in the current process, because neither can list its
entries cheaply; anything older expires under its ttl. A store that fails
makes a read go to the network instead; `setVersion` and `bust` surface the
store's error.

## Webhooks

BackGold can POST seven content events to your endpoint: `site.published`,
`content.published`, `content.unpublished`, `menu.updated`,
`redirects.updated`, `site.content.product.updated` (a store listing's
public face changed) and `site.content.collection.updated` (a collection
or its members changed). Each one carries the site's new `content_version`.
Calling `setVersion` with it makes the next read fetch fresh content. It
ignores a version older than the one it knows, so call it for every event.

```ts
import { createClient, kvStore, parseContentEvent, verifyBackgoldWebhook } from '@backgold/content'

export async function handleWebhook(request: Request, env: Env): Promise<Response> {
  const rawBody = await request.text() // the raw body: re-serialized JSON breaks the signature
  const valid = await verifyBackgoldWebhook({
    rawBody,
    signature: request.headers.get('X-BackGold-Signature'),
    secret: env.BACKGOLD_WEBHOOK_SECRET, // whsec_…
  })
  if (!valid) return new Response('Bad signature', { status: 401 })

  const event = parseContentEvent(rawBody)
  if (event && event.data.site_domain_id === env.BACKGOLD_SITE_ID) {
    const bg = createClient({ key: env.BACKGOLD_SITE_KEY, cache: kvStore(env.BACKGOLD_CACHE) })
    await bg.setVersion(event.data.content_version)
  }
  return new Response(null, { status: 204 })
}
```

- `verifyBackgoldWebhook` checks `X-BackGold-Signature` (`t=<unix
  seconds>,v1=<hex>`): HMAC-SHA256 over `<t>.<rawBody>` with your signing
  secret, compared in constant time. It rejects a timestamp more than
  `toleranceSeconds` (300) from now in either direction, old or in the
  future, and answers `false`, never throws, for anything malformed.
- `parseContentEvent` returns the event for the seven content events (with a
  whole-number `content_version` of 0 or more) and `null` for anything else. It copies only `id`, `type`, `created_at` and
  `data.site_domain_id`, `content_version`, `page_id`, `content_item_id`,
  `menu_key`, `product_id`, `collection_id`.
- One endpoint serves every site of an organization, so compare
  `data.site_domain_id` with your site's `site.id`.
- Each event is delivered once and is not retried. The `/site` check is the
  backstop that catches a missed event.

## Preview

"Preview on your site" sends an editor to your preview route with
`?bg_preview=<token>&path=<the page's path>`, and the Developer page's
**Send a test preview** calls it the same way for the home page. Read it with
a secret key, on the server, and never cache the answer.

```ts
import { createClient, previewFromRequest } from '@backgold/content'

const bg = createClient({ key: process.env.BACKGOLD_SECRET_KEY! }) // bg_site_sk_…, server only

export async function previewRoute(request: Request): Promise<Response> {
  const preview = previewFromRequest(request.url)
  if (!preview) return new Response('Missing bg_preview', { status: 400 })
  const draft = await bg.preview(preview.token) // throws BAD_PREVIEW_TOKEN when expired
  if (!draft) return new Response('Not found', { status: 404 })
  return new Response(render(draft, preview.path), {
    headers: { 'Content-Type': 'text/html', 'Cache-Control': 'private, no-store' },
  })
}
```

`previewFromRequest` returns `null` when there is no token. Its `path` is `/`
when the link has none or when it is not a safe path on your own site (holding
a control character or space, not starting with `/`, starting with `//`,
holding a `\` or a `..` segment).

`page(slug, { preview: true })`, `entry(type, slug, { preview: true })` and
`entries(type, { preview: true })` read drafts the same way, as does `raw`
with a `preview=1` query or a `/preview/` path. Every preview read needs a
secret key: with a publishable key the client throws `BackgoldApiError` 403
`SECRET_KEY_REQUIRED` without making a request. A first-party client (see
[Create a client](#create-a-client)) reads drafts and previews without a secret
key.

## Visitors and courses

A site can let its visitors sign in (with their email, through BackGold's
giving portal) to open lessons and entries the organization keeps for people
it knows: `signed_in`, `members` or a tag (`entry.access`). A locked entry
comes back as its teaser: `locked: true`, `lock` saying why (the door to
draw), the body empty and no `media_url`.

### Signing a visitor in

The portal runs the sign-in and hands it back to your site; your server
redeems the hand-off for the visitor's **token** and keeps it. On a site
built elsewhere (a site key, not a BackGold template):

1. **Link to the portal's door** for your site:
   `https://giving.backgold.com/site-signin?site=<site id>&return=<https://your-domain/auth/visitor?to=/courses/foundations>&title=<lesson title>`.
   `site` is `(await bg.site()).site.id`. `return` must be an absolute
   `https://` address whose host is the site's address in BackGold (its
   connected domain, or, while it has none, the host of the preview address
   on its Developer page), the exact host (no other subdomain, no port, no
   fragment, no user name or password); its path and query are yours. `title` is plain text the door
   names. BackGold's staging api, on `backgold.dev`, has its portal at
   `https://giving.backgold.dev`.
2. **Redeem the code on your server with the secret key.** The portal sends
   the browser back to `return` with `code=<code>` added (one minute, single
   use). `exchangeVisitor(code)` on a client made with the site's secret key
   answers `{ token, expires_at, visitor }`. Never from the browser: a
   publishable-key client throws `403 SECRET_KEY_REQUIRED` before any
   request, a secret key refuses to run in a browser, and the api answers
   `403 SERVER_ONLY` to a request carrying `Origin`, `Sec-Fetch-Site` or
   `Sec-Fetch-Dest` (headers only a browser sends; `Sec-Fetch-Mode` alone,
   which Node's `fetch` adds, passes).
3. **Keep the token in your own cookie**: `HttpOnly`, `Secure`,
   `SameSite=Lax`, `Path=/`, thirty days. The token is good for an hour and
   the api renews it (see `onVisitorRenew` below) while the visitor's portal
   session stands, for up to thirty days.

```ts
import { BackgoldApiError, VISITOR_COOKIE, createClient } from '@backgold/content'

// GET /auth/visitor?code=<code>&to=<path>, on your server.
export async function onVisitorReturn(request: Request, env: { BACKGOLD_SECRET_KEY: string }): Promise<Response> {
  const url = new URL(request.url)
  const raw = url.searchParams.get('to')
  const to = raw !== null && /^\/(?![/\\])/.test(raw) && !/[\u0000-\u0020\\]/.test(raw) ? raw : '/' // a path on this site only
  const server = createClient({ key: env.BACKGOLD_SECRET_KEY }) // bg_site_sk_…
  try {
    const { token } = await server.exchangeVisitor(url.searchParams.get('code') ?? '')
    const cookie = `${VISITOR_COOKIE}=${token}; Path=/; Max-Age=${30 * 24 * 60 * 60}; HttpOnly; Secure; SameSite=Lax`
    return new Response(null, { status: 302, headers: { Location: to, 'Set-Cookie': cookie, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } })
  } catch (error) {
    if (!(error instanceof BackgoldApiError) && !(error instanceof TypeError)) throw error
    return new Response('That sign-in link has expired. Sign in again.', { status: 400, headers: { 'Cache-Control': 'no-store' } })
  }
}
```

4. **Sign out by clearing the cookie.** There is no revocation call today:
   the api has no way to end a token. The token that was in the cookie lapses
   within its hour, and without the cookie nothing renews it. Keep it on your
   server.

A BackGold template's own Worker reads first-party and does all this in
`@backgold/astro`'s `/_backgold/*` routes. The full recipe for a site built
elsewhere, progress and sign-out included, is in
[docs/HEADLESS-CONTENT-API.md](../../docs/HEADLESS-CONTENT-API.md#visitors-letting-people-sign-in-on-your-site),
and the public starter has it as four Astro endpoints under `src/pages/auth/`.

### Reading for a visitor

Pass the token to the reads you make for that person, from your server:

```ts
const course = await bg.course('foundations', {
  visitor: token,
  onVisitorRenew: (fresh) => saveToken(fresh), // the api renews a token whose hour has passed
})
```

A call with `visitor` (per call, or on the client with `createClient({ …,
visitor })` for a client that reads for one person only) sends
`X-BackGold-Visitor`, is answered for that person with `Cache-Control:
private, no-store`, and **never reads or writes the store**, so one
visitor's answer can never reach another. When the answer carries
`X-BackGold-Visitor-Renew`, the fresh token goes to `onVisitorRenew` (the
call's own, else the client's); write it back to the cookie. Any of the
site's keys reads this way. Never cache a page drawn for a visitor. Visitor
calls are server-side calls: the api's CORS does not let a browser send the
header.

| Method | |
| --- | --- |
| `courses({ cursor?, limit?, visitor? })` | `GET /courses`: the published courses, each with its lesson count and running time, and with a visitor their `progress`; null when the site has no course type |
| `course(slug, { visitor? })` | `GET /courses/:slug`: the course and its lessons in order (each `locked` or not, `completed` and `position_seconds` for the visitor) |
| `lesson(courseSlug, lessonSlug, { visitor? })` | `GET /courses/:course/:lesson`: the lesson read through its course, the course, and the lessons either side |
| `visitor(token)` | `GET /visitor`: `{ visitor: { first_name, email, member } }`, or `{ visitor: null }` for a token the api no longer takes (clear the cookie then) |
| `lessonProgress(courseSlug, lessonSlug, { completed?, position_seconds? }, token)` | `POST …/progress`: saves the visitor's place or that they finished; post to your own server from the lesson page and forward from there |
| `exchangeVisitor(code)` | `POST /visitor/exchange`: the portal's one-minute hand-off code for the token. A secret-key client or a first-party one; a publishable-key client throws `403 SECRET_KEY_REQUIRED` without a request |
| `signOutVisitor(token)` | `DELETE /visitor`, best effort: the api has no `DELETE /visitor` today and answers `404`. Signing out is clearing your cookie; the token lapses within its hour and is never renewed without the cookie |

`entries`, `entry`, `page` and `raw` take `visitor` too. A token is refused
with a `TypeError`, before any request and without repeating it, unless it is
1–4096 printable characters with no space. The names a site needs are
exported: `VISITOR_COOKIE` (`bg_visitor`), `VISITOR_HEADER`,
`VISITOR_RENEW_HEADER` and the first-party site paths `VISITOR_SIGN_IN_PATH`,
`VISITOR_RETURN_PATH`, `VISITOR_SIGN_OUT_PATH`, `VISITOR_PROGRESS_PATH`.

## Typed fields

The nine built-in types (`post`, `podcast`, `video`, `plank`, `team_member`,
`open_role`, `newsletter`, `course`, `collection`) are typed out of the box. Any other type's `fields` are
`Record<string, unknown>` until the client knows the type. The
`backgold-content types` command reads `/types` and writes a file that
declares each type's fields:

```bash
BACKGOLD_SITE_KEY=bg_site_pk_… npx backgold-content types --out src/backgold-types.d.ts
```

The key is read from `BACKGOLD_SITE_KEY` (`--key` also works, but a command
line is visible to other processes on the machine). `--generated-at
<YYYY-MM-DD>` fixes the date in the header: the same types and the same date
give the same bytes, which keeps a checked-in file stable in CI.

With that file in your project, `bg.entry('endorsement', slug)` returns
`fields` typed as `{ quote: string; tier: 'Gold' | 'Silver' | null }`. Run it
again after the organization changes its content types. A field without
`| null` is one the type requires, which holds for published entries; a
preview read of a draft may answer `null` for any field. You can also write
the declaration by hand:

```ts
declare module '@backgold/content' {
  interface BackgoldTypeMap {
    endorsement: { quote: string; tier: 'Gold' | 'Silver' | null }
  }
}
```

## What the client never does

- It never writes to BackGold but for a visitor: a lesson's progress, the
  sign-in code exchange and the sign-out. Every other request is a `GET`.
- It never sends your key anywhere but `apiOrigin`, and it does not follow
  redirects.
- It never stores a preview or draft read, or a read for a visitor, and never
  reads one from the store.
- It never sends a header other than `Authorization`, `Accept` and
  `If-None-Match` (a first-party client sends `X-BackGold-Site` in place of
  `Authorization`), but for `X-BackGold-Visitor` on a visitor's call and
  `Content-Type` on the two calls that send a body.
