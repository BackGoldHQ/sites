# BackGold business template

The website template for a business on BackGold: a shop, a service firm, a
studio, a creator. It is an Astro site on Cloudflare Workers, drawn by the
template kit (`@backgold/template-kit`) from the organization's content
through the Content API, like the [party template](../party/README.md). This
README covers what is the business template's own; the party template's README
is the reference for everything the kit does the same way (layouts are files,
areas, the header and footer, restyling).

The look is drawn to boards F1 to F7
(`docs/design/business-template-2026-12` in the platform repository) and B1 to
B12 (`docs/design/site-templates-parity-2026-12`): headlines set like a shop
sign, a notched tag for every price, length and category, ruled rows, and one
contrast band kept for the closing call. The template owns the type, the
spacing, the shapes and the motion; the organization owns the colors. Every
color is a band token the kit writes from the organization's brand
(`packages/template-kit/src/lib/brand.ts`), or a mix of them.

## Start a business site

A site on this template starts from `template.json`:

| Page | Starts with |
| --- | --- |
| Home | Hero · tag, Store · grid, Booking · cards, Services · list, QuoteStrip · carousel, About · left, Cta · banner |
| Shop (`/store`) | Hero · statement, Store · grid |
| Policies (`/policies`) | Hero · statement, Faq · topics (shipping, returns, privacy) |
| Services (`/services`) | Hero · statement, Services · packages, Issues · steps, Faq · accordion, Cta · banner |
| Book (`/book`) | Hero · statement, Booking · list, Faq · accordion |
| Work (`/work`) | Hero · statement, Portfolio · grid, CaseStudies · grid, QuoteStrip · logos, Cta · banner |
| Journal (`/news`) | Hero · statement, over the post list |
| Events (`/events`) | Hero · statement, EventsList · cards |
| About (`/about`) | Hero · statement, About · letter, TeamGrid · grid, QuoteStrip · single, Cta · banner |
| Contact (`/contact`) | Hero · statement, FormBlock · wide, Faq · cards |

- **The shop's page is the shop's opening.** Once the organization has a
  published listing, the kit draws `/store` itself: the page's sections above
  the departments and the grid, its Store section left out. With no listing
  the page is drawn as it is.
- **The Journal's page is the post list's opening.** The kit draws the list at
  the organization's blog base (`/news` for a new one), with the page at that
  address above it. The menus' Journal links lead to the list.
- **Menus**: the header has Shop, Services, Book, Work, About and Journal,
  and Contact as its button; the footer has Shop, Services and Company.
- **Reusable sections**: the letter band (SignupCapture · band) above the
  footer on every page but Book; a notice strip (Cta · strip), off until the
  organization places it; a contact card (Cta · card) beside each post.

Every word is starter copy for the owner to replace, written as a prompt
("Say how soon you reply."). No price, figure, quote, client or person is
typed in. Quotes, the work, the case studies and the team start with a heading
and no rows, and the page draws nothing for them until the organization adds
its own.

## Where the files live

| File | What it is |
| --- | --- |
| `template.json` | The manifest: the layouts this template draws per section type (the default first), the areas, the entry layouts, the site parts and the starter. |
| `src/template.ts` | The template's config for the kit: the manifest, the sections and entry layouts with this template's own registered, the two faces, and how BackGold's frames look. |
| `src/styles/template.css` | The look, over the kit's stylesheet. Its header comment lists each part. |
| `src/components/sections/Hero/counter.astro` | Its Hero · split (below). |
| `src/components/sections/Hero/tag.astro`, `shop_front.astro` | Its Hero · tag and Hero · shop_front (below); `SignWords.astro` draws the words of both, and `sizes.ts` sizes a long headline and the business's name. |
| `src/components/entries/post/list.astro` | Its post list (below). |
| `src/lib/sign.ts` | The sign headline's two lines. |
| `src/lib/list-label.ts` | The post list's name from the header menu's link to it. |
| `src/lib/frame-colors.ts`, `src/styles/frame.css`, `src/frame/` | BackGold's modules in the look (below). |
| `test/look.test.mjs` | `pnpm --filter backgold-template-business test`. |
| `astro.config.mjs`, `wrangler.jsonc`, `package.json` | As the party template's. |

## Its own layouts

| Layout | What it draws |
| --- | --- |
| `Hero:split` | The counter hero: the kicker, the sign, the line under it and the calls, with a photograph at 4:5 at the right, or the tag drawn large behind the words when there is none. A headline of exactly two whole sentences is set as two lines, the second in the accent; any other is one run, as written. |
| `Hero:tag` | The hanging tag, what a new site's Home opens with: the notched tag grown up to hold the photograph, on a cord from the top of the band, a second tag behind it in the primary, the words at the left. It sways once and settles. |
| `Hero:shop_front` | The shop front: a striped awning in the primary and the accent over a shop window, the photograph behind the glass, the words at the left. The awning rolls down once. |
| `post:list` (entry layout) | The newest post beside its picture, then cards three across, the category in a tag. A post with no picture draws its title large on a panel. |

Hero · tag and Hero · shop_front set the words as Hero · split does, and a
headline past 40 characters a size down. With no photograph the tag, or the
glass, carries the site's name as the header reads it, sized to fit. Both crop
the photograph to a frame wider than a portrait: a tall one loses its top and
bottom in the tag. Their motion is CSS, and under
`prefers-reduced-motion: reduce` they stand still in their last frame.

Everything else is the kit's layout restyled in `template.css`. The kit's
components carry Astro-scoped styles, so every rule that restyles them sits
under `:is(body, #main)`, which counts as an id. A new rule goes inside.

## BackGold's frames

The shop on a page, the forms and the letter's sign-up are BackGold's modules:
the shop a frame, a form and the sign-up in the page when BackGold sends their
markup, else frames.
`frameColors` sends each the band's colors with its lines cut from the ink, so
an empty field has an edge; `frameSkin` offers it the stylesheet at
`/_backgold/frame.css`, written to the platform's `docs/FRAME-SKINS.md`, with
the faces' files served from the site itself (`/_backgold/fonts/<file>`). The
letter's button is an outline, since it sits beside a page's own call.

## The faces

Bricolage Grotesque for display and Inter for text, both from Google Fonts
(`fonts` in `src/template.ts`). An organization that saves a theme in BackGold
replaces both.

## Known gaps

- **Hours and place**: nothing says whether the business is open or where it
  is beyond what the owner types and the footer's address.
- **Hero · statement** draws its headline in one color; the second line in the
  accent is Hero · split's, Hero · tag's and Hero · shop_front's.
- **About · left** with no photograph sets its words in two columns; the
  boards draw the name in a tag on a panel there, which the kit's layout has
  no slot for.
- **A post's breadcrumb** names the list from its address ("News").
- **The 404 page** offers "Read the news": the kit's words.

## Develop locally

From the repository root:

```bash
pnpm install
pnpm --filter @backgold/content build
pnpm --filter @backgold/astro build
pnpm --filter @backgold/template-kit build
pnpm --filter backgold-template-business dev
```

`node scripts/starter-e2e.mjs --template business` builds the template and
checks it end to end, its starter pages at `/business-<slug>`. With `--serve`
it keeps the site running with the starter's pages at their own addresses,
its menus and the boards' brand, BackGold's frames drawn by the fixture;
`BUSINESS_BRAND` (JSON: `primary_color`, `secondary_color`, `accent_color`)
swaps the brand.

## Deploys

BackGold deploys this template itself, as the Worker `template-business` in its
Workers for Platforms dispatch namespaces: `sites-staging` on a push to
`main`, `sites-production` from the Release workflow, built from this
workspace, never from npm. The `env.staging` and `env.production` blocks in
`wrangler.jsonc` hold that form, and the deploy job writes the cache
namespace's id over the `__BUSINESS_STAGING_KV_ID__` and
`__BUSINESS_PRODUCTION_KV_ID__` placeholders before it builds. How the jobs
run and the one-time account steps are in the repository's
[docs/TEMPLATE-DEPLOYS.md](https://github.com/BackGoldHQ/sites/blob/main/docs/TEMPLATE-DEPLOYS.md).

A copy of this template outside this repository (one `backgold eject`
made) deletes both `env` blocks and deploys with `npx backgold deploy`; the
`@backgold/cli` README has the steps.

## License

MIT. See [LICENSE](LICENSE).
