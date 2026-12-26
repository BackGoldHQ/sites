// The business template, as the kit (@backgold/template-kit) draws it: its
// manifest, the kit's sections with its own Hero · split (the counter hero,
// a sign headline beside a photograph or over the tag drawn large), Hero ·
// tag (the photograph in a hanging tag) and Hero · shop_front (the photograph
// in a shop window under an awning), the kit's entry layouts with its own
// post list, its faces, and BackGold's frames in the look (the colors they
// are sent, src/lib/frame-colors.ts, and the stylesheet they load,
// src/styles/frame.css). The look itself is src/styles/template.css.
// astro.config.mjs names this file to the kit's integration, whose routes
// draw every page with it.
//
// The faces, from Google Fonts: Bricolage Grotesque for display (the sign,
// headings, the wordmark) and Inter for text.

import { siteTemplateManifestSchema } from '@backgold/template-kit/contract/site-templates'
import { defineTemplate, kitEntries, kitSections } from '@backgold/template-kit/template'
import manifest from '../template.json'
import PostList from './components/entries/post/list.astro'
import HeroCounter from './components/sections/Hero/counter.astro'
import HeroShopFront from './components/sections/Hero/shop_front.astro'
import HeroTag from './components/sections/Hero/tag.astro'
import { frameColors } from './lib/frame-colors.ts'
import './styles/template.css'

export default defineTemplate({
  manifest: siteTemplateManifestSchema.parse(manifest),
  sections: { ...kitSections, 'Hero:split': HeroCounter, 'Hero:tag': HeroTag, 'Hero:shop_front': HeroShopFront },
  entries: { ...kitEntries, 'post:list': PostList },
  newsSearch: 'head',
  fonts: {
    heading: 'Bricolage+Grotesque:opsz,wght@12..96,500..800',
    body: 'Inter:ital,wght@0,400..700;1,400',
  },
  frameFont: 'inter',
  frameRadius: 10,
  frameColors,
  frameSkin: true,
})
