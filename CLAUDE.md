# BackGold sites — agent rules

This repository (github.com/BackGoldHQ/sites, public) holds the two npm
packages a BackGold site is built on, the public starter and the party
template. It follows the house rules of the BackGold platform repository
(github.com/BackGoldHQ/backgold, private): its `CLAUDE.md` and
`docs/contributing-with-agents.md`. Read both before landing code here when
you can reach them; the rules that apply here are below.

For how a client site is built, on either path (a client's own repository
from the public starter, or a site on the party template), read
[docs/CLIENT-SITES.md](docs/CLIENT-SITES.md).

## Layout

| Path | What it is |
| --- | --- |
| `packages/content-client` | `@backgold/content` (npm): the Content API client and the `backgold-content` command. |
| `packages/astro-backgold` | `@backgold/astro` (npm): the Astro plumbing and components. Depends on `@backgold/content`. |
| `packages/cli` | `@backgold/cli` (npm): the `backgold` command, which deploys a built site to BackGold hosting. |
| `packages/template-kit` | `@backgold/template-kit` (npm, shipped as source): the sections and their layouts, the entry layouts, the chrome, `lib/`, the styles, the Site layout and the routes every template draws, and the contract slice it and the templates import (`@backgold/template-kit/contract/*`, bundled into its `dist/` by `build`). A template is its `template.json`, `src/template.ts`, `src/styles/template.css` and its own layouts. |
| `packages/templates` | `@backgold/templates` (npm): every template's source and `templates.json` (the keys, the exact `@backgold/*` versions, the commit), written by its `build`; what `backgold eject` scaffolds a project from. Its `build` also copies the starter's `AGENTS.md`, `CLAUDE.md`, guide and skill into each template's copy, so an ejected project carries them. Its `lint` checks every template installs outside the workspace and the starter has those four files. |
| `templates/astro-starter` | The public starter (`backgold-starter`), mirrored to github.com/BackGoldHQ/backgold-starter by `scripts/sync-starter.sh`. Its README, `AGENTS.md` and `CLAUDE.md` (what the reader's own agent reads first; they are the starter's, not rules for work in this repository), `docs/CUSTOM-SITE-GUIDE.md` (building a custom site on BackGold hosting from a design) and `.claude/skills/backgold-custom-site/SKILL.md` (the same, as instructions for the reader's own agent) are public text for outside users: no client names, no internal hosts, and every command in them exists in `packages/`. |
| `templates/party` | The party template (`backgold-template-party`, on the kit), deployed as the Worker `template-party`. Its `template.json` is its manifest. |
| `vendor/backgold-contract` | The Content API contract snapshot (`@backgold/contract`, private, never published). Generated; never edited. |
| `scripts/` | `starter-e2e.mjs` (the end-to-end check), `check-manifests.mjs` (every `template.json` against the contract's schema), `contract-pull.mjs` (refreshes `vendor/`), `check-packed-imports.mjs` (the publish workflow's check that a packed package imports only names npm's copies of its `@backgold` dependencies export), `sync-starter.sh` (the starter mirror, run only by CI). |
| `skills/` | Agent skills for people building on BackGold. `convert-site-to-backgold` takes an existing custom-built site onto the starter and BackGold hosting: its `SKILL.md`, references, a survey script and starter assets (a content plan to fill in, the deploy workflow, a `template.json`, a `Faq` section), with a test case under `evals/`. |
| `docs/` | `CLIENT-SITES.md`, the build-out guide; `HEADLESS-CONTENT-API.md`, the Content API developer guide the `@backgold/content` README links to. |

The templates depend on the packages as `workspace:^`. Keep it that way:
the template deploys build from this workspace, the starter sync writes
published `^<version>` ranges into the public copy, and `backgold eject`
writes the exact versions `@backgold/templates`' `templates.json` names. A
template names only the four published packages (`@backgold/astro`,
`@backgold/content`, `@backgold/template-kit`, `@backgold/cli`), never
`@backgold/contract`: it imports the contract through the kit.

## Lint and test before every push

Build `@backgold/content`, then `@backgold/astro`, then
`@backgold/template-kit`, first: the astro package reads the client's
`dist/`, the kit reads both, and the templates read all three.

```bash
pnpm install --frozen-lockfile
pnpm --filter @backgold/content build
pnpm --filter @backgold/astro build
pnpm --filter @backgold/template-kit build
pnpm -r lint     # tsc --noEmit in the packages; astro check + tsc in the kit; the templates' install check
pnpm -r test     # node:test (content), vitest (astro)
```

`pnpm -r lint` skips the templates: they have no `lint` script. For a
template you touched, also run its type check and the end-to-end check:

| Changed | Run |
| --- | --- |
| `packages/content-client` | `pnpm --filter @backgold/content lint`, `build`, `test` |
| `packages/cli` | `pnpm --filter @backgold/cli lint`, `build`, `test`, `node scripts/cli-e2e.mjs` |
| `packages/astro-backgold` | `pnpm --filter @backgold/astro lint`, `build`, `test` |
| `packages/template-kit` | `pnpm --filter @backgold/template-kit build`, `lint` (astro check + tsc), then every template's e2e below: the kit draws them all |
| `packages/templates`, or a template's `package.json` or imports | `pnpm --filter @backgold/templates lint`; for an ejected copy, `node scripts/starter-e2e.mjs --template <its path>` |
| `templates/astro-starter` | `pnpm --filter backgold-starter exec astro check`, `node scripts/starter-e2e.mjs` |
| `templates/party` | `pnpm --filter backgold-template-party exec astro check`, `node scripts/starter-e2e.mjs --template party` |
| `templates/*/template.json` | `node scripts/check-manifests.mjs` |

**The e2e needs Chrome.** `--template party` and `--lighthouse` run in the
Chrome or Chromium at `CHROME_BIN`.

## Rules

- **Pull requests via `gh pr create` against `main`.** Never push to
  `main`, never stack PRs, squash-merge once the required check `gate`
  (`CI Passed`) is green. Open a draft (`--draft`) while work is still
  landing; CI (`.github/workflows/ci.yml`) runs nothing on a draft, and
  `gh pr ready <n>` starts the run. The runners are the owner's own machines,
  shared with the platform, so never push a branch lint would have failed.
  `.gitlab-ci.yml` is the retired GitLab pipeline; nothing runs it.
- **No AI attribution** anywhere: no `Co-Authored-By`, no "Generated with".
- **Product, pricing and taxonomy decisions belong to JHL.** Put the question
  under `Decisions needed` in the PR description. Do not widen scope.
- **A comment describes what the code does now.** No narration of removed or
  moved code.
- **The contract is a snapshot. Never edit `vendor/`.** Change the contract
  in the platform repository; once that merges, pull it here from a platform
  checkout of `main` with its dependencies installed, and commit the result:
  `node scripts/contract-pull.mjs <platform checkout>`. Pull when a package
  or template needs a contract change (a response field, a section type, the
  manifest schema). `vendor/backgold-contract/CONTRACT.json` names the
  platform commit it came from.
- **A `template.json` change needs the platform's copy refreshed.** The
  platform keeps `packages/shared/site-templates/<key>.template.json`; after
  the change merges here, copy the file there and run
  `pnpm --filter @givegold/shared templates:build` in a platform PR. Until
  then the platform's `templates-drift` job is yellow. Say so in the PR.
- **A push to `main` deploys each changed template to staging**
  (`.github/workflows/deploy-staging.yml`, one job per template the push
  touched, or that `packages/`, `vendor/`, `pnpm-lock.yaml` or the workflow
  file did). Production is the Release workflow (`release.yml`), run by hand
  on `main`; it deploys every template. Never merge something you would not
  put on staging.
- **A push to `main` syncs the public starter** (`sync-starter.yml`, when it
  touches `templates/astro-starter/`, a package's `package.json` or
  `scripts/sync-starter.sh`). Never push to the public repository by hand.
- **npm publishing is a release step**, run by a person on `main`
  (`publish.yml`, Actions → Publish to npm, one package per run: `content`,
  `astro`, `cli`, `template-kit` or `templates`) after a
  version bump merges. `templates` goes last, from the same commit as the
  versions its `templates.json` pins; its pack refuses a pin npm lacks. Never run `npm publish`, and never commit an `.npmrc`.
  Nothing in this repository waits on a publish.
- **Never commit a key or a secret.** `bg_site_sk_…` and `whsec_…` values go
  in a git-ignored `.dev.vars`; this repository is public.
- **Never run a deploy, publish or sync workflow by hand** unless a person
  asked for it by name.
