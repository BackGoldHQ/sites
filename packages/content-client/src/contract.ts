/**
 * The public surface of `@backgold/content` — the typed, cache-aware client
 * for the BackGold headless Content API (`/api/content/v1`). This file is the
 * contract the implementation is built to (Sites CMS W9a, plan in
 * docs/design/headless-starter-2026-10/README.md §4): every exported name
 * here is public, documented in the README, and stable within a major.
 *
 * Every response type is the api's own contract type from the platform's
 * content-api.ts, vendored here as `@backgold/contract/content-api` and
 * bundled into this package's declarations at build so a consumer never sees
 * the private package.
 */
import type {
  AreaItem,
  Areas,
  AreasResponse,
  AuthorResponse,
  AuthorsResponse,
  CollectionResponse,
  CollectionsResponse,
  CompleteInfoSurfaceResponse,
  ContentTypeSummary,
  CourseResponse,
  CoursesResponse,
  EntriesResponse,
  Entry,
  EntryDetail,
  EntryResponse,
  EventConventionResponse,
  EventResponse,
  EventsResponse,
  LessonProgressRequest,
  LessonProgressResponse,
  LessonResponse,
  MenuResponse,
  PageResponse,
  PagesResponse,
  PolicySurfaceResponse,
  ProductResponse,
  ProductsLiveResponse,
  ProductsResponse,
  PublicBillsResponse,
  RedirectsResponse,
  RunApplicationSurfaceResponse,
  RunSurfaceResponse,
  SectionsResponse,
  ShiftsResponse,
  SiteBillResponse,
  SiteMenuKey,
  SitePreviewResponse,
  SiteResponse,
  SitemapResponse,
  SurfacePolicyKind,
  TermsResponse,
  TypesResponse,
  VisitorExchangeResponse,
  VisitorResponse,
  VolunteerCancelSurfaceResponse,
} from '@backgold/contract/content-api'

export type {
  AreaItem,
  Areas,
  AreasResponse,
  Author,
  AuthorResponse,
  AuthorsResponse,
  CollectionDetail,
  CollectionResponse,
  CollectionsResponse,
  CollectionSummary,
  CompleteInfoSurfaceResponse,
  ContentAccessLevel,
  ContentApiError,
  ContentApiLegal,
  ContentTypeField,
  ContentTypeSummary,
  ConventionAddon,
  ConventionDay,
  ConventionEntitlement,
  ConventionOffer,
  ConventionPackage,
  ConventionPackageWindow,
  ConventionProgram,
  ConventionRoom,
  ConventionSession,
  ConventionSpeaker,
  ConventionSponsor,
  ConventionSponsors,
  ConventionSponsorship,
  ConventionTrack,
  ConventionWindow,
  CourseDetail,
  CourseLesson,
  CourseProgress,
  CourseResponse,
  CoursesResponse,
  CourseSummary,
  EmbedLook,
  EmbedLookColors,
  EmbedLookFont,
  EmbedLookPage,
  EmbedLookToken,
  EntriesResponse,
  Entry,
  EntryAuthor,
  EntryDetail,
  EntryLock,
  EntryResponse,
  EntryTerm,
  EventConvention,
  EventConventionResponse,
  EventDetail,
  EventLiveCounts,
  EventPackageSaleState,
  EventPhase,
  EventResponse,
  EventsListRow,
  EventsLiveResponse,
  EventsResponse,
  EventTypeSummary,
  LessonProgressRequest,
  LessonProgressResponse,
  LessonResponse,
  MenuItem,
  MenuResponse,
  MenuShowsOn,
  MenuShowsOnPage,
  MenuTarget,
  PageResponse,
  PageSummary,
  PagesResponse,
  PolicySurfaceResponse,
  ProductAttribute,
  ProductCollectionRef,
  ProductDepartment,
  ProductDepartmentTerm,
  ProductDetail,
  ProductFacet,
  ProductFacetValue,
  ProductItem,
  ProductLive,
  ProductPhoto,
  ProductQuestion,
  ProductResponse,
  ProductSeo,
  ProductSummary,
  ProductTerm,
  ProductsLiveResponse,
  ProductsResponse,
  PublicBill,
  PublicBillPlank,
  PublicBillPosition,
  PublicBillRow,
  PublicBillSponsor,
  PublicBillStep,
  PublicBillsResponse,
  RedirectsResponse,
  RunApplicationSurfaceResponse,
  RunSurfaceResponse,
  Section,
  SectionBand,
  SectionBleed,
  SectionData,
  SectionEmbed,
  SectionLink,
  SectionLinkTarget,
  SectionMedia,
  SectionsResponse,
  ShiftLiveCounts,
  ShiftsListRow,
  ShiftsLiveResponse,
  ShiftsResponse,
  ShiftSubject,
  SiteArea,
  SiteBill,
  SiteBillFollow,
  SiteBillResponse,
  SiteMenuKey,
  SiteModule,
  SitePreviewResponse,
  SiteResponse,
  SitemapResponse,
  SitemapUrlKind,
  SurfaceCompleteInfoState,
  SurfaceNotice,
  SurfacePolicyKind,
  SurfaceResponse,
  SurfaceRunApplicationState,
  SurfaceRunState,
  SurfaceVolunteerCancelState,
  TermsResponse,
  TypesResponse,
  Visitor,
  VisitorExchangeResponse,
  VisitorResponse,
  VolunteerCancelSurfaceResponse,
} from '@backgold/contract/content-api'

// ── Cache ────────────────────────────────────────────────────────────────────

/** One stored read: the body as the api sent it, under the ETag it carried. */
export interface CachedRead {
  body: string
  etag: string
  /** Unix milliseconds when the body was fetched. */
  fetched_at: number
}

/**
 * Where the client keeps reads and the site's content version. Four stores
 * ship: `memoryCache()` (any runtime), `cacheApiStore()` (the Workers Cache
 * API), `kvStore(namespace)` (Workers KV) and, from `@backgold/content/fs`,
 * `fsCache(dir)` for a Node build step. Keys are opaque strings the client
 * builds; a store never interprets them. `ttlSeconds` is advisory: a store
 * may evict sooner, never later than its own ceiling.
 */
export interface CacheStore {
  get(key: string): Promise<string | null>
  set(key: string, value: string, ttlSeconds: number): Promise<void>
  delete(key: string): Promise<void>
  /** Forget everything this store holds for the client (best effort). */
  clear(): Promise<void>
}

/** The Workers KV surface the KV store needs — structural, so no Cloudflare types are required. */
export interface KvLike {
  get(key: string, type: 'text'): Promise<string | null>
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>
  delete(key: string): Promise<void>
}

// ── Client ───────────────────────────────────────────────────────────────────

export interface ClientOptions {
  /**
   * A site key: `bg_site_pk_…` (publishable, published reads) or `bg_site_sk_…` (secret, drafts too; never in a browser).
   * Exactly one of `key` and `firstParty` is given.
   */
  key?: string
  /**
   * First-party reads, for a site Worker inside BackGold's own namespace only:
   * pass the service binding to the api as `fetch` and the site's id here.
   * Every request names the site with `X-BackGold-Site` and carries no
   * Authorization; reads are secret-level (drafts too; never in a browser).
   * A site built elsewhere uses `key`. Exactly one of `key` and `firstParty`
   * is given.
   */
  firstParty?: FirstPartyOptions
  /** The api worker origin. Default `https://api.backgold.com`. */
  apiOrigin?: string
  /** Default `memoryCache()`. */
  cache?: CacheStore
  /**
   * How long a known content version is trusted before `/site` is re-checked
   * (`If-None-Match`, a 304 costs nothing). Default 60 seconds; 0 re-checks
   * on every read. A webhook calling `setVersion` makes the check moot.
   */
  maxVersionAgeSeconds?: number
  /** How long a stored read may live under its version. Default 3600; a value under 1 is raised to 1 (each store keeps its own floor). */
  cacheTtlSeconds?: number
  /**
   * Called when a published read answers `Cache-Control: no-store`: something
   * in the answer (a module) could not be rendered this time. The read
   * returns it and the client does not store it; do not store a page drawn
   * from it either. It runs in the read's own async context.
   */
  onNoStore?: () => void
  /**
   * Called by every published read with the module version its answer is of
   * (`moduleVersion()`), null for a reader that is sent none. While BackGold
   * deploys, two reads of one page can be of two: do not store that page
   * under either. It runs in the read's own async context.
   */
  onModuleVersion?: (moduleVersion: string | null) => void
  /** The fetch to use. Default `globalThis.fetch`. Tests pass their own. */
  fetch?: typeof fetch
  /**
   * A signed-in visitor's token, for a client that reads for one person only:
   * every read sends it (see `VisitorOptions`) and none reads or writes the
   * store. A client shared between visitors leaves it unset and passes
   * `visitor` per call.
   */
  visitor?: string
  /** Called with the fresh token when an answer renews the visitor's (`VisitorOptions.onVisitorRenew`); a per-call one takes precedence. */
  onVisitorRenew?: (token: string) => void
  /**
   * A site preview token (`preview(token)` answered `{ kind: 'site' }`), for
   * a client that draws one site preview: every request sends it as
   * `X-BackGold-Preview`, and no read reads or writes the store or persists
   * a version. First-party, a read with a valid token answers the site as it
   * stands (drafts, the bound event whatever its status); elsewhere the api
   * ignores the header. Needs a secret key or `firstParty`.
   */
  preview?: string
  /**
   * Every `events()`, `page()`, `menu()` and `preview()` read asks for the
   * events other organizations share (see `SharedEventsOptions`); a per-call
   * one takes precedence. Default false. `raw` sends only the query it is
   * given.
   */
  sharedEvents?: boolean
}

/** What a read that can list events takes. */
export interface SharedEventsOptions {
  /**
   * Also list the events connected organizations share and this one lists on
   * its site (`?shared=1`); the client's own `sharedEvents` when left out.
   * Such a row carries `shared_by`, that organization's name, and its `url`
   * is the event's page on that organization's own address: link to it as
   * given, since `event(slug)` is null for it.
   */
  sharedEvents?: boolean
}

/**
 * A read for a signed-in visitor of the site (0547: gated entries, courses,
 * progress). The token is the one the api minted at sign-in, which a site's
 * Worker keeps in its own `bg_visitor` cookie and never shows to page script.
 * A read that carries it sends `X-BackGold-Visitor`, is answered for that
 * person (`private, no-store`), and never reads or writes the client's store.
 * Server side only: the header is not one the api's CORS allows a browser to
 * send.
 */
export interface VisitorOptions {
  /** The visitor's token; the client's own `visitor` when left out. */
  visitor?: string
  /**
   * Called with the fresh token when the answer carries
   * `X-BackGold-Visitor-Renew` (the api renews a token whose hour has passed
   * while the visitor's portal session stands); write it where the old one
   * was kept. The client's own `onVisitorRenew` when left out.
   */
  onVisitorRenew?: (token: string) => void
}

export interface FirstPartyOptions {
  /** The site's id: letters, digits, `_` and `-`, 1–64 characters. */
  siteId: string
}

/** What `areas()` takes. */
export interface AreasOptions {
  /**
   * The modules the route holds: module kinds (`donation_form`, `form`,
   * `signup`, `petition`, `poll`, `event`, `store`, `advocacy`) and
   * `form:<form id>` for a particular form; at least one entry. Sent as
   * `?holds=` joined by commas.
   */
  holds: string[]
}

/** Options a list read takes. */
export interface EntriesOptions extends VisitorOptions {
  /** A term slug (`?term=`). */
  term?: string
  /**
   * Search titles and summaries (`?q=`), ignoring case: 2–80 characters once
   * trimmed. A search is one page of at most 20 (`next_cursor` is null, and
   * it takes no cursor); it combines with `term`.
   */
  q?: string
  /** 1–50 (1–20 with `q`); the api's default when omitted. */
  limit?: number
  /** The `next_cursor` of the previous page. */
  cursor?: string
  /**
   * `'fields'` (`?include=fields`): each listed entry also carries its
   * `fields`, resolved as the entry's own read resolves them, so a reader
   * that needs every entry's fields lists them instead of reading each one.
   * An api that predates it answers without `fields`; check for them.
   */
  include?: 'fields'
  /** Read drafts too (`?preview=1`; needs a secret key; never cached). */
  preview?: boolean
}

/** What `events()` takes. */
export interface EventsOptions extends SharedEventsOptions {
  /** Only events of this type (`rally`, `convention`, `fundraiser`, `blank`); `types` still counts every type. */
  type?: string
  /** The `next_cursor` of the previous page. */
  cursor?: string
  /** 1–50; the api's default (20) when omitted. */
  limit?: number
}

export interface ShiftsOptions {
  /** The `next_cursor` of the previous page. */
  cursor?: string
  /** 1–50; the api's default (20) when omitted. */
  limit?: number
  /**
   * The slug of the one shift on this page of the list whose signup card to
   * send rendered, as its `signup_module` (`?signup_module=`). For BackGold's
   * own templates only; any other reader's rows carry none. Each slug is an
   * answer of its own to store, so name only one the list holds.
   */
  signupModule?: string
}

/** What `volunteerCancelSurface()` takes. */
export interface VolunteerCancelOptions {
  /** The page was reached from the cancel just sent (its address carries `?done=1`), so a canceled signup is thanked for. */
  done?: boolean
}

/** What `bills()` takes. */
export interface BillsOptions {
  /** Only bills whose number or title matches these words (`?q=`, the first 200 characters). */
  q?: string
  /** The `next_cursor` of the previous page. */
  cursor?: string
  /** 1–100; the api's default (25) when omitted. */
  limit?: number
}

/** What `products()` takes. */
export interface ProductsOptions {
  /** Only listings in the department with this slug or one under it (`?department=`). */
  department?: string
  /** Only the members of the published collection with this slug, in its order (`?collection=`). */
  collection?: string
  /**
   * Only listings with these filterable attribute values, by the attribute's
   * key: each key named must match, and a key given several values matches
   * any of them (`{ color: ['red', 'blue'], size: 'm' }` is red or blue, and
   * size m). Sent as one `?attr=<key>:<value>` per value; the api answers
   * 400 `BAD_ATTR` for a malformed key or value, or more than 20 of them.
   */
  attr?: Record<string, string | readonly string[]>
  /** The `next_cursor` of the previous page (with the same department, collection and attr). */
  cursor?: string
  /** 1–50; the api's default (20) when omitted. */
  limit?: number
}

/** What `productsLive()` takes. */
export interface ProductsLiveOptions {
  /** 1 to 50 listing ids (each listing's `id`), sent as `?ids=` joined by commas. */
  ids: string[]
}

export interface ReadOptions extends VisitorOptions {
  /** Read the draft (`?preview=1`; needs a secret key; never cached). */
  preview?: boolean
}

/** What `page()` takes: an EventsList section's rows are events. */
export interface PageOptions extends ReadOptions, SharedEventsOptions {}

/** What `courses()` takes. */
export interface CoursesOptions extends VisitorOptions {
  /** The `next_cursor` of the previous page. */
  cursor?: string
  /** 1–50; the api's default when omitted. */
  limit?: number
}

/**
 * The per-type field map a consumer augments (by hand, or with the file
 * `backgold-content types` writes) so `entry(type, slug)` returns typed
 * `fields`. Empty here; `declare module '@backgold/content' { interface
 * BackgoldTypeMap { press_release: { … } } }` fills it in.
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface BackgoldTypeMap {}

/** `fields` for a type key: the augmented shape when the map knows it, else the api's loose record. */
export type FieldsOf<K extends string> = K extends keyof BackgoldTypeMap ? BackgoldTypeMap[K] : Record<string, unknown>

export type TypedEntryDetail<K extends string> = Omit<EntryDetail, 'fields'> & { fields: FieldsOf<K> }
export type TypedEntryResponse<K extends string> = { entry: TypedEntryDetail<K>; areas: Areas }

/**
 * What `preview(token)` answers, by the token's kind: a draft page, a draft
 * entry, or (a `site` token) the whole site as it stands, `{ kind: 'site',
 * site }`. Tell them apart by `'kind' in answer && answer.kind === 'site'`.
 */
export type PreviewResponse = PageResponse | EntryResponse | SitePreviewResponse

/**
 * The stream an organization's connected YouTube channel is showing, as
 * `GET /live` answers it: `live` while it is on the air, `upcoming` for the
 * next one scheduled. The api's own shape; it joins the vendored contract
 * once the platform's `GET /live` lands there.
 */
export interface LiveStream {
  status: 'live' | 'upcoming'
  /** The YouTube video id. */
  video_id: string
  /** The watch address on YouTube. */
  url: string
  /** `https://www.youtube.com/embed/<video_id>`. */
  embed_url: string
  title: string
  thumbnail_url: string | null
  /** When an upcoming stream is scheduled to start (ISO 8601); null when YouTube names no time. */
  scheduled_start_at: string | null
  /** When a live stream went on the air (ISO 8601); null when YouTube names no time. */
  started_at: string | null
  /** The channel's name on YouTube. */
  channel_title: string | null
}

/** `GET /live`: the stream, or null while the channel is off the air. */
export interface LiveResponse {
  live: LiveStream | null
}

export interface BackgoldContent {
  /** `GET /site`: identity, brand, social, SEO, the legal line, the version. */
  site(): Promise<SiteResponse>
  /** `GET /menus/:key`; null for a key the site does not have. With `sharedEvents`, a shared event alone is enough to show the Events link. */
  menu(key: SiteMenuKey, opts?: SharedEventsOptions): Promise<MenuResponse | null>
  /** `GET /pages`. */
  pages(): Promise<PagesResponse>
  /** `GET /pages/:slug` (`home` is the home page); null when unpublished or unknown. */
  page(slug: string, opts?: PageOptions): Promise<PageResponse | null>
  /** `GET /sections/:key` (`header`, `footer`, or a synced section's key); null when unknown. */
  section(key: string): Promise<SectionsResponse | null>
  /** `GET /types`. */
  types(): Promise<TypesResponse>
  /** `GET /entries/:type`, one page; null for an unknown type. */
  entries<K extends string>(type: K, opts?: EntriesOptions): Promise<EntriesResponse | null>
  /** Every entry of a type, walking the cursor; yields nothing for an unknown type. */
  allEntries<K extends string>(type: K, opts?: Omit<EntriesOptions, 'cursor' | 'q'>): AsyncIterable<Entry>
  /** `GET /entries/:type/:slug` with typed `fields` when the type map knows the key; null when unpublished or unknown. */
  entry<K extends string>(type: K, slug: string, opts?: ReadOptions): Promise<TypedEntryResponse<K> | null>
  /**
   * `GET /events`: the organization's upcoming public events, soonest first,
   * one page at a time, with every upcoming event counted by type. Cached and
   * versioned like every published read. Going and seats left move between
   * publishes and are not here: read `GET /events/live?ids=` yourself (it is
   * cached 30 seconds and never by version, so not through `raw`).
   */
  events(opts?: EventsOptions): Promise<EventsResponse>
  /**
   * `GET /events/:slug`: one public event for its own page at
   * `/events/<slug>`, where BackGold links every event: its list row, its
   * description, venue, address, picture and directions link, BackGold's RSVP
   * and tickets as `embed`, and the page's areas. An unlisted event opens
   * from its link and an ended one stays readable, so a link in an old email
   * keeps its page; `events()` lists neither. Null when the organization has
   * no public event with the slug. The slug `live` is never an event's: the
   * api answers the live counts at that address, so it is null with no
   * request made.
   */
  event(slug: string): Promise<EventResponse | null>
  /**
   * `GET /events/:slug/convention`: one public event as a convention's page
   * reads it: its phase, going and seats left, the packages and add-ons on
   * offer with their sale windows, the published program (days, rooms,
   * tracks, speakers, sessions) and the sponsors by tier with the
   * sponsorships for sale. An event with none of these answers the same
   * shape with empty lists. Every price, count and the phase are as of
   * `as_of`. Outside the content version: never keyed on it and never
   * written to the store or held (the api caches it 30 seconds), every call
   * one request. Null when the organization has no public event with the
   * slug, for the slug `live` (no request made), and on an api older than
   * the route (a 404).
   */
  eventConvention(slug: string): Promise<EventConventionResponse | null>
  /**
   * `GET /shifts`: the organization's open volunteer shifts, soonest first,
   * one page at a time, each with its counts and signup state and its
   * `signup_url` (BackGold's signup card). Cached and versioned like every
   * published read. The counts move between publishes: read
   * `GET /shifts/live?ids=` yourself (cached 30 seconds and never by
   * version, so not through `raw`), as for events.
   */
  shifts(opts?: ShiftsOptions): Promise<ShiftsResponse>
  /**
   * `GET /bills`: the bills the organization has published, of its
   * legislature's current session, newest action first, one page at a time:
   * each with its citation ("HB 96"), title, stage, the organization's
   * `stance` when it supports or opposes the bill, and `path`, the bill's
   * page on the site (`/bills/<slug>`). `total` counts the published bills
   * matching the same search; `legislature` and `session_name` name where
   * they are from. An organization without Bills lists none. Cached and
   * versioned like every published read.
   */
  bills(opts?: BillsOptions): Promise<PublicBillsResponse>
  /**
   * `GET /bills/:slug`: one published bill for its own page at
   * `/bills/<slug>`: its list row, the five steps of its stage line, its
   * primary sponsors, ComityNews's summary (`summary`, plain text) with the
   * bill's address there (`comity_url`) and at the legislature
   * (`source_url`), the organization's `position` (null when it has none:
   * draw nothing in its place) and, when it has published a
   * contact-your-legislator page for the bill, that page as
   * `advocacy_embed`. `follow` is `{ open, org_id, turnstile }` while the
   * organization lets visitors follow its bills by email, else null: a page
   * on BackGold hosting posts the visitor's email and the bill's `slug` as
   * JSON to `/api/public/bills/<org_id>/follow` on its own host.
   * `follow.turnstile` is `{ site_key, challenge_url }` where the api runs a
   * bot check on that route, and null where it runs none: with it the page
   * frames `challenge_url` for a token and sends it as `turnstile_token`
   * (`@backgold/astro/turnstile` is that frame). Null when the organization
   * has published no bill with the slug.
   */
  bill(slug: string): Promise<SiteBillResponse | null>
  /**
   * `GET /products`: the store's published listings, newest first, one page
   * at a time, with the organization's department tree (each node counted
   * with its descendants) and the published collections on this site.
   * Cached and versioned like every published read: a change to a published
   * listing's copy, photos, price or publish state moves the version. A sale
   * does not; for price and availability as they stand, `productsLive`.
   */
  products(opts?: ProductsOptions): Promise<ProductsResponse>
  /**
   * `GET /products/live?ids=`: each named listing's items' price and
   * availability word now, and the checkout questions its line asks; an id
   * the site cannot read is left out. Never keyed on the content version and
   * never written to the store (the api caches it 30 seconds). Throws a
   * TypeError, before any request, for no ids, more than 50, or an empty id.
   */
  productsLive(opts: ProductsLiveOptions): Promise<ProductsLiveResponse>
  /** `GET /products/:slug`: one published listing for its own page (items, attributes, SEO, JSON-LD, related, areas); null when unpublished or unknown. */
  product(slug: string): Promise<ProductResponse | null>
  /** `GET /collections`: the published collections placed on this site, every one on one page. */
  collections(): Promise<CollectionsResponse>
  /** `GET /collections/:slug`: one collection with its published listings in its order, and its areas; null when unpublished or unknown. */
  collection(slug: string): Promise<CollectionResponse | null>
  /** `GET /terms/:taxonomy`; null for an unknown taxonomy. */
  terms(taxonomy: string): Promise<TermsResponse | null>
  /** `GET /authors`. */
  authors(): Promise<AuthorsResponse>
  /** `GET /authors/:slug`; null when unknown. */
  author(slug: string): Promise<AuthorResponse | null>
  /** `GET /redirects`. */
  redirects(): Promise<RedirectsResponse>
  /** `GET /sitemap`. */
  sitemap(): Promise<SitemapResponse>
  /**
   * `GET /areas?holds=`: the areas for a route of yours with no BackGold page
   * behind it, described by the modules it holds. Cached and versioned like
   * every other published read. Throws a TypeError, before any request, for
   * an empty list or an entry that is not a module kind or `form:<id>`.
   */
  areas(opts: AreasOptions): Promise<AreasResponse>
  /**
   * `GET /courses`: the site's published courses, each with its lesson count
   * and running time, and with a visitor (`opts.visitor`) that person's
   * `progress` and locks; null when the site has no course type.
   */
  courses(opts?: CoursesOptions): Promise<CoursesResponse | null>
  /** `GET /courses/:slug`: the course and its lessons in order, as this reader may see them; null when unpublished or unknown. */
  course(slug: string, opts?: VisitorOptions): Promise<CourseResponse | null>
  /**
   * `GET /courses/:course/:lesson`: the lesson read through its course, with
   * the course and the lessons either side. Locked for this reader, the
   * lesson is its teaser (empty body, no `media_url`, `lock` set). Null when
   * the course or the lesson in it is unknown.
   */
  lesson(courseSlug: string, lessonSlug: string, opts?: VisitorOptions): Promise<LessonResponse | null>
  /** `GET /visitor` with the token: who it is, or `{ visitor: null }` for a token the api no longer takes. Never stored. */
  visitor(token: string, opts?: Pick<VisitorOptions, 'onVisitorRenew'>): Promise<VisitorResponse>
  /** `POST /courses/:course/:lesson/progress` with the visitor's token: saves where they are, or that they finished. */
  lessonProgress(
    courseSlug: string,
    lessonSlug: string,
    body: LessonProgressRequest,
    token: string,
    opts?: Pick<VisitorOptions, 'onVisitorRenew'>,
  ): Promise<LessonProgressResponse>
  /**
   * `POST /visitor/exchange { code }`: redeems the hand-off code the giving
   * portal minted for this site for the visitor's token. A first-party
   * client or a secret-key client (`bg_site_sk_…`, on a server: the api
   * refuses a request that carries `Origin`, `Sec-Fetch-Site` or
   * `Sec-Fetch-Dest` with 403 `SERVER_ONLY`); a publishable-key client throws `BackgoldApiError` 403
   * `SECRET_KEY_REQUIRED` before a request. A used or expired code, or one
   * minted for another site, throws the api's error.
   */
  exchangeVisitor(code: string): Promise<VisitorExchangeResponse>
  /**
   * `DELETE /visitor` with the token, best effort: the api has no
   * `DELETE /visitor` today and answers 404, which throws. Signing a visitor
   * out is clearing the site's cookie; the token lapses within its hour and is
   * never renewed without the cookie.
   */
  signOutVisitor(token: string): Promise<void>
  /**
   * `GET /live`: the organization's YouTube stream while it is live or
   * upcoming, else null. Never keyed on the content version: the answer is
   * held in memory for 60 seconds (the api's own `max-age`) and never
   * written to the store, so a page asking on every request costs one api
   * request a minute. An api with no `GET /live` (a 404) answers null and is
   * held the same way; any other failure throws and is not held.
   */
  live(): Promise<LiveStream | null>
  /**
   * `GET /surfaces/run`: the run-for-office door for the site to draw at
   * `/run`. As every surface but a policy, it answers the page's `state`, its
   * `title` (the document's: what is on the page draws its own heading) and
   * exactly one of a `module` to place as it is and a `notice`, a heading and
   * a body in plain text. Never stored, so every call is one request: what
   * the door shows changes without moving the content version.
   *
   * This read and the four below are for one of BackGold's own templates on
   * BackGold hosting (a first-party client of a site in template mode): the
   * api answers any other reader 404, so they are null.
   */
  runSurface(): Promise<RunSurfaceResponse | null>
  /**
   * `GET /surfaces/run/:token`: the application an applicant's personal link
   * opens. One person's, so never stored: every call is one request. A link
   * that opens nothing answers the state `invalid`. For BackGold's own
   * templates only; null to any other reader.
   */
  runApplicationSurface(token: string): Promise<RunApplicationSurfaceResponse | null>
  /**
   * `GET /surfaces/policy/:kind`: the organization's `privacy` policy or
   * `sms-terms` as BackGold writes it, the body's HTML (its own h1
   * included) with no page around it. Never stored, as the run door. For BackGold's own templates only;
   * null to any other reader.
   */
  policySurface(kind: SurfacePolicyKind): Promise<PolicySurfaceResponse | null>
  /**
   * `GET /surfaces/complete-info/:token`: the form for the details a donor's
   * gift is missing, which posts to the page's own address. One person's, so never stored: every
   * call is one request. An unknown or expired link answers the state
   * `inactive`. For BackGold's own templates only; null to any other reader.
   */
  completeInfoSurface(token: string): Promise<CompleteInfoSurfaceResponse | null>
  /**
   * `GET /surfaces/volunteer-cancel/:token`: the page a shift confirmation's
   * cancel link opens, a module in every state, whose form posts to the
   * page's own address. One person's, so
   * never stored: every call is one request. A link that names no signup
   * answers the state `invalid`. For BackGold's own templates only; null to
   * any other reader.
   */
  volunteerCancelSurface(token: string, opts?: VolunteerCancelOptions): Promise<VolunteerCancelSurfaceResponse | null>
  /** `GET /preview/:token` — a secret key; never cached. Throws BAD_PREVIEW_TOKEN on a bad or expired token. */
  preview(token: string, opts?: SharedEventsOptions): Promise<PreviewResponse | null>
  /**
   * Any `GET` under the api, for an endpoint this client does not name yet.
   * Cached and versioned like every other read. `query` values are
   * normalized the way the api's cache key normalizes them (sorted by name,
   * undefined and empty dropped); a `preview=1` query or a path under
   * `/preview/` is a preview read, never cached. A 404 for the thing named →
   * null; a 404 for the site itself (no X-Content-Version) throws, as does
   * any other non-2xx.
   */
  raw<T = unknown>(path: string, query?: Record<string, string | undefined>, opts?: ReadOptions): Promise<T | null>

  /** The content version this client currently trusts; null before the first read. */
  version(): number | null
  /**
   * What draws the modules in this client's answers, as last learned (16 hex):
   * it changes when BackGold deploys, with no content change, so a page drawn
   * from these answers is kept under it as well as under `version()`. Sent to
   * BackGold's own templates only; null for every other reader.
   */
  moduleVersion(): string | null
  /**
   * Trust `version` from now on (what a webhook receiver calls); persisted to
   * the store. Monotonic: the store's record is re-read on every call and a
   * version lower than the larger of memory and the store is ignored, because
   * webhooks can arrive out of order; it is written only when newer than the
   * store's. Two processes writing at once can still race (KV has no
   * compare-and-swap). To go backwards, call `bust()` first. Surfaces the
   * store's error.
   */
  setVersion(version: number): Promise<void>
  /** Forget the version, in memory and the store, and the held `live()` answer; the next read re-learns them (another process sharing the store may already have written a newer version). Surfaces the store's error. */
  bust(): Promise<void>
}

/**
 * Build a client. Throws a TypeError unless exactly one of `key` (a site key)
 * and `firstParty` (a valid site id) is given, and `SecretKeyInBrowserError`
 * for a secret key or first-party reads in a browser page or browser worker.
 */
export type CreateClient = (opts: ClientOptions) => BackgoldContent

// ── Areas ────────────────────────────────────────────────────────────────────

/**
 * True when an area item shows at `now` (Unix milliseconds, default
 * `Date.now()`): its `from` is unset or at or before `now`, and its `until` is
 * unset or after `now`. An instant `Date.parse` cannot read counts as unset,
 * so a malformed string never hides content.
 */
export type VisibleNow = (item: Pick<AreaItem, 'from' | 'until'>, now?: number) => boolean

// ── Errors ───────────────────────────────────────────────────────────────────

/** A non-2xx answer the client did not turn into `null`: `{ error, code }` from the api, with the HTTP status. */
export interface BackgoldApiErrorShape {
  name: 'BackgoldApiError'
  status: number
  /** The api's `code` (e.g. `SECRET_KEY_REQUIRED`, `BAD_CURSOR`, `BAD_PREVIEW_TOKEN`), or `HTTP_<status>` when the body had none. */
  code: string
  message: string
}

// ── Webhooks ─────────────────────────────────────────────────────────────────

/**
 * The seven content events (`CONTENT_WEBHOOK_EVENTS` in the api). A
 * listing's copy, photos, price, department or publish state moving sends
 * `site.content.product.updated` with its `product_id`; a collection's entry
 * or members moving sends `site.content.collection.updated` with its
 * `collection_id`. Both carry the new version, like every other event.
 */
export type ContentEventType =
  | 'site.published'
  | 'content.published'
  | 'content.unpublished'
  | 'menu.updated'
  | 'redirects.updated'
  | 'site.content.product.updated'
  | 'site.content.collection.updated'

/** A content event's envelope as BackGold POSTs it (docs/HEADLESS-CONTENT-API.md §8): ids and the version, never a title, body or person. */
export interface ContentEvent {
  id: string
  type: ContentEventType
  created_at: string
  data: {
    site_domain_id: string
    content_version: number
    page_id?: string
    content_item_id?: string
    menu_key?: string
    /** The listing a `site.content.product.updated` names. */
    product_id?: string
    /** The collection (its entry's id) a `site.content.collection.updated` names. */
    collection_id?: string
  }
}

export interface VerifyWebhookInput {
  /** The request body, byte-for-byte as received (re-serializing JSON breaks the signature). */
  rawBody: string
  /** The `X-BackGold-Signature` header: `t=<unix seconds>,v1=<hex>`. */
  signature: string | null | undefined
  /** The endpoint's signing secret (`whsec_…`), shown once when the endpoint was created. */
  secret: string
  /** Reject a timestamp more than this many seconds from `now`, in either direction. Default 300 (BackGold's own verifier's window). */
  toleranceSeconds?: number
  /** Unix seconds "now"; tests pass their own. */
  now?: number
}

/** HMAC-SHA256 over `<t>.<rawBody>`, constant-time compared, with `t` within the tolerance either side of now; false on any malformed input. Never throws. */
export type VerifyBackgoldWebhook = (input: VerifyWebhookInput) => Promise<boolean>

/** The event when `rawBody` is one of the seven content events in the house envelope; null otherwise. Never throws. */
export type ParseContentEvent = (rawBody: string) => ContentEvent | null

// ── Preview ──────────────────────────────────────────────────────────────────

/** What BackGold's "Preview on your site" link carries to the partner's preview route. */
export interface PreviewRequest {
  token: string
  /** The page's path on the site, path-absolute; `/` when absent or unsafe (a control character, space, backslash, `//` or `..`). */
  path: string
}

/** Reads `bg_preview` (and `path`) off the preview route's URL; null when there is no token. */
export type PreviewFromRequest = (url: string | URL) => PreviewRequest | null

// ── Codegen (`@backgold/content/codegen`) ────────────────────────────────────

export interface GenerateTypesOptions {
  /** The module the generated file augments. Default `@backgold/content`. */
  moduleName?: string
  /** Printed in the header; default the current date. */
  generatedAt?: string
}

/**
 * The TypeScript source of a file that augments `BackgoldTypeMap` with one
 * interface per content type, each field typed by its kind: short/long/rich
 * text and link → `string`; image → `{ url: string }`; pdf → `{ url, file_name,
 * size_bytes }`; date/datetime → ISO `string`; boolean → `boolean`; choice →
 * the union of its choices; choices → that union as an array; list →
 * `string[]`; reference → `{ kind: 'entry'; label: string; slug: string } |
 * { kind: string; label: string; url?: string }`. A field that is not
 * `required` is `| null`; `required` holds for published entries, while a
 * preview read of a draft may answer null for any field. Deterministic: the
 * same types and the same `generatedAt` (the CLI's `--generated-at`) give the
 * same bytes.
 */
export type GenerateTypes = (types: readonly ContentTypeSummary[], opts?: GenerateTypesOptions) => string
