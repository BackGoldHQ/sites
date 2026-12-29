// What a template is to the kit: its manifest (template.json), the component
// that draws each section type and layout, the entry and list layouts, and
// its own two faces. A template's src/template.ts exports one, built from the
// kit's registries with its own layouts added:
//
//   import { siteTemplateManifestSchema } from '@backgold/template-kit/contract/site-templates'
//   import { defineTemplate, kitEntries, kitSections } from '@backgold/template-kit/template'
//   import manifest from '../template.json'
//   import HeroPortrait from './components/sections/Hero/portrait.astro'
//   import './styles/template.css'
//
//   export default defineTemplate({
//     manifest: siteTemplateManifestSchema.parse(manifest),
//     sections: { ...kitSections, 'Hero:portrait': HeroPortrait },
//     entries: kitEntries,
//     fonts: { heading: 'Oswald:wght@500;700', body: 'Public+Sans:wght@400;700' },
//   })
//
// The template's astro.config.mjs names that file to the kit's integration
// (`templateKit({ template: './src/template.ts' })`), whose routes import it
// as `virtual:backgold-template` and pass it to the Site layout and to
// everything that draws a section or an entry.

import type { SiteTemplateManifest } from '#contract/site-templates'
import type { AstroComponentFactory } from 'astro/runtime/server/index.js'
import { entries } from './components/entries'
import { sections } from './components/sections'
import type { FrameColorsAdjust } from './lib/brand'

export type AstroComponent = AstroComponentFactory

export interface TemplateConfig {
  /** The template's template.json. */
  manifest: SiteTemplateManifest
  /**
   * The component for each section type ('<Type>') and layout
   * ('<Type>:<layout>'), as `<Section components>` looks them up
   * (src/components/sections/index.ts).
   */
  sections: Record<string, AstroComponent>
  /**
   * The entry and list layouts, as '<type>:<layout>', with the lesson
   * (`course:lesson`), the volunteer pages (`volunteer:list`,
   * `volunteer:detail`) and the bill pages (`bills:list`, `bills:detail`)
   * under those names (src/components/entries/index.ts).
   */
  entries: Record<string, AstroComponent>
  /**
   * The template's own faces, as Google Fonts family specs
   * (`Family+Name:axes@values`): what the site draws in when its theme in
   * BackGold names none (src/lib/fonts.ts).
   */
  fonts: { heading: string; body: string }
  /**
   * The set a site whose appearance is `auto` opens in: `light` (the default)
   * follows the visitor's system; `dark` opens dark whatever the system says
   * (src/lib/brand.ts brandCss). Either way the header's switch still
   * changes it, and a site pinned `light` or `dark` in BackGold keeps its pin.
   */
  defaultAppearance?: 'light' | 'dark'
  /**
   * The face BackGold's module frames draw in (the embed look's `font`, one
   * of `public-sans`, `inter`, `system-sans`, `system-serif`,
   * `ubuntu-sans-mono`, `jetbrains-mono`: the api's EMBED_LOOK_FONTS). Left
   * out, or not one of those, the frames draw in Public Sans
   * (sections/modules/ModuleFrame.astro).
   */
  frameFont?: string
  /**
   * The corner radius BackGold's module frames draw with, in whole pixels
   * from 0 to 40 (the embed look's `radius`), and a module drawn in the page
   * with them. Left out, or outside that, 12 (lib/module.ts).
   */
  frameRadius?: number
  /**
   * The template's change to the colours BackGold's module frames are sent
   * (the embed look's `look` and `look_dark`), given each band's colours and
   * the scheme: a template whose cards sit on the band's surface makes the
   * frame's field edges its own ink, say. A colour it returns that is not
   * `#rrggbb` keeps the band's. Left out, the frames get the band's colours
   * as brand.ts derives them (sections/modules/ModuleFrame.astro). A module
   * drawn in the page takes the same colours (sections/modules/Module.astro).
   */
  frameColors?: FrameColorsAdjust
  /**
   * Whether the template serves its own stylesheet for BackGold's module
   * frames at `/_backgold/frame.css` on the site's origin: the frames are
   * then asked to load it (the embed look's `skin`, the site's https
   * origin), and draw in the template's shapes and faces over the look's
   * colours. A page that holds a module with no frame links the same file,
   * as `/_backgold/frame.css?page`, which may leave out the @font-face rules
   * a frame needs (sections/modules/ModuleRuntime.astro). Left out, the
   * modules draw in BackGold's own shapes in the look
   * (sections/modules/ModuleFrame.astro).
   */
  frameSkin?: boolean
  /**
   * The component that draws one event's page at /events/<slug>, given
   * `{ event }` (an EventDetail, lib/events.ts). Left out, the kit's
   * (components/EventPage.astro).
   */
  eventPage?: AstroComponent
  /**
   * The component that draws a convention's page at /events/<slug> (an event
   * whose convention read has a package or a published session,
   * lib/convention.ts), and a convention site's home at `/`, given
   * `{ event, convention, paths }` (an EventDetail, the read's
   * EventConvention, and the ConventionPaths its sections link to: left out
   * on /events/<slug>, SITE_PATHS on a convention site's home), and on a
   * convention site's home before sales `signup`, the organization's email
   * sign-up section to draw as the page's call (null when it has none). Left
   * out, the kit's (components/convention/ConventionPage.astro).
   */
  conventionPage?: AstroComponent
  /**
   * Two sections drawn side by side when they follow one another on a page
   * on the same band, each pair as the keys of `sections` ('<Type>' or
   * '<Type>:<layout>'): one band holds both, the first the wider, stacked on
   * a narrow screen, and either alone takes the band's width
   * (components/PageSections.astro). Left out, every section has its own band.
   */
  sectionPairs?: ReadonlyArray<readonly [string, string]>
  /** The component that draws the 404 page's content. Left out, the kit's (components/NotFound.astro), which a convention site always draws (components/not-found.ts). */
  notFound?: AstroComponent
  /**
   * The component that draws the /live page's content (the organization's
   * YouTube stream: live, upcoming, or off the air), given LivePageProps
   * (lib/stream.ts) under the site's header and footer. Left out, the kit's
   * (components/live/LivePage.astro).
   */
  livePage?: AstroComponent
  /**
   * The component that draws the footer's closing call on its `closing`
   * layout, given `{ call }` (a ClosingCall, lib/chrome.ts): a template's
   * own closing line over the columns. Left out, the kit's
   * (components/chrome/ClosingCall.astro).
   */
  closingCall?: AstroComponent
  /**
   * The component that draws the brand at the header's left, given
   * `{ name, logoUrl, showName }` as the kit's Brand is (components/chrome/Brand.astro):
   * a template that sets the name in type beside the organization's mark
   * where a wide logo would read too small. The footer keeps the kit's Brand.
   * Left out, the kit's.
   */
  headerBrand?: AstroComponent
  /**
   * Links a template adds to its menus for routes it draws itself (an
   * archive at `/archive`), which no menu link in BackGold can name
   * (layouts/Site.astro). `menu` 'header' (the default): at the top level,
   * last unless `position` is `first`, and first inside the group `group`
   * names (by its label) too, in the bar and the phone sheet alike. 'footer':
   * first inside that group when the footer has it, else at the top level.
   * Current on `href` and on each address in `also`: exactly (`match`
   * 'exact', the default) or there and under it ('prefix'). Left out,
   * nothing changes.
   */
  menuLinks?: Array<{
    label: string
    href: string
    menu?: 'header' | 'footer'
    group?: string
    position?: 'first' | 'last'
    match?: 'exact' | 'prefix'
    also?: string[]
  }>
  /**
   * What the phone's menu sheet carries besides the menu, the header button
   * and the legal line: `socials` draws the site's social links, as the
   * footer draws them, after the button (and the account links) and before
   * the legal line (layouts/Site.astro). Left out, the sheet carries none.
   */
  menuSheet?: { socials?: boolean }
  /**
   * Where the news list draws its search box: at the end of the filter row,
   * beside the chips (`filter`, board A4, the default), or beside the list's
   * head, on its subhead's line (`head`, board C10); on a narrow screen it
   * wraps to the end of its own line (src/components/entries/ListFrame.astro).
   */
  newsSearch?: 'filter' | 'head'
  /**
   * Whether the header offers visitors Sign in (board D1), on a first-party
   * site: a template whose pages hold what the organization keeps for people
   * it knows (the academy's lessons) sets it. Left out, the header has no
   * Sign in; a visitor already signed in (through a lesson's door) still sees
   * their name and Sign out on every template (src/components/chrome/VisitorAccount.astro).
   */
  visitorSignIn?: boolean
}

/** Every section type and layout the kit draws. */
export const kitSections: Record<string, AstroComponent> = sections

/** Every entry and list layout the kit draws. */
export const kitEntries: Record<string, AstroComponent> = entries

/** A template's configuration, typed. */
export const defineTemplate = (config: TemplateConfig): TemplateConfig => config

declare global {
  namespace App {
    interface Locals {
      /** The template drawing this request; the routes (and PageSections) set it for LeadingHero and ModuleFrame. */
      template?: TemplateConfig
    }
  }
}
