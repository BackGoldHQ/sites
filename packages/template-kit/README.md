# @backgold/template-kit

What every BackGold Astro template draws the same way: the section, entry and
chrome components, the Site layout, the routes, `lib/` and the stylesheets,
shipped as source and compiled by the template's own Vite, plus an Astro
integration (`templateKit({ template: './src/template.ts' })`) that serves the
routes with a template's config, and the Content API contract names the
templates use (`@backgold/template-kit/contract/site-templates`,
`@backgold/template-kit/contract/content-api`). BackGold's templates in
[github.com/BackGoldHQ/sites](https://github.com/BackGoldHQ/sites) depend on
it, and so does a project made from one with `npx backgold eject`
([`@backgold/cli`](https://www.npmjs.com/package/@backgold/cli)), which pins
the exact version its template was published with. MIT.

## A convention's page

`/events/<slug>` is one event's page, read with the client's `event(slug)`:
the kit's RSVP page (`components/EventPage.astro`), or the template's
`eventPage`. When the event is a convention, its
`eventConvention(slug)` read (`GET /events/<slug>/convention`) has a package
or a published session, and the kit draws the convention's page instead
(`components/convention/ConventionPage.astro`, `lib/convention.ts`): the hero
with Register and the price line, the facts, the packages compared, the
add-ons, the program's first sessions, the speakers, the venue and its map,
the sponsors and a closing Register, each as it has rows, and what it says
follows the convention's phase (announced, on sale, sold out, during,
after). A failed convention read draws the RSVP page. Two more addresses
answer for a convention, and are a 404 for any other event:

- `/events/<slug>/register`: BackGold's registration frame at the page's full
  width, under the package `?package=<id>` names when it is one the event
  lists. The page is never indexed.
- `/events/<slug>/program`: the whole program and every speaker.

A template draws its own page with `conventionPage` in its config
(`src/template.ts`), given `{ event, convention }` as the kit's is. None of
the three addresses is ever stored (`Cache-Control: no-store`): each prints
live prices, counts or the phase.
