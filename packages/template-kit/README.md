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

## The Pause button

`components/MotionToggle.astro` is the button a layout with motion that runs
on puts inside its `<Band>`: `<MotionToggle what="turning rays" />`. While the
motion should rest (the visitor pressed it, the section is off screen, the
tab is hidden) the section carries `data-motion-held`, and the layout's CSS
pauses its animation from that. It is not drawn under reduced motion or
without script. The component's header comment lists its props and the custom
properties that set its place and colors.

## A BackGold module in the page

`components/sections/modules/Module.astro` places what BackGold renders for
its own template sites (the contract's `SiteModule`, a section's `module`
beside its `embed`) in the page with no frame, in the site's colours, corners
and faces. It takes what `ModuleFrame.astro` takes and `module`; with no
module it draws that frame. The page's first module carries the modules'
stylesheet, the runtime's config and the script that loads the runtime when a
module nears the viewport, takes focus or has a pointer over it, so a page
puts every Module it renders in its output. The module takes its width from
its parent, which must have one of its own. The component's header comment
says the rest.

Every form, poll and email sign-up goes through it, the band Above the footer
and a Hero's own sign-up included: a template's layout for one passes
`module={section.module}` beside `embed={section.embed}`. A layout that draws
a ground of its own under the module (a photo's scrim, a sheet in another
band's colours) names it as `ground`. What sizes a frame (`.bg-embed`,
`--bg-embed-height`) does not reach a module.

A template with `frameSkin` dresses a module in the page with the stylesheet
its frames load: the page links it as `/_backgold/frame.css?page`, after the
modules' own, and each rule names both roots, `html[data-bg-look]` for a
frame and `.bg-module[data-bg-look]` for the page.

## The bill pages

For an organization that publishes bills in BackGold (Bills), the kit draws
two addresses from the Content API's `GET /bills` and `GET /bills/<slug>`
(`src/lib/bills.ts`):

- `/bills`, when the organization has no page of its own at that address:
  the bills it has published, newest action first, 25 a page (`?cursor=`).
  Each row is the bill's kind and number, its title linking to its page, the
  legislature's latest action, its stage, and "We support" or "We oppose"
  when the organization takes a side. For an organization with Bills and
  nothing published yet the page says so and is not indexed; for one
  without Bills the address is the 404.
- `/bills/<slug>`, when no entry of the organization's own is at that
  address: the bill's head on the tint band, whose stage line ends with the
  page's one Share control (the Share kit's Menu,
  `src/components/sections/ShareKit/Menu.astro`: Copy link, Email, Post on
  X, Share on Facebook, or the device's share sheet on a touch device); under
  it the organization's position first when it has one (absent, with
  nothing in its place, when `position` is null), What it does (ComityNews's
  summary, credited to ComityNews, the sponsors, and the links to the bill
  at the legislature and on ComityNews), Where it stands (the five steps),
  and beside them Tell your legislator (BackGold's contact-your-legislators
  module on a card), only when the bill's answer carries `advocacy_embed`,
  and under it Follow this bill (`src/components/bills/Follow.astro`), only
  when the bill's answer carries `follow` and the site is first-party:
  with neither the page is one column at a reading width. A slug with no
  published bill is the 404.

Follow this bill is an email field and a Follow button. Its script
(`src/lib/bill-follow.ts`) posts the bill's slug and the address as JSON to
BackGold's follow route on the site's own host,
`/api/public/bills/<org_id>/follow`, with a honeypot field, and says what
came of it: that the address is following and has been sent a note, that the
address takes no mail, or to try again. BackGold's api answers that route in
front of a site it hosts and for no other origin, so a site that reads with
a key draws no card, and a whole-site preview draws the card without its
form. Where the api runs a bot check on a follow, the bill's answer names its
check page (`follow.turnstile.challenge_url`): the script frames it under the
field (`@backgold/astro/turnstile`), waits up to eight seconds for its token
on submit, sends it as `turnstile_token`, and asks for a fresh one after a
refused follow. Where the api runs none (`turnstile` is null) it frames
nothing and sends no token.

Both are drawn by `src/routes/catch-all.astro`, after everything the
organization published. A read the api fails (anything but its 404) is an
error answer, as for an event, never a false "not found".

Every word from ComityNews and from the organization is drawn as text. A
template draws its own pages by registering `bills:list` and `bills:detail`
in its `entries` (`src/components/bills/props.ts` names what each is given).

## The doors

The addresses BackGold prints and mails are drawn by every template in its
own look, with nothing to add to a template: `/run` and `/run/<token>` (the
run-for-office door and an applicant's link), `/privacy` and `/sms-terms`,
`/complete-info/<token>` (a donor's missing details) and
`/volunteer/cancel/<token>` (a shift's cancel link). Each is drawn only when
nothing the organization published answers the address first, by
`components/DoorPage.astro` from the Content API's surfaces
(`src/lib/doors.ts`). BackGold writes every word: a module is placed on a
card, a notice is set as the page's heading and a line, a policy in the
site's prose.

BackGold's api has a page of its own behind each of these addresses, and the
status says who answers. A link that opens nothing is a 404 with the
contract's `DOOR_HEADER`: the visitor gets the page the kit drew. A 404
without it (the api has no surface for this reader), and any error, hands the
address to the api's page. No door is stored (`Cache-Control: no-store`). A
page whose address carries a token, and one for a link that opens nothing, is
never indexed, and a token's page loads no analytics. The forms at `/complete-info/<token>` and
`/volunteer/cancel/<token>` are plain ones the browser sends itself; the api
answers them back to the same address, a cancel with `?done=1`, which the kit
passes on.

A volunteer shift's page, `/volunteer/<slug>`, places its sign-up card in the
page the same way when the api sends it rendered (`signup_module`, asked for
only on a first-party site and only by a slug the shifts list holds), and
keeps the card's frame when it does not. A page whose card could not be
rendered or read that time is not stored.

## Events other organizations share

An organization can list the events of organizations it is connected to. The
kit's own reads of `GET /events` (the type tabs, the calendar's month,
`/events.ics`) always ask for them; the pages' event lists and the menus'
Events link include them when the template's `astro.config.mjs` has
`backgold({ sharedEvents: true })`, as every BackGold template's does. A
shared event links to its page on its own organization's address and carries
"Shared by" that organization (`components/sections/EventsList/SharedBy.astro`);
it has no page, calendar file or live counts on this site. A layout of your
own that lists events takes its rows from `eventsOf`
(`components/sections/EventsList/events.ts`) and draws `<SharedBy
name={event.sharedBy} />` under each; code that reads the rows itself asks
`eventLinks(row)` (`lib/events.ts`) where each one links.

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

## A convention site

A site can be bound to one event in BackGold: `GET /site` then answers
`site.event: { slug }` (null on every other site, and while the event has no
public page; an api older than the field sends none, read as null). On such a
site the kit draws the convention at the site's own addresses, each only when
nothing the organization published answers the address first (a page of the
organization's own at the same address always wins, as at `/store` and
`/volunteer`):

- `/`: the convention's home, the convention page with the site's addresses:
  the organization's name over the title, the event's picture beside the
  words when it has one (the words take the band's width when it has none),
  how many days off the convention is until it starts, the packages as cards
  with "Compare all packages", the program's first sessions, the speakers and
  the sponsors as strips, each leading to its page, then "Before you go", a
  card for each page the organization wrote and links from its header menu
  (its title and description), and the newest three posts with "All news".
- `/packages` (the packages in full and the add-ons, when there is more
  than the home's one card: a second package or an add-on), `/program`,
  `/speakers` and `/sponsors`, each only when the event holds what it shows,
  as its phase lets it; a 404 otherwise.
- `/register`: the registration, as on a host site; `?package=<id>` shows the
  package chosen and sends its id to the registration frame as `package`,
  only when it is a package of this event.
- `/events/<slug>`, `/events/<slug>/register` and `/events/<slug>/program`
  for the bound event answer 302 (a site can be unbound, and a browser keeps
  a 301) to `/`, `/register` and `/program`; the event's calendar file names
  `/` as its page. The site's 404 is the kit's, whose one way back is the
  convention's home, on every template, a template's own `notFound` included.

Each of the convention's pages opens with its own section's heading as its
`<h1>` ("Choose a package", "The program, day by day", "Who is speaking",
"With thanks to") under the convention's title, which links home.

While the event's reads answer nothing, `/` is a holding page ("This
convention's page is not open yet.", never indexed) and the other addresses
are a 404. None of these addresses is ever stored.

The chrome (`layouts/Site.astro`) follows: the header's brand is the
convention's (its title, on up to two lines, over the organization's name,
beside the logo; a logo that does not load leaves the words), and its links
are one row: the convention's pages that exist, then as many of the site's
header menu as fit, the rest under More (a `<details>`: with scripts off the
whole menu is there; Escape and a click outside close it); under 64rem the
menu is the sheet. Its button is
Register while the phase takes registrations (none otherwise); the
organization's own header button, the footer's donate strip and closing call,
and a takeover banner or an email sign-up in an area are not drawn (one event,
one call); the footer's first column is the convention's pages, and its brand
column names the organization as the convention's host, linked to its own
site when `/site` answers `org_url`.

Before registration opens (phase `announced`) nothing says registration has
closed: the hero and the closing band say when it opens, or that it is not
open yet; a package says the day it opens when the read gives one, with no
Choose and no places left; `/register` draws no frame, only that line, the
packages and the sign-up; and the convention site's call is the
organization's own email sign-up (a SignupCapture in one of the site's
areas, drawn as the kit's band under Home's hero and on `/register`, the
header's "Get updates" leading to it). With no sign-up in the areas none is
drawn and the header has no call.

The sponsors' "Become a sponsor" is a quiet button to the convention read's
`sponsors.purchase_url` (none without one), and `/speakers` draws each
speaker's `bio`: with any bio, the speakers are profiles, one a row
(portrait, name, role, bio, and their sessions). On a phone the
register bar shows on each of the convention's pages while registration is
open. A template's `conventionPage` draws the home too, given `paths`.

## A whole-site preview

A `site` token on `/preview` (BackGold's "Copy preview link", and every link
on a site's preview address) is drawn by `@backgold/astro`'s middleware: the
link's path, rendered by these same routes with `locals.backgold.preview` set
and every read made with the token. The kit follows it: the layout draws the
preview's bar (and, on a convention site whose event is unpublished, says
so); the visitor's account links, the live counts' same-origin script and a
frame's template skin are left out (a preview address answers the Worker
nothing but `/preview` and `/_astro/`); and `/register` draws no frame, only
"Registration is not available in a preview" and the packages. Every internal
link is kept inside the preview by the middleware, after the page is drawn,
in one place; a script that fetches a site path names it in `data-bg-path`.
A convention site's bound event with no start date draws the holding page.
