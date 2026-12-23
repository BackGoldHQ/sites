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
   route. Do not add a file under `src/pages/` that holds page copy. Routes
   of your own are for records only: entries, events, bills, products.
2. **Never type content into code.** No headlines, body copy, menu labels,
   prices, plan names, dates, names, phone numbers, addresses, social links
   or fallback text. Read them from the section, the menu, the entry, the
   site. An empty field draws nothing. The disclaimer ("Paid for by …")
   comes from `<Disclaimer>` and stays on every page, in the server's HTML.
3. **Never rebuild a BackGold frame.** Donate, form, petition, RSVP,
   sign-up, poll, store checkout and advocacy modules are embeds, placed
   with `<Embed>` from `@backgold/astro/components`. Style around the frame.
   Never collect money, signatures, sign-ups or consent in a form of yours.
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

Use the table in the guide, section 6. For each region name one of: a
section type (and a layout, if the design has more than one shape of that
type), a menu, an area (`top_banner`, `sidebar`, `above_footer`), the brand
or theme, an entry type, a record (event, bill, product), a BackGold frame,
or decoration that is CSS only.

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
  registered as `'<Type>:<layout>'`. Types you do not list draw through the
  package's `DefaultSection`; make sure that still looks acceptable.
- Chrome: `src/layouts/Site.astro`. Keep `<Seo>`, `<Menu>`, `<MenuButton>`
  with `page`, the three `<Area>`s, `<Disclaimer>` and `<Analytics />`.
- Pages: `src/pages/[...path].astro` draws what `resolveRoute` says the
  address is. Change how a kind is drawn; do not add addresses with copy.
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
- a section type you wrote no component for;
- an entry list, an entry, an event's page, the 404.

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

## Finished-site checklist

The full list is in the guide, section 12. The lines that decide it:

- [ ] Every page in the design is a page in BackGold, made of sections. No
      page copy in `src/pages/`.
- [ ] No typed-in content or fallback words in any component.
- [ ] Menus, the three areas and the disclaimer are drawn from BackGold.
- [ ] BackGold's frames are placed with `<Embed>` and not imitated.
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
  keeps, the `/auth/` routes.
- **The editor's preview is wrong.** Guide, section 7.
- **A client method or a prop does not behave as you expect.** Read its
  source and README in `node_modules/@backgold/…` for the version this
  project has. Do not guess from another framework's conventions.
- **You need something the packages do not do.** Say so. Do not patch
  `node_modules`, and do not fake it with hard-coded content.
