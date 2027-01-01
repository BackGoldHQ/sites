---
name: backgold-custom-site
description: Build, change or deploy a BackGold custom site (an Astro project on @backgold/astro, deployed to BackGold hosting with the `backgold` CLI). Use when converting a design, a mock or a Claude artifact (HTML or React) into a BackGold site, when adding or restyling sections, pages, menus or the /preview route in this project, and when running backgold link, deploy, promote, rollback, previews or secrets.
---

# BackGold custom site

This project is a BackGold custom site: an Astro site whose content (pages,
menus, posts, events, brand) lives in BackGold and whose code the person you
are working with owns. BackGold runs the build as a Worker for one site.

Read [docs/CUSTOM-SITE-GUIDE.md](../../../docs/CUSTOM-SITE-GUIDE.md) before
you change anything. It is the reference; this file is the procedure and the
rules. Then read `README.md`, `backgold.json`, `astro.config.mjs` and
everything under `src/`.

If the project has `src/template.ts` and no `src/pages/`, it was made with
`backgold eject` and is drawn by `@backgold/template-kit`: sections are
registered in `src/template.ts`, styles go in `src/styles/template.css`, and
the kit's source is in `node_modules/@backgold/template-kit/src`. Otherwise
it is the starter, and every file that draws anything is in `src/`.

## Hard rules

1. **Never hard-code a page that should be editable.** Every address the
   site serves is a BackGold page made of sections, drawn by the catch-all
   route. Do not add a file under `src/pages/` that holds page copy.
   Addresses of your own are for records only (entries, events, bills,
   products, shifts), each a reader in `src/lib/routes/`.
2. **Never type content into code.** No headlines, body copy, menu labels,
   prices, plan names, dates, names, phone numbers, addresses, social links
   or fallback text. Read them from the section, the menu, the entry, the
   site. An empty field draws nothing. The disclaimer ("Paid for by …")
   comes from `<Disclaimer>` and stays on every page, in the server's HTML.
3. **Never rebuild a BackGold frame.** Donate, form, petition, RSVP,
   convention registration, sign-up, poll and advocacy modules are embeds,
   placed with `<Embed>` from `@backgold/astro/components`. Style around the
   frame. The store's checkout, booking and joining are BackGold's pages:
   link to them. Never collect money, signatures, RSVPs, sign-ups, cards,
   addresses or consent in a form of yours. The one form the starter draws
   itself is "Follow this bill" in `BillPage.astro`, which posts to
   BackGold's own follow route on BackGold hosting. Keep its fields and
   script as they are, and never copy the pattern.
4. **Never commit or print a token.** A deploy token (`bg_deploy_…`), a
   secret site key (`bg_site_sk_…`) and a webhook secret (`whsec_…`) are
   secrets. They live in the environment or in `.dev.vars`, which is
   git-ignored. Do not write one into a file you commit, a command line, a
   commit message or your reply. Do not `echo` or `cat` them. If you see one
   in the repository, stop and tell the person; it must be revoked.
5. **Never promote without the person's yes.** `backgold deploy` and
   `backgold deploy --preview <name>` are safe: nothing a visitor sees
   changes. `backgold deploy --promote`, `backgold promote`,
   `backgold rollback` and `npm run deploy:backgold` change the live site.
   Ask first, every time, and say which deploy and what will change. The
   first promote of a site also flips it from its template to this code.
6. **Never invent a CLI command, a flag, a client method or a component
   prop.** Check the installed package: `npx backgold --help` and
   `npx backgold <command> --help`, and the READMEs and types under
   `node_modules/@backgold/cli`, `node_modules/@backgold/content` and
   `node_modules/@backgold/astro`. If it is not there, it does not exist.
7. **Never invent a section type.** The types are BackGold's. Map a region
   to the closest existing type and draw it your way.
8. **Keep `/preview` equal to the live route.** Any change to how a page or
   an entry is drawn is made for `/preview` too, in the same change.
9. **Links and images go through `safeHref` and `safeSrc`; rich text
   through `Prose`, `renderMarkdown` or `sanitizeRichText`.** Use the
   helpers in `src/lib/section.ts`. Never pass content to `set:html` raw.
10. **Never edit `node_modules`.** Do not run `npm run deploy` (that is the
    own-Cloudflare path) and do not add bindings, cookies of your own, or
    routes under `/api`: BackGold hosting drops them (guide, section 4).

Ask the person before any product, copy or structure decision the design
does not settle, and before anything that needs their BackGold account:
making pages in BackGold, setting the brand, making a token, connecting a
domain.

## "Here is my design, make it a BackGold site"

Do these in order. Do not write components before step 3 is agreed.

### 1. Inventory the design

Read the whole mock or artifact. Write down:

- every page and its address;
- for each page, its regions top to bottom, and what each holds (words,
  pictures, buttons, a list, a form, live numbers);
- the chrome: header, navigation, footer, anything on every page;
- the design's colors, fonts, type scale, spacing, radii, motion;
- anything interactive, and whether it is decoration or a BackGold frame
  (a form, a donate box, a sign-up).

### 2. Map every region to BackGold

Use "Sections you can use" below, and the tables in the guide, section 6.
For each region name one of: a
section type (and a layout, if the design has more than one shape of that
type), a menu, an area (`top_banner`, `sidebar`, `above_footer`), the brand
or theme, an entry type, a record (event, convention, product, course,
volunteer shift, bill), a BackGold frame, or decoration that is CSS only.

To see what a section type carries, read the starter's component for it in
`src/components/sections/`, the `Section` type in
`node_modules/@backgold/content`, and, once the page exists in BackGold, the
real data.

### 3. Write the plan and get it agreed

Give the person a short plan:

- the pages to make in BackGold, each as an ordered list of section types;
- the menus and the areas;
- the brand colors, logo and fonts to set in BackGold;
- for each section type used: restyle the existing component, rewrite it,
  add a `'<Type>:<layout>'` component, or add a component for a type the
  project lacks;
- what in the mock has no home in BackGold, and what you propose for each
  (usually: the closest section type, or decoration);
- anything the design does that BackGold hosting does not allow.

List every piece of visible text or imagery you could not map. That list
must be empty before the site is finished.

### 4. Get the content into BackGold

The pages, menus, brand and entries are made in BackGold by the person (or
by you, only if they ask and you have the access). Build against real
content, not lorem ipsum in code. If the content does not exist yet, ask for
it; do not paste the mock's copy into components to fill the gap.

### 5. Build

- Colors: set the brand in BackGold, and style with the custom properties
  `src/lib/brand.ts` writes (`--bg-brand-*`, `--band-<band>-*`, and inside a
  section `--ink`, `--muted`, `--link`, `--button`, `--button-ink`). No
  brand hex in CSS. Map each of the mock's backgrounds to a band.
- Fonts, type scale, spacing, radii: the top of `src/styles/site.css`. For
  faces the organization should be able to change, read `site.theme`
  (guide, section 6).
- Sections: one component per type in `src/components/sections/`,
  registered in `index.ts`. Wrap each in `Band`. A layout of its own is
  registered as `'<Type>:<layout>'`. Start from the file the starter has for
  the type ("Sections you can use", below); its opening comment names every
  field. A type you do not list draws through the package's
  `DefaultSection`, and `/preview` names the file to add for it.
- Chrome: `src/layouts/Site.astro`. Keep `<Seo>`, `<Menu>`, `<MenuButton>`
  with `page`, the three `<Area>`s, `<Disclaimer>` and `<Analytics />`.
- Pages: `src/pages/[...path].astro` draws what `resolveRoute` says the
  address is. Change how a kind is drawn; do not add addresses with copy.
- Record pages (events, conventions, the live stream, the store, volunteer
  shifts, lessons, bills): restyle the components "Record pages the starter draws" names,
  below. To add a kind, write a reader in `src/lib/routes/` and add it to
  `readers` in `index.ts` there; the catch-all does not change (guide,
  section 4, "The route readers").
- Styles: `src/styles/site.css` for what everything shares, and the area's
  own file beside it (`petition.css`, `courses.css`, `convention.css`,
  `store.css`, `volunteer.css`, `events.css`).
- One `<h1>` per page (`PageSections.astro` decides which).

### 6. Wire /preview

`src/pages/preview.astro` must draw a draft with the same layout and the
same components as the live route. Keep `loadPreview`, `PREVIEW_HEADERS`,
`<PreviewBar />`, `<Section>` for every section and `<Seo>` in the head.
Add no header that stops BackGold from framing the page. Whatever you
changed in the catch-all for pages and entries, change here.

### 7. Run it locally

```bash
npm install
npm run check
npm run dev
```

Local runs read BackGold with site keys (guide, section 8). If every page
shows the setup page, the publishable key is missing: ask the person for
it, or work against preview deploys instead. Never ask them to paste a
secret key or a deploy token into the chat; tell them which file or
variable to put it in.

### 8. Compare with the design

Open every page beside the mock at a phone width and a desktop width. Then
test what the mock does not show:

- each optional field empty (no heading, no picture, no button);
- every band (`plain`, `tint`, `panel`, `wash`, `contrast`) and both bleeds;
- long and short copy; one item and many in every list;
- something in each of the three areas;
- a page with each section type the design does not use, since the
  organization can add any of them, and no "No component for …" notice on
  `/preview`;
- an entry list, an entry, an event's page, the 404;
- each kind of record the organization has: an event type's page, a
  convention, a listing and the cart, a course and a locked lesson, a
  volunteer shift;
- a news search with and without matches, and `/live` with nothing on.

### 9. Deploy to a preview

Check the token is in the environment without printing it, then deploy:

```bash
test -n "$BACKGOLD_DEPLOY_TOKEN" && echo "token is set" || echo "token is not set"
npx backgold whoami
npx backgold deploy --preview <a short name>
```

Read every `warning:` line the deploy prints and explain each to the
person. Give them the preview address it prints. Walk it yourself with the
checklist below.

### 10. Ask before promote

Tell the person what you checked, what you could not check, and what going
live will do. If this is the site's first promote, say that it switches the
site from its template to this code, and confirm its domain is connected
and verified in BackGold first: a custom site with no verified domain is
reachable at no address. Promote only after a clear yes:

```bash
npx backgold deploys
npx backgold promote <deploy id>
```

After the promote, open the live site, then have the person open each kind
of page in BackGold's editor and compare the preview frame with the live
page (guide, section 7). The site is not finished until that is done. If
something is wrong, `npx backgold rollback` puts the previous deploy back;
ask first unless they have already told you to roll back on failure.

## Sections you can use

**The rule:** anything in the design that the organization may want to
change is a BackGold section or an entry, never markup you typed. A list of
services, a price, a question, a gallery picture, an opening line: if a
visitor reads it, it is in a section's `copy`, its rows or an entry, and
your component only draws it.

Each file is in `src/components/sections/` and draws one type's default
layout, plainly. Restyle it in place. Read its opening comment first: it
says which fields it reads, where they are filled in, and what it leaves
out. The guide's "Every section type" has the fields side by side.

| When the design has | Map it to | File |
| --- | --- | --- |
| The top of a page: headline, line, button, picture | Hero | `Hero.astro` |
| A story beside a photo | About | `About.astro` |
| Points, steps, features, "how it works" | Issues | `Issues.astro` |
| Big numbers | StatCards | `StatCards.astro` |
| One ask with a button or two | Cta | `Cta.astro` |
| Testimonials, press quotes | QuoteStrip | `QuoteStrip.astro` |
| Services, packages, a price list | Services | `Services.astro` |
| "Book a call", appointment types | Booking | `Booking.astro` |
| Questions and answers, an accordion | Faq | `Faq.astro` |
| A gallery of work, projects | Portfolio | `Portfolio.astro` |
| Results: challenge, approach, outcome | CaseStudies | `CaseStudies.astro` |
| One client's story, then more | Stories | `Stories.astro` |
| Guides, downloads, lead magnets | Resources | `Resources.astro` |
| "Which one are you?" cards | Pathways | `Pathways.astro` |
| Us against them, a comparison table | Comparison | `Comparison.astro` |
| Membership plans | Membership | `Membership.astro` |
| Bios and a press kit | MediaKit | `MediaKit.astro` |
| Offices, shops, parking | Locations | `Locations.astro` |
| The team, open roles | TeamGrid | `TeamGrid.astro` |
| Latest posts; entries of one type; one featured entry | Blog; Collection; ContentPost | the same names |
| Upcoming events; tabs by event type | EventsList; for the tabs, on the page at `/events` | `EventsList.astro`, `../EventTypeTabs.astro` |
| A live stream | The stream itself, at `/live` | `../LivePage.astro` |
| A search over the news | The news list, which has one | `../NewsSearch.astro` |
| A video; a PDF; a countdown | VideoEmbed; PdfEmbed; Countdown | the same names |
| A course list | Classroom | `Classroom.astro` |
| A course's page: what it covers, its lessons, a progress bar | The course itself, at `/courses/<course>`; Course, on another page | `Course.astro`, `../LessonList.astro` |
| A lesson: a video, notes, downloads, "next lesson" | The lesson itself, at `/courses/<course>/<lesson>`; Lesson, on another page | `Lesson.astro`, `../LessonDoor.astro`, `../LessonProgress.astro` |
| A conference's packages, program, speakers, sponsors | The event itself, at `/events/<slug>`; on a convention site, the eight Convention sections | `Convention*.astro`, `../convention/` |
| Signers by district; top recruiters; who decides | PetitionDistricts; PetitionRecruiters; PetitionOfficials | the same names |
| Where the money goes | Financials | `Financials.astro` |
| Raised toward a goal; amounts to give | Progress; QuickDonate | the same names |
| Posts to share | ShareKit | `ShareKit.astro` |
| A platform; candidates; votes; how to vote; a slate | PlatformPlanks; CandidateRoster; Scorecard; VoterTools; SampleBallot | the same names |
| Places organized; figures of a movement | Map; MovementMap, MovementTicker | the same names |
| A bar across the top of every page | TakeoverBanner, in the Top banner area | `TakeoverBanner.astro` |
| A contact form, any form; a newsletter sign-up; a poll | FormBlock; SignupCapture; PollBlock | BackGold's frame |
| A donate form, petition, event sign-up, calendar, "contact your legislator" | Donate, Petition, Event, Calendar, Advocacy | BackGold's frame |
| A shop | The store itself, at `/store`; a Store section on another page is BackGold's frame | `../store/` |
| Volunteer shifts | The shifts themselves, at `/volunteer` | `../volunteer/` |

- **Rows that are not typed in the section.** Booking's come from the
  organization's booking links, Membership's from its membership program,
  Classroom's from its courses, TeamGrid's from its team, events and posts
  from their own editors. If a section draws nothing, look there first: a
  list section with no rows draws nothing, heading or not.
- **Where the visitor goes to act.** Booking links to BackGold's booking
  page, Membership to its join page, QuickDonate to its donate page, a gated
  resource to a page with BackGold's sign-up. Follow those links as given.
- **Prices.** Services prices are the organization's words: draw them as
  typed. Booking and Membership prices are cents: use `formatPrice`, which
  never rounds. Never work out or invent one.
- **Around a petition.** Keep "Fewer than 10" and its fixed mark in
  `PetitionDistricts.astro`: never estimate the number or size its bar. Print
  recruiters' names as sent. In `PetitionOfficials.astro` keep each source
  link, and a shape and a word on each mark.
- **Movement map and ticker.** With an `embed` the frame draws the heading,
  the figures and the map's source itself: write none of them beside it.
- **Anchors.** `Band` writes a section's anchor id (`options.anchorId`) as its
  `id`, so keep `Band`. BackGold's frames drawn by `DefaultSection` have none.
- **Draws nothing, or not here.** Leaderboard and SocialFeed draw nothing,
  because BackGold sends no rows for them. The Convention sections draw on a
  convention site only. The starter has no open times for a Booking section,
  no page for Run for office or the privacy and SMS terms, and one layout of
  most types. Tell the person if the design needs one of these; do not fake
  it.

### Record pages the starter draws

These addresses need no page in BackGold; a page the organization publishes
at one of them is drawn instead. The guide, section 5, has each in full.

| Address | Components | Restyle |
| --- | --- | --- |
| `/events/<slug>` | `EventPage.astro` | `site.css` |
| `/events/<type>` | `EventTypePage.astro`, `EventTypeTabs.astro` | `events.css` |
| `/events.ics`, `/events/<slug>.ics` | none: calendar files | nothing |
| `/live` | `LivePage.astro` | `events.css` |
| `/events/<slug>` of an event with packages or sessions, and `/program` and `/register` under it; a convention site's `/`, `/packages`, `/program`, `/speakers`, `/sponsors`, `/register` | `convention/` | `convention.css`; the order in `ConventionPage.astro` |
| `/store`, `/store/<slug>`, `/store/departments/<slug>`, `/collections/<slug>` | `store/` | `store.css` |
| `/volunteer`, `/volunteer/<slug>` | `volunteer/` | `volunteer.css` |
| `/courses/<course>`, `/courses/<course>/<lesson>` | `sections/Course.astro`, `LessonPage.astro` | `courses.css` |
| `/bills`, `/bills/<slug>` | `BillsList.astro`, `BillPage.astro` | `site.css` |

- **Event types.** The organization's page at `/events` is drawn, its first
  EventsList narrowed to the type. Make that page in BackGold first; without
  it no type has an address.
- **The live stream.** The player and the chat are YouTube's frames. Watch
  Live joins the header's menu by itself while the stream is live, so leave
  room for it and do not type a link to `/live`.
- **A reader of your own** that draws a BackGold page's sections names the
  page in `page` and sets `noStore` from `conventionOn`, as
  `src/lib/routes/events.ts` does.
- **A read that is allowed to fail** goes in a route reader or the page's
  frontmatter and calls `doNotStore()` there, never in the layout or a
  component: a page's headers are sent before those run. In the catch-all,
  `readTabs` (the events page's tabs) and `storeCheckout` (the store's
  checkout) are the examples.
- **Conventions.** The registration, with its codes, add-ons and payment, is
  BackGold's frame; the sign-up before sales and buying a sponsorship are
  BackGold's too. On a convention site the header menu is the organization's:
  tell the person which pages to link.
- **The store.** Keep the `liveFigures` read, `noStore`, the contribution
  sentence and the `CartLine` shape. Never print a price or an availability
  from a catalog read, and never a count of what is left. The checkout is
  BackGold's; do not build one.
- **Volunteer shifts.** Never build a sign-up form. Do not print `signed_up`,
  `waitlisted` or `state` from the server: the page is stored, and
  `ShiftLive.astro` reads them in the browser.
- **Courses.** BackGold decides who may open a lesson and sends a locked one
  with no video or notes. Draw what arrives: never hide content with CSS,
  never decide access in a component, and keep locked lessons in the list as
  links. In `LessonProgress.astro` keep both forms, their hidden fields and
  the `data-` attributes. Link to a lesson with `lessonPath(answer)` or its
  row's `url`, never `lesson.url`, which is the video entry's own address.
- **Signing in.** Never write `/auth/…` or `/_backgold/…` in a component. Use
  `signInReady`, `signInHref`, `signOutHref` and `progressPath` from
  `src/lib/visitor.ts`: which routes work depends on where the site runs.

### Worked example: a services business

A design studio's one-page mock has six regions. The plan:

| Region in the mock | Section | What is content | What you write |
| --- | --- | --- | --- |
| Full-width photo, headline, "Book a call" | Hero | headline, subheadline, button, picture | `Hero.astro` restyled, headline over the picture |
| "What we do", four cards with prices | Services | each card's name, summary, price, term, list, button | `Services.astro`: four across, price first |
| "Recent work", a picture grid | Portfolio | each piece's title, client, year, pictures | `Portfolio.astro`: large pictures, words on focus and hover, and always shown on a phone |
| "Book a time", two meeting types | Booking | the heading and button words; the rows are the booking links | `Booking.astro`: two wide rows |
| "Good to know", an accordion | Faq | the questions and answers | CSS only |
| "Tell us about your project", a form | FormBlock | the heading; the form is built in BackGold | nothing but the space around the frame |

1. **In BackGold** (the person, or you if they ask): make the two booking
   links and the contact form, then the home page with the six sections in
   order, with the real words, prices and pictures. The Hero's button links
   to the booking page or to a page that holds the Booking section.
2. **Restyle Services.** The mock puts the price above the name and has no
   button on the last card. Change the order in the markup and leave the
   checks alone; the card without a button is a row with no link:

   ```astro
   <li class:list={['tile', 'service', s.featured && 'tile-featured']}>
     {s.price && <p class="price">{s.price}</p>}
     <Name class="item-title">{s.link ? <a href={s.link.href} rel={s.link.rel}>{s.name}</a> : s.name}</Name>
     {s.summary && <p>{s.summary}</p>}
     {s.button && <p class="actions"><a class="button" href={s.button.href} rel={s.button.rel}>{s.button.label}</a></p>}
   </li>
   ```

   ```css
   .services .grid { grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr)); }
   .service { border: 0; border-top: 2px solid var(--ink); border-radius: 0; }
   ```

   This version no longer draws `term`, `includes` or the featured label. If
   the organization fills those in, they vanish, so keep them in the markup
   unless the person agrees to drop them, and say so in the file's comment.
3. **Do not type "From $1,200" because the mock says it.** It is the row's
   `price`. Do not build the mock's date picker: `Booking.astro` links to the
   page that has the real times. Do not build the mock's form fields: place
   the FormBlock and leave its frame alone.
4. **Check it** with one service and with nine, a piece of work with no
   picture, no booking links (the section disappears), a long answer, and
   the page in BackGold's editor beside the live one.

### Worked example: a business that teaches a course

A pottery studio's mock has a landing page, a course page with a "Watch the
first lesson free" button, and a lesson page with a video and a list of
lessons beside it. The other lessons are for paying members.

| Region in the mock | In BackGold | What you write |
| --- | --- | --- |
| Landing page: headline, picture, button | A page with a Hero; the button links to the course | `Hero.astro` restyled |
| "What you will learn", "Questions" | Issues and Faq on the same page | CSS |
| The course page: picture, summary, numbered lessons with lengths | The course: its title, summary, picture and body | `Course.astro` and `LessonList.astro` restyled, in `courses.css` |
| "Watch the first lesson free" | Lesson 1's access is anyone | Nothing: signed out, the course's button is "Start" and opens lesson 1 |
| A padlock on lessons 2 to 6 | The course's access is members | The mark in `LessonList.astro` |
| The lesson page: video, notes, worksheet, next | The lesson: its video, body and materials | `Lesson.astro` restyled |
| "Join for $29 a month" on a locked lesson | A page at `/join` with a Membership section | `LessonDoor.astro` restyled; the price is on the page it links to |

1. **In BackGold** (the person, or you if they ask): the membership program,
   the course and its lessons in order, who may open the course and lesson 1,
   the landing page, and the page at `/join`. Without that page published the
   members door has no button.
2. **Draw the padlock** where the row already knows. Keep the words: a mark
   alone tells a screen reader nothing. In `LessonList.astro`, add
   `locked: lesson.locked` to each row, then:

   ```astro
   <span class="lesson-number" aria-hidden="true">{row.finished ? '✓' : row.locked ? '🔒' : row.number}</span>
   ```
3. **Leave the price out of the door.** The mock's "$29 a month" is the
   membership program's price. It is drawn by the Membership section from
   BackGold, and paid on BackGold's join page. Do not type it in the door and
   do not build a checkout.
4. **Check it** signed out: lesson 1 plays, lesson 2 shows the door and no
   video in the page's source, the door's button opens `/join`. Check a
   course with no lessons and a lesson with no video or notes. Signing in
   comes back to the site's own domain, so check progress there after the
   promote: sign in as a member, stop a video partway and reload, finish a
   lesson, see it on the course page, sign out.

## Finished-site checklist

The full list is in the guide, section 12. The lines that decide it:

- [ ] Every page in the design is a page in BackGold, made of sections. No
      page copy in `src/pages/`.
- [ ] No typed-in content or fallback words in any component.
- [ ] Menus, the three areas and the disclaimer are drawn from BackGold.
- [ ] BackGold's frames are placed with `<Embed>` and not imitated, and
      checkout, booking and joining are links to BackGold.
- [ ] Each kind of record the organization has (events, a convention, the
      store, shifts, courses, bills) has been opened at its own address.
- [ ] Brand colors come from the custom properties; every band is readable.
- [ ] Emptying an optional field breaks nothing.
- [ ] `/preview` draws drafts with the live route's components, carries the
      section markers, and may be framed.
- [ ] Each kind of page has had its preview in BackGold's editor compared
      with its live page.
- [ ] `npm run check` passes and the deploy prints no unexplained warning.
- [ ] No token, key or `.dev.vars` in the repository.
- [ ] The domain is connected and verified, and the person said yes to the
      promote.

## When something fails

- **A `backgold` command fails.** Read the whole message: it carries
  BackGold's reason and usually a code in parentheses. Exit code 2 is usage
  or a limit; 3 is the token, or custom sites being off for the
  organization. Look the message up in the guide, section 13. Do not retry
  a refused request in a loop, and never work around a refusal with
  `--token` or `--api`.
- **`warning: the deploy token goes to …`.** Stop. `backgold.json` names an
  api that is not BackGold's. Tell the person before running anything else.
- **The build fails.** Run `npm run build` and `npm run check` and fix the
  first error.
- **A page looks wrong on the deploy and right locally.** Guide, section 4,
  "What BackGold hosting changes": cookies, bindings, the paths BackGold
  keeps. A link to `/auth/` typed by hand is the 404 there.
- **The editor's preview is wrong.** Guide, section 7.
- **A client method or a prop does not behave as you expect.** Read its
  source and README in `node_modules/@backgold/…` for the version this
  project has. Do not guess from another framework's conventions.
- **You need something the packages do not do.** Say so. Do not patch
  `node_modules`, and do not fake it with hard-coded content.
