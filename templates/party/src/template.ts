// The party template, as the kit (@backgold/template-kit) draws it: its
// manifest, the kit's sections and entry layouts with two Hero layouts of its
// own added (Hero · colonnade, which its starter Home opens with, and Hero ·
// two_inks), and its own faces, Fraunces for headings and Public Sans for
// text, from Google Fonts. astro.config.mjs names this file to the kit's
// integration, whose routes draw every page with it.

import { siteTemplateManifestSchema } from '@backgold/template-kit/contract/site-templates'
import { defineTemplate, kitEntries, kitSections } from '@backgold/template-kit/template'
import manifest from '../template.json'
import HeroColonnade from './components/sections/Hero/colonnade.astro'
import HeroTwoInks from './components/sections/Hero/two_inks.astro'
import './styles/template.css'

export default defineTemplate({
  manifest: siteTemplateManifestSchema.parse(manifest),
  sections: { ...kitSections, 'Hero:colonnade': HeroColonnade, 'Hero:two_inks': HeroTwoInks },
  entries: kitEntries,
  fonts: {
    heading: 'Fraunces:ital,opsz,wght@0,9..144,500;0,9..144,600;0,9..144,800;1,9..144,500',
    body: 'Public+Sans:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400',
  },
})
