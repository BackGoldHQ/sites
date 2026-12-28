# BackGold petition drive template

The website template for a petition drive on BackGold: a Home that opens on
the petition's count and a map of what an organization is documenting, says
what it is asking for, and shows a neighbor how to help, where to show up, and
who has signed; and the petition's own page, with the live map beside the
sign form. It is an [Astro](https://astro.build) site on
Cloudflare Workers, built on the same two public packages as BackGold's
starter: [`@backgold/content`](https://www.npmjs.com/package/@backgold/content),
the typed client for the Content API, and
[`@backgold/astro`](https://www.npmjs.com/package/@backgold/astro), the
plumbing (routing, caching, the webhook, preview, the SEO routes, menus and
areas). The organization writes its petition, its asks, its events and its
menus in BackGold; this template decides how they look.

It is the template of BackGold's hosted `petition-drive` pages (the
accountability drives on the hosted builder), drawn as an Astro site, and
opens dark, as those pages do.

## template.json

| Key | What it declares |
| --- | --- |
| `key`, `name`, `audience`, `version` | `petition-drive`, *Petition drive*, for a `movement`, version 1. |
| `variants` | For each section type the kit draws, its layouts, the default first, each a subset of the contract's catalogue. Every type is listed, money sections included, because a page composed for one template renders on another; it is the starter that carries no money. |
| `areas` | Top banner above the header, Sidebar beside the page, Above the footer over it; any other area after the page. |
| `entryLayouts` | The kit's post, podcast, video and newsletter layouts, as the party template's. |
| `chrome` | The header `bar`, the footer `columns` (the brand, the menu, the legal line and the bottom row: no donate strip), the takeover banner and the legal line. |
| `starter` | Two pages, Home and The petition, the header and footer menus, no reusable sections. |

`node scripts/check-manifests.mjs` parses it with the contract's schema. After
a change merges here, refresh the platform's copy
(`packages/shared/site-templates/petition-drive.template.json`) in a platform
MR and run `pnpm --filter @givegold/shared templates:build` there.

## Where the files live

Everything a BackGold template draws the same way comes from the template kit,
[`packages/template-kit`](../../packages/template-kit). This directory holds
only what is the drive's:

| File | What it is |
| --- | --- |
| `template.json` | The manifest. |
| `src/template.ts` | The config for the kit: the manifest, the kit's sections with the drive's own added, the pair drawn side by side (`sectionPairs`), the kit's entry layouts, the faces, `defaultAppearance: 'dark'` and `frameFont: 'inter'`. |
| `src/components/sections/Petition/Anchored.astro` | Every Petition layout as the kit draws it, anchored at `#petition` when the section names no anchor (a hosted page's Petition is). |
| `src/components/sections/Petition/SignBar.astro` | On a phone, the bar at the foot of the window: how many have signed and *Sign the petition*. On Home it leads to the petition's page. On that page it leads to the sign card in the frame, and is away while the card is on screen. The phone header leaves its own button out. A closed petition has neither the bar nor the header's button. |
| `src/components/sections/StatCards/index.astro` | The numbers: one ruled sheet, four across, two on a phone. |
| `src/components/sections/ShareKit/index.astro` | Put it in front of a neighbor: the petition's share picture, Square or Story, and its download, for a Share kit section with no posts of its own; one with posts is the kit's cards. |
| `src/components/sections/Issues/steps.astro` | Get involved: the kicker, the claim and the lead over numbered step cards (icon, "Step 01" in mono, title, line), then one action row with one filled button. |
| `src/components/sections/EventsList/list.astro` | Show up in person: a row per event with its date block, type and title, one line of facts (time and place, live counts, Add to calendar), and its RSVP and Details buttons level with them. |
| `src/components/sections/MovementTicker/index.astro` | Neighbors signing on: a live label over the figures the organization typed, in large mono numerals. |
| `src/styles/template.css` | The faces, the compact rhythm, the 13px corners, the mono labels, the band seams and the footer on the page's ground. |
| `astro.config.mjs`, `wrangler.jsonc`, `package.json` | The Worker (`template-petition-drive` in BackGold's namespaces) and its dependencies. |

## The starter pages

A new site on this template begins with two pages.

**Home** (`""`), whose sections are, top to bottom:

1. **Petition · Landing**, on the page (`plain`), edge to edge: BackGold's
   hero for the petition, its title, its live count and the drive's map
   gathered into dots, with *Sign the petition* under them. The button opens
   `/petition` (`options.signPath`). It is seeded with the camera dataset
   (`datasetPreset` `alpr` over `datasetArea` `US-TX`, the hosted seed's
   choice) and the badge noun *ALPRs*. Until the map is gathered, or with no
   dataset, it opens on the count, as the Count layout does.
2. **Number cards · Row**, on the page, close under the hero: sites mapped,
   signatures and signed this week, which BackGold keeps current
   (`auto:total`, `auto:signatures`, `auto:signed_this_week`), and public
   votes taken, typed as 0. A figure the petition does not have is left out.
3. **Who decides** (`#who-decides`, `PetitionOfficials`), on the panel band:
   the officials the petition is addressed to, grouped by where they stand,
   and the next event. Nothing until the petition names officials.
4. **Key issues · Numbered** (`#asks`), on the page: *What we are
   asking for*, the petition's four asks, in one row on a wide screen.
5. **Key issues · Steps** (`#get-involved`), on the tint band: the four
   steps of documenting what the drive maps, and three actions: the global
   map (filled), Sign the petition and Join a mapping walk (outlined, to
   `/petition` and `#events`).
6. **Upcoming events · List** (`#events`), on the page: up to three.
7. **Movement ticker · List** (`#signers`) and **Top recruiters**
   (`PetitionRecruiters`), side by side on the panel band: the latest people
   to sign and to say they are coming, in BackGold's frame, and the
   neighbors whose link brought the most signers. Either alone takes the
   band; with neither there is no band.
8. **Share kit** (`#share`), on the page: the petition's share picture.
9. **Call to action · Banner**, a contained card on the panel band: *Put
   it on the record*, its one button *Add to the map* to `#get-involved`.

**The petition** (`/petition`) opens with **Petition · Map**, edge to
edge, on the street map (`options.mapStyle` `streets`; `dots`, or none, is
the map in dots): the title and the count, the live map with the sign form on
it, then the petition's text and the asks. On both pages the line over the
map's legend (`legendHeading`) is *Who's watching*, for the cameras the
starter maps: change it with the dataset. The words of the heading to box
(`emphasis`) wait for the organization's own heading, so the starter sets
none. The page carries the same dataset, the four asks, the *Addressed to* line, the goal note, the volunteer box, signer recognition and
three figures (sites mapped and signatures counted live, public votes taken
typed as 0), which this layout does not draw. Under it is **Signers by
district** (`#districts`, `PetitionDistricts`), on the panel band: a bar for
each council district, and nothing until a signer is placed in one.

The header menu is The petition (its page), Get involved and Events (anchors
on Home), with **Sign the petition**, to `/petition`, as the header button on
every page. The footer menu repeats the first three. The asks are written
twice, on Home and on the petition's page: change both.

**No money anywhere.** A petition drive's job is signatures: the starter has
no donate section, chip-in or donate link, the closing call's donate button
is blank on purpose, and the footer has no donate strip. An organization can
add a Donate section later; the template draws it.

All of it is starter copy in the voice of a local accountability drive,
naming no person and no place, and BackGold flags every starter word until
the organization replaces it.

## The petition is BackGold's frame

On a template site the Petition section is BackGold's own module. The Content
API sends it as an embed of the api's `/embed/petition/<page>/<block>`, and
the kit's `Petition/landing.astro` and `Petition/map.astro` frame it
(`ModuleFrame`), asking it to wear this site: the layout (`landing` on Home,
`map` on the petition's page), the colours of the band it sits on, light and
dark, the radius and the type (`frameFont: 'inter'` in `src/template.ts`, the
drive's text face). The map frame draws the whole petition: the title, the
count and its goal, the live map and its makers' list, the sign form with its
volunteer box, the text, the asks and the *Addressed to* line. The template
never draws a field of its own.

The landing takes the page its button opens as `sign_path`, from the
section's `signPath`: a path on this site, one leading `/`. With one, the
frame draws the hero alone. Without one, the petition's text and the sign form
follow the hero on Home. Each frame starts at about the height it will report
at that width, then follows what it reports.

The street map can open full screen. The frame offers that only on an address
with `fullscreen=1`, which `Petition/map.astro` adds; the kit's
`lib/full-screen.ts` then gives the frame the window, locks the page behind
it, and puts the page back where it was, or at the sign card, when the frame
says so.

`count` (the count and a wall of a hundred dots filling toward the goal)
takes `signPath` the same way. `coverage`, `image` and `none` are the
section's other layouts. All are the kit's.

## Dark first

The drive opens in the dark set of the organization's brand whatever the
visitor's system says (`defaultAppearance: 'dark'` in `src/template.ts`,
which the kit's `Site.astro` and `brandCss` honour for a site whose appearance
is `auto`). The header's switch still turns it light, and remembers the
choice. No starter band uses `contrast`, the one ground the dark set draws
light, so both pages open dark. To pin it, set the site's appearance in BackGold: **light** keeps it
light for everyone (and drops the switch), **dark** keeps it dark.

The colours are the organization's: the template names none. A drive that
wants the hosted DeFlock look sets a near-black primary, a pale secondary and
a gold accent as its brand.

## What to change first

1. **The petition.** Pick which petition both pages sign (BackGold's
   Petition section, on Home and on The petition), and rewrite its heading
   for your fight.
2. **The state or county.** The map starts on cameras across Texas; choose
   your own area (`datasetArea`), or your own dataset, on both pages.
3. **The asks**, on both pages, then Addressed to and the goal note on The
   petition, then the Get involved steps and the closing call.
4. **Events.** Post a mapping walk or the next public hearing; the list
   fills itself.

## Moving a hosted petition-drive page here

A hosted petition-drive page maps to this template block for section, one to
one: Navbar → the header menu (its anchors) and header button; Petition →
Petition (its `header` is the layout); Issues → Key issues (its `style` is the
layout, `steps` or `cards`); EventsList → Upcoming events; MovementTicker →
Movement ticker; Cta → Call to action; Footer and Disclaimer → the footer and
the legal line.

## Develop locally

As the party template (its README has the settings table and the commands):
from the repository root, `pnpm install`, build `@backgold/content` and
`@backgold/astro`, then `pnpm --filter backgold-template-petition-drive run dev`.
`node scripts/starter-e2e.mjs --template petition-drive` builds and checks it
against the fixture Content API; with `--serve` it keeps the starter pages
running (`PETITION_DRIVE_BRAND` swaps in another organization's colours).
