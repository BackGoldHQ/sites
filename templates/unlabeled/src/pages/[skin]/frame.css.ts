// /_backgold/frame.css: her skin for BackGold's frames (src/lib/frame-skin.ts),
// which each frame links from this site's origin when the kit sends `skin`
// (src/template.ts `frameSkin`), opening with her text face's @font-face
// rules on this site's own addresses (src/frame/faces.ts). A page with a
// module in it links the same file as `?page`, without those rules: it has
// the faces already. Astro leaves a
// pages folder whose name starts with "_" out of routing, so the address is
// this route's one value of `skin`; any other is a 404. Readable from any
// origin (the frames are BackGold's, on other origins), cached for five
// minutes.
import type { APIRoute } from 'astro'
import { frameFaces } from '../../frame/faces'
import { FRAME_SKIN_CSS } from '../../lib/frame-skin'

export const GET: APIRoute = async ({ params, url }) => {
  if (params.skin !== '_backgold') return new Response('Not found', { status: 404 })
  return new Response(url.searchParams.has('page') ? FRAME_SKIN_CSS : `${await frameFaces()}\n${FRAME_SKIN_CSS}`, {
    headers: {
      'Content-Type': 'text/css; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
      'Access-Control-Allow-Origin': '*',
      'Cross-Origin-Resource-Policy': 'cross-origin',
    },
  })
}
