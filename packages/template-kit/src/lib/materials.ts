// The files a course or a lesson hands its students (the Content API's
// `materials`) as the pages list them: the name, a safe address, and "PDF ·
// 822 KB", the kind read from the file's type and its size.

import type { Material } from '#contract/content-api'
import { safeHref } from '@backgold/astro/server'
import { formatBytes, text } from './format'

export interface MaterialRow {
  title: string
  href: string
  /** "PDF · 822 KB"; the kind alone when the size is not a number. */
  detail: string
  /** A PDF, which the page can also show in its own reader. */
  pdf: boolean
}

const KINDS: [prefix: string, word: string][] = [
  ['application/pdf', 'PDF'],
  ['image/', 'Image'],
  ['audio/', 'Audio'],
  ['video/', 'Video'],
  ['text/', 'Text'],
]

function kindOf(contentType: unknown): string {
  const type = text(contentType)?.trim().toLowerCase() ?? ''
  return KINDS.find(([prefix]) => type.startsWith(prefix))?.[1] ?? 'File'
}

/**
 * The materials in the order the api lists them. None for an api that does
 * not send the field; a file whose address is not a safe link is left out.
 */
export function materialRows(materials: Material[] | undefined): MaterialRow[] {
  return (materials ?? []).flatMap((material) => {
    const href = safeHref(material.url)
    if (!href) return []
    const kind = kindOf(material.content_type)
    const size = formatBytes(material.size_bytes)
    return [{ title: text(material.title) ?? text(material.file_name) ?? 'Untitled file', href, detail: size ? `${kind} · ${size}` : kind, pdf: kind === 'PDF' }]
  })
}
