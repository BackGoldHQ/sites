# Plan: a convention's page on template sites (wave 1), then the Convention pack (wave 2)

Branch `jhbg/convention-page`. Design: BackGoldHQ/backgold draft #361,
`docs/design/site-templates-parity-2026-12/BRIEF.md` §5B and boards
`mockups/convention/V1`–`V12`. Data: backgold#385, `GET /events/<slug>/convention`.

## Interfaces already decided

- The contract is pulled from #385's branch (commit 5134ca427); re-pull from
  `main` once #385 merges.
- `@backgold/content`: `eventConvention(slug): Promise<EventConventionResponse | null>`,
  a live read (never stored, never held), null on 404 and for the slug `live`.
- An event is drawn as a convention when its convention read has a package or
  a published session; every other event keeps the RSVP page.
- The kit's convention page lives in `packages/template-kit/src/components/convention/`:
  `ConventionPage.astro` composes it; `Program.astro`, `Speakers.astro` and
  `Sponsors.astro` have their props fixed in this commit.
- `/events/<slug>/register` is BackGold's registration frame at page width;
  `/events/<slug>/program` is the whole program.
- A page that prints a price, a count or a phase is never stored at the edge.
- Not built here (no source on the platform yet): Travel rows, the "Which one
  is mine?" doors, a waitlist, the "week of" strip.

## Tasks

- [ ] conv-client-read: `@backgold/content` `eventConvention`
- [ ] conv-page-offer: the page, hero, facts, packages, add-ons, register bar, the routes
- [ ] conv-page-program: Program, Speakers, Sponsors
- [ ] conv-e2e: the fixture's convention, the end-to-end checks, docs, versions
- [ ] wave 2: a site bound to an event (platform), then the pack's pages (kit)
