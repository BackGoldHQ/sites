// A section whose point is its rows draws nothing without them, its heading
// written or not; one with a call, a lead or words of its own still draws.
import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import type { Section } from '@backgold/content'
import { beforeAll, describe, expect, it } from 'vitest'
import { sections } from '../src/components/sections'

let container: AstroContainer
beforeAll(async () => {
  container = await AstroContainer.create()
})

const COPY = { kicker: 'Kicker', heading: 'Heading', body: 'Body.' }

const section = (type: string, over: Partial<Section> = {}): Section => ({
  id: `${type}-1`,
  type,
  band: 'plain',
  bleed: 'full',
  variant: null,
  copy: COPY,
  media: {},
  links: [],
  ...over,
})

/** The section's markup, without the module script Astro links for a component that has one. */
const draw = async (key: string, over?: Partial<Section>) => {
  const component = sections[key as keyof typeof sections]
  const html = await container.renderToString(component, { props: { section: section(key.split(':')[0]!, over) } })
  return html.replace(/<script type="module" src="[^"]*"><\/script>/g, '').trim()
}

const layoutsOf = (...types: string[]) => Object.keys(sections).filter((key) => types.includes(key.split(':')[0]!))

const ROWS_ARE_THE_POINT = layoutsOf(
  'Booking',
  'CaseStudies',
  'Comparison',
  'Faq',
  'Financials',
  'Issues',
  'Locations',
  'Map',
  'MovementMap',
  'Pathways',
  'PlatformPlanks',
  'Portfolio',
  'QuoteStrip',
  'Resources',
  'SampleBallot',
  'Scorecard',
  'Services',
  'ShareKit',
  'StatCards',
  'Stories',
  'TeamGrid',
).concat('MediaKit:press', 'VoterTools:dates')

describe('a section whose point is its rows', () => {
  it.each(ROWS_ARE_THE_POINT)('%s draws nothing with a heading and no rows', async (key) => {
    expect(await draw(key)).toBe('')
    expect(await draw(key, { data: { source: 'authored', items: [] } })).toBe('')
  })

  it.each(['Services', 'Services:list', 'Services:compare'])('%s draws with a row', async (key) => {
    const html = await draw(key, { data: { source: 'authored', items: [{ name: 'Panel inspection', price: '$250' }] } })
    expect(html).toContain('Heading')
    expect(html).toContain('Panel inspection')
  })
})

describe('a section with content of its own beside its rows', () => {
  const links = [{ label: 'Get in touch', url: 'https://example.org/contact' }]

  it.each(layoutsOf('Financials', 'Issues', 'Map', 'ShareKit'))('%s draws its call without rows', async (key) => {
    const html = await draw(key, { links })
    expect(html).toContain('Heading')
    expect(html).toContain('Get in touch')
  })

  it.each(layoutsOf('Issues'))('%s draws its lead without rows', async (key) => {
    expect(await draw(key, { copy: { heading: 'Heading', lead: 'What we stand for.' } })).toContain('What we stand for.')
  })

  it('MediaKit:press draws its contact card without mentions', async () => {
    expect(await draw('MediaKit:press', { copy: { heading: 'Press', contactLine: 'press@example.org' } })).toContain('mailto:press@example.org')
  })
})
