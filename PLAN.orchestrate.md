# Business template, wave 1: a business leaves setup with a site

Run of 2026-12-23. Brief: `docs/design/business-template-2026-12/` (BRIEF.md,
BUILD.md, mockups) on `BackGoldHQ/backgold` branch `jhl/musing-cartwright-d71e71`
(draft #501). This wave is BUILD.md §5 step 1.

## Branches

- sites: `jhl/business-template` off `github/main` @ 8afb02e (this branch).
- backgold: `jhl/business-template-setup` off `origin/main` (after T1 lands).
- board fixes: on backgold `jhl/musing-cartwright-d71e71` (#501).

## Interface decisions

- Key `business`, `audience: business`, name "Business".
- No contract change this wave. The template uses only layouts the vendored
  contract already has. Store · shelf, Location, the open line, the seller on
  a service row, locks and tiers are later waves.
- One Home in the manifest. The lead (products or services) is applied by the
  platform's seeding, which orders and drops Home sections by section type;
  the manifest carries no per-answer field.
- Starter pages, by slug: `''`, `store`, `policies`, `services`, `book`,
  `work`, `posts`, `events`, `about`, `contact`. No `videos`, `membership`,
  `support` this wave (they wait on backgold #368, #371, #395).
- The tag is the template's own CSS, not a kit component, this wave.

## Tasks

- [ ] T1 `business-template-look`: `templates/business/` and its wiring
      (workflows, starter-e2e fixture, docs).
- [ ] T2 `business-kit-service-and-empty`: kit: "Nothing ships" on a service
      product; a section whose point is its rows draws nothing without rows.
- [ ] T3 `business-template-setup` (backgold, after T1): register the key,
      the manifest copy, the setup question with its first two answers, the
      gallery card without a picture.
- [ ] T4 `correction-board-fixes` (backgold #501): XC3 at 375, XA5, XA7, XA1,
      portrait crop at 375, the Index links, the kit button transition.

## Claimed

No migration. By hand before the first deploy: two KV namespaces and the
secrets `BUSINESS_STAGING_KV_ID`, `BUSINESS_PRODUCTION_KV_ID`.

## Punted to later waves

Demo seed and gallery picture (need the deployed Worker); services that sell;
hours and place (#395); publish for supporters; tiers, the free tier and the
member's side (#368, #371).
