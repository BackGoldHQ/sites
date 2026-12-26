// The sign headline's lines (sign.ts) and the colors the frames are sent
// (frame-colors.ts): pnpm --filter backgold-template-business test
import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { frameColors, mix } from '../src/lib/frame-colors.ts'
import { signLines } from '../src/lib/sign.ts'

test('two whole sentences are the sign and its second line', () => {
  assert.deepEqual(signLines('Your floor knows what is wrong. We help you hear it.'), ['Your floor knows what is wrong.', 'We help you hear it.'])
  assert.deepEqual(signLines('Say what you do. Then say it again.'), ['Say what you do.', 'Then say it again.'])
  assert.deepEqual(signLines('Need a hand? Call us.'), ['Need a hand?', 'Call us.'])
})

test('any other headline is one run, as written', () => {
  for (const headline of ['The corner workshop', 'Fixed the first time.', 'Dr. Vane sees you today.', 'One. Two. Three.', 'Bread. Every morning']) {
    assert.deepEqual(signLines(headline), [headline])
  }
})

test('the frames get the band colors with their lines cut from the ink', () => {
  const band = { ink: '#000000', surface: '#ffffff', line: '#eeeeee', lineStrong: '#dddddd', accent: '#123456' }
  assert.deepEqual(frameColors(band), { ...band, line: mix('#000000', 0.16, '#ffffff'), lineStrong: '#6b6b6b' })
})
