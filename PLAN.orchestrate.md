# Plan: the starter draws what the kit draws

Branch `jhl/starter-level-with-kit`, off `github/main` at 428b76b. One pull
request against `main` in BackGoldHQ/sites. This file folds into the pull
request's description and is deleted in the last commit.

## The ask

JHL, 2026-12-31, after an audit showed the starter behind the kit: "for now
just get the starter up to date with all the new stuff the kit has in the
current manner that makes sense." Whether a custom site ever gets BackGold's
modules in the page (as template sites do since sites#49) is his to decide
and is NOT part of this: every money and consent module stays BackGold's
frame or BackGold's page, as the starter does today.

## Scope

What `packages/template-kit` draws natively on `main` that
`templates/astro-starter` does not:

| Task | Slug | What |
| --- | --- | --- |
| T0 | `starter-route-readers` | Primitives: the catch-all hands addresses it has no page for to a list of readers; stubs for every task below |
| T1 | `starter-sections` | PetitionDistricts, PetitionRecruiters, PetitionOfficials drawn from their rows; MovementMap and MovementTicker place BackGold's frame when one is sent; a section's anchor id |
| T2 | `starter-courses` | Course and Lesson sections, the lesson page, saved progress, materials, sign-in on BackGold hosting (the starter half of sites#39, brought to `main`) |
| T3 | `starter-convention` | A convention's page, program and registration at `/events/<slug>`; the eight Convention sections and a convention site's own addresses |
| T4 | `starter-store` | `/store`, a listing's page, a department's shelf, a collection's page, live prices, the cart and its hand-over to BackGold's checkout |
| T5 | `starter-volunteer` | `/volunteer` and `/volunteer/<slug>`, the sign-up as BackGold's frame |
| T6 | `starter-events-search-live` | `/events/<type>`, the calendar files, the news list's search, `/live` |
| T7 | `starter-docs` | The guide, the skill, the README and AGENTS.md say what the starter now draws |
| T8 | `starter-audit` | Cold property audit of the combined tree (read-only), then a fix wave |

Out of scope, and why:

- **The doors** (`/run`, `/privacy`, `/sms-terms`, `/complete-info`,
  `/volunteer/cancel`): the Content API's surfaces answer BackGold's own
  template Worker only.
- **Forms, polls, sign-ups, donate, petition, RSVP, store section, calendar,
  advocacy in the page**: frames, pending JHL's decision.
- **Booking's open times**: not on the kit's `main` either (sites#39's other
  half, waiting on backgold#513).
- **The kit's extra layouts per section type, its chrome and its skins**: the
  starter draws one layout per type by design.
- **`packages/`, `vendor/`, every other template**: untouched. A task that
  needs a package change stops and asks.

## Contracts (pinned before dispatch)

**C1. Route readers.** `src/lib/routes/index.ts` exports:

```ts
export interface RouteContext {
  bg: BackgoldReady            // Astro.locals.backgold, set up
  url: URL
  pathname: string
  request: Request
  resolved: Resolved           // what resolveRoute answered
  siteName: string
  orgName: string
}
export interface RouteHead { title?: string; description?: string; image?: string; canonicalPath: string; noindex?: boolean; jsonLd?: object[] }
export interface RouteAnswer {
  component: AstroComponent    // drawn inside <Site>
  props: Record<string, unknown>
  head: RouteHead
  areas?: Areas | null
  status?: number              // default 200
  noStore?: boolean            // Cache-Control: no-store
  readsQuery?: string          // READS_QUERY_HEADER
}
export type RouteReader = (ctx: RouteContext) => Promise<RouteAnswer | Response | null>
export const readers: RouteReader[]
export function readRoute(ctx: RouteContext): Promise<RouteAnswer | Response | null>
```

The catch-all calls `readRoute` when `resolved.kind` is none of `page`,
`index`, `entry`, `author`, `term` (so `not_found`, `lesson` and any kind a
later api adds). A `Response` is returned as it is (a calendar file, a
redirect). A `RouteAnswer` is drawn as `<answer.component {...answer.props} />`.
`null` from every reader is the 404. The catch-all needs no edit to add a
page kind.

Reader order, fixed: `events` (calendar files, `/events/<type>`),
`store`, `volunteer`, `courses`, `live`, `convention`, `event`, `bills`.
One file each under `src/lib/routes/`. T0 moves today's event and bills
logic into `event.ts` and `bills.ts` with no change in behavior; the other
six are stubs that answer `null`, each owned by one task:
`events.ts` T6, `store.ts` T4, `volunteer.ts` T5, `courses.ts` T2,
`live.ts` T6, `convention.ts` T3 (T3 may also change `event.ts`).

**C2. Styles.** T0 creates one empty stylesheet per surface beside
`src/styles/site.css` and loads it wherever `site.css` is loaded:
`petition.css` T1, `courses.css` T2, `convention.css` T3, `store.css` T4,
`volunteer.css` T5, `events.css` T6. A task writes its own file only, with
the custom properties `site.css` defines.

**C3. The end-to-end check.** T0 adds to `scripts/starter-e2e.mjs` one empty
function per task, each called in the starter's run only:
`checkStarterSections` T1, `checkStarterCourses` T2, `checkStarterConvention`
T3, `checkStarterStore` T4, `checkStarterVolunteer` T5, `checkStarterEvents`
T6. A task fills its own function. Fixture data a task adds is either new,
or gated on `TEMPLATE_NAME === 'astro-starter'`, so no other template's run
changes. The kit's fixtures (store, shifts, convention, courses, live) are
there to reuse.

**C4. The sections map** (`src/components/sections/index.ts`): one line per
registration, added by the task that owns the component.

**C5. Words for readers.** No task but T7 edits `README.md`, `AGENTS.md`,
`CLAUDE.md`, `docs/CUSTOM-SITE-GUIDE.md` or the skill. Every new component
and reader opens with the starter's header comment (what it is, what it
reads, what it leaves to BackGold), and the task returns DOC NOTES for T7.

**C6. BackGold's own.** An RSVP, a registration, a shift sign-up, a checkout,
a join, a sign-in: BackGold's frame (`<Embed>`) or BackGold's page, followed
as given. No form here collects a name, an address, a card or consent.

**C7. Storing.** A page that prints a price, a count, a phase, or anything of
one visitor's is never stored (`doNotStore` / `no-store`); a page that reads
a query names it (`READS_QUERY_HEADER`). As the kit's catch-all does for the
same page.

**C8. Public text.** The starter is mirrored to a public repository: no
client names, no internal hosts, US spelling, comments that say what the
code does now.

## Tasks

- [x] T0 `starter-route-readers`
- [x] T1 `starter-sections`
- [x] T2 `starter-courses`
- [ ] T3 `starter-convention`
- [ ] T4 `starter-store`
- [ ] T5 `starter-volunteer`
- [ ] T6 `starter-events-search-live` (after T2: both edit the catch-all's list and entry blocks)
- [ ] T7 `starter-docs` (after T1 to T6)
- [ ] T8 `starter-audit`, then its fixes
- [ ] Gate: `pnpm -r lint`, `pnpm -r test`, `astro check` on the starter, `node scripts/starter-e2e.mjs`, and the e2e for the templates whose fixtures the script shares
- [ ] Context pack in `org:backgold`, draft pull request, this file deleted

## Worktrees

Integration: `backgold-sites-wt/starter-level-with-kit`. Each task:
`backgold-sites-wt/<slug>` on `task/<slug>`, cut from this branch, removed
when its work is integrated and its audit closed. Baseline count before the
run: 8 (this one included).

## Peek cursor

(recorded at dispatch)
