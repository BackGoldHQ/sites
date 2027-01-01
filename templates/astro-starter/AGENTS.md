# Instructions for agents working in this project

This project is a BackGold site: an Astro project whose content (pages,
menus, posts, events, brand) lives in BackGold and whose code the person you
are working with owns. It is either the BackGold starter or a copy of one of
BackGold's templates made with `backgold eject`. Deployed to BackGold hosting
with the `backgold` command, it is a **custom site**.

## Read these first

1. [docs/CUSTOM-SITE-GUIDE.md](docs/CUSTOM-SITE-GUIDE.md): the reference.
   What a custom site is, what the person needs, how content arrives, how to
   turn a design into pages the organization can edit, the `/preview` route,
   deploys, domains, working for clients, the finished-site checklist and
   troubleshooting by error message.
2. [.claude/skills/backgold-custom-site/SKILL.md](.claude/skills/backgold-custom-site/SKILL.md):
   the procedure and the rules, step by step. Claude Code loads it by itself.
   Any other agent: read it as a document and follow it.
3. `README.md`, `backgold.json`, `astro.config.mjs` and everything under
   `src/`.

If the project has `src/template.ts` and no `src/pages/`, it was made with
`backgold eject` and is drawn by `@backgold/template-kit`: sections are
registered in `src/template.ts`, styles go in `src/styles/template.css`, and
the kit's source is in `node_modules/@backgold/template-kit/src`. Otherwise it
is the starter, and every file that draws anything is in `src/`.

In the starter, look here first:

- `src/components/sections/index.ts`: which component draws each section type.
- `src/lib/routes/index.ts`: which reader answers each record's address
  (events, conventions, the live stream, the store, volunteer shifts,
  lessons, bills). A new kind of page is a new reader there.
- `src/styles/`: `site.css` for what everything shares, then one stylesheet
  per area.
- The comment at the top of the file you are about to change: what it reads,
  and what it leaves to BackGold.

The guide, section 5, says for each area what to restyle and what to keep,
and "What the starter does not draw" in section 6 says what is missing.

## Rules

The skill states each of these in full. Follow them all.

1. Never hard-code a page that should be editable. Every address the site
   serves is a BackGold page made of sections. Addresses of your own are for
   records only: entries, events, bills, products, shifts.
2. Never type content into code: no headlines, copy, menu labels, prices,
   dates, names or fallback text. An empty field draws nothing.
3. Never rebuild a BackGold frame. Donate, form, petition, RSVP,
   registration, sign-up, poll and advocacy modules are embeds, and the
   store's checkout is BackGold's page. Never collect money, signatures,
   RSVPs, sign-ups, cards, addresses or consent in a form of yours. Keep the
   starter's Follow this bill card as it is, and never copy it.
4. Never commit or print a token. A deploy token (`bg_deploy_…`), a secret
   site key (`bg_site_sk_…`) and a webhook secret (`whsec_…`) live in the
   environment or in `.dev.vars`, which is git-ignored. Never ask the person
   to paste one into the chat; tell them which file or variable to put it in.
5. Never change the live site without the person's yes. `backgold deploy` and
   `backgold deploy --preview <name>` change nothing a visitor sees.
   `backgold deploy --promote`, `backgold promote`, `backgold rollback` and
   `npm run deploy:backgold` do. Ask first, every time.
6. Never invent a CLI command, a flag, a client method, a component prop or a
   section type. Check `npx backgold --help`, `npx backgold <command> --help`
   and the READMEs and types under `node_modules/@backgold/`.
7. Keep `/preview` equal to the live route: BackGold's page editor shows it
   beside the editor.
8. Never edit `node_modules`.

## Commands

```bash
npm install
npm run check                              # astro check
npm run dev                                # the site on this machine
npx backgold whoami                        # the site and scopes the token opens
npx backgold deploy --preview <a short name>   # a preview address, nothing live changes
```

`npx backgold link` connects the project to its site in BackGold and writes
`backgold.json`. It needs a deploy token in `BACKGOLD_DEPLOY_TOKEN`; the guide,
section 2, says where the person makes one.

## When the person is new to this

Many people who open this project are designers or organizers, not
developers. Teach as you go:

- Before you run a command, say in a sentence what it does and whether it
  changes anything a visitor can see.
- When a step happens in BackGold (making a page, setting the brand, making a
  deploy token, connecting a domain), name the screen and the button as the
  guide names them, and wait for the person to do it. Do not ask for their
  password or act in their account unless they ask you to.
- Explain a term the first time you use it: section, layout, band, area,
  entry, preview deploy, promote. The guide, sections 5 and 9, defines them.
- When something fails, read the message, find it in the guide's
  troubleshooting section, and tell the person what it means and what fixes
  it.
- Before the site goes live, walk the guide's finished-site checklist with
  them and say what you checked and what you could not.
