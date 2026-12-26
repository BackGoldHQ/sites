// The Pause button as the server draws it: hidden until its script finds
// something to pause, its label saying what a press does.
import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import { beforeAll, describe, expect, it } from 'vitest'
import MotionToggle from '../src/components/MotionToggle.astro'

let container: AstroContainer
beforeAll(async () => {
  container = await AstroContainer.create()
})

const button = async (props: { what: string; moves?: string }) => /<button[\s\S]*<\/button>/.exec(await container.renderToString(MotionToggle, { props }))?.[0] ?? ''

describe('MotionToggle', () => {
  it('is a hidden button named by what it pauses', async () => {
    const html = await button({ what: 'turning rays' })
    expect(html).toMatch(/^<button type="button"[^>]* data-motion-control="turning rays"[^>]* hidden/)
    expect(html).toMatch(/<span class="visually-hidden"[^>]*>Pause the turning rays<\/span>/)
    expect(html).not.toContain('data-moves')
  })

  it('carries the selector of a moving part the section may not have', async () => {
    expect(await button({ what: 'moving ring', moves: '.ring' })).toContain('data-moves=".ring"')
  })
})
