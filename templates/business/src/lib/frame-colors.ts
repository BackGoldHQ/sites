// The colors this template sends BackGold's module frames (TemplateConfig
// `frameColors`): the band's, with the frame's lines drawn as the template
// draws its own (template.css `--rule` and `--edge`), the ink mixed over the
// surface the fields sit on. The hairline is a quiet 16%; the strong line,
// a field's edge, is 58%, so an empty field reads as one (3:1).
import type { FrameColors } from '@backgold/template-kit/lib/brand'

function channels(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/** `a` mixed `share` (0 to 1) over `b`, as CSS color-mix in srgb does it. */
export function mix(a: string, share: number, b: string): string {
  const [x, y] = [channels(a), channels(b)]
  return `#${x.map((c, i) => Math.round(c * share + y[i]! * (1 - share)).toString(16).padStart(2, '0')).join('')}`
}

export function frameColors(colors: FrameColors): FrameColors {
  return { ...colors, line: mix(colors.ink, 0.16, colors.surface), lineStrong: mix(colors.ink, 0.58, colors.surface) }
}
