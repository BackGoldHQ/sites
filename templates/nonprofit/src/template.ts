// The nonprofit template, as the kit (@backgold/template-kit) draws it: its
// manifest, the kit's sections with its own (Services · programs, the layout
// it proposes; EventsList · shifts, with seat dots and weeks; Issues · cards
// and Pathways · doors with the row's icon as a doodle; Petition · none with
// the petition's text beside the sheet when BackGold sends it; Hero · split with its
// kicker, and Hero · printed and Hero · cut_paper, its two further heroes
// (src/styles/heroes.css); TeamGrid · grid as cards with open roles as invitations; Stories ·
// spotlight with its soft field and wide rows; FormBlock · wide with an intro
// column), the kit's entry layouts with its own post list and post (boards
// N8 and N9, the search beside the list's head) and its own volunteer list
// (/volunteer, its shifts look; a shift's page is the kit's, on its
// hand-cut card), its faces and its
// light-first look, and BackGold's frames in it (the colours they are sent,
// src/lib/frame-colors.ts, and the stylesheet they load, src/styles/frame.css).
// The hand-drawn look itself is src/styles/template.css; the doodle sprite
// and the marked word are src/middleware.ts's. astro.config.mjs names this
// file to the kit's integration, whose routes draw every page with it.
//
// The faces, from Google Fonts: Shantell Sans for display (headlines,
// numerals, stickers, the wordmark; variable, weight 300 to 800, with its
// italic and its Informal and Bounce axes, which template.css sets per use)
// and Nunito for text (400, 600, 700, 800 and the italic 400).

import { siteTemplateManifestSchema } from '@backgold/template-kit/contract/site-templates'
import { defineTemplate, kitEntries, kitSections } from '@backgold/template-kit/template'
import manifest from '../template.json'
import { frameColors } from './lib/frame-colors.ts'
import PostArticle from './components/entries/post/article.astro'
import PostList from './components/entries/post/list.astro'
import VolunteerList from './components/volunteer/list.astro'
import EventsListShifts from './components/sections/EventsList/shifts.astro'
import FormBlockWide from './components/sections/FormBlock/wide.astro'
import HeroCutPaper from './components/sections/Hero/cut_paper.astro'
import HeroOverlap from './components/sections/Hero/overlap.astro'
import HeroPrinted from './components/sections/Hero/printed.astro'
import HeroSplit from './components/sections/Hero/split.astro'
import IssuesCards from './components/sections/Issues/cards.astro'
import PetitionWords from './components/sections/Petition/words.astro'
import PathwaysDoors from './components/sections/Pathways/doors.astro'
import ServicesPrograms from './components/sections/Services/programs.astro'
import StoriesSpotlight from './components/sections/Stories/spotlight.astro'
import TeamGridGrid from './components/sections/TeamGrid/grid.astro'
import './styles/template.css'
import './styles/heroes.css'

export default defineTemplate({
  manifest: siteTemplateManifestSchema.parse(manifest),
  sections: {
    ...kitSections,
    Issues: IssuesCards,
    'Issues:cards': IssuesCards,
    Pathways: PathwaysDoors,
    'Pathways:doors': PathwaysDoors,
    'Services:programs': ServicesPrograms,
    'EventsList:shifts': EventsListShifts,
    'FormBlock:wide': FormBlockWide,
    'Hero:split': HeroSplit,
    'Hero:overlap': HeroOverlap,
    'Hero:printed': HeroPrinted,
    'Hero:cut_paper': HeroCutPaper,
    Petition: PetitionWords,
    'Petition:none': PetitionWords,
    Stories: StoriesSpotlight,
    'Stories:spotlight': StoriesSpotlight,
    TeamGrid: TeamGridGrid,
    'TeamGrid:grid': TeamGridGrid,
  },
  entries: { ...kitEntries, 'post:article': PostArticle, 'post:list': PostList, 'volunteer:list': VolunteerList },
  newsSearch: 'head',
  fonts: {
    heading: 'Shantell+Sans:ital,wght,BNCE,INFM@0,300..800,-100..100,0..100;1,300..800,-100..100,0..100',
    body: 'Nunito:ital,wght@0,400;0,600;0,700;0,800;1,400',
  },
  defaultAppearance: 'light',
  frameColors,
  frameSkin: true,
})
