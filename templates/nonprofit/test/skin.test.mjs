// The frame skin (src/styles/frame.css): one file for BackGold's frames and
// for a module in the page: pnpm --filter backgold-template-nonprofit test
import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'

/** The selectors of every rule in `css`, comments and @font-face aside. */
const selectorsOf = (css) => [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{};]+)\{(?=[^{}]*\})/g)].map((m) => m[1].trim())

test('each rule of the skin is written for a frame and for a module in the page', async () => {
  const selectors = selectorsOf(await readFile(new URL('../src/styles/frame.css', import.meta.url), 'utf8'))
  assert.ok(selectors.length > 10)
  for (const selector of selectors) {
    const [frame, page] = [selector.split(/,\s*(?=\.bg-module)/)[0], selector.slice(selector.indexOf('.bg-module'))]
    assert.equal(page, frame.replaceAll('html[data-bg-look]', '.bg-module[data-bg-look]'))
  }
})
