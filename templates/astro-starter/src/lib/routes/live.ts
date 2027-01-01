// `/live`, when the organization publishes no page of its own there: the
// stream on its YouTube channel (src/components/LivePage.astro), live now,
// coming up, or off the air with its newest videos. BackGold answers a
// channel that is off the air and an organization with no channel the same
// way, so the address always has a page.
//
// The stream is `liveStreamOf` (read at most once a minute, whatever the
// content version; a failed read is a channel off the air). The stored copy of
// every page is keyed on it, so the page changes within that minute of the
// stream starting or ending. The newest videos are the video type's entries,
// whose areas the page draws. When they or their list's address cannot be read
// the page is drawn without them, and not stored.

import { doNotStore, liveStreamOf } from '@backgold/astro/server'
import LivePage from '../../components/LivePage.astro'
import { LIVE_PATH, streamView, type StreamView } from '../live'
import { momentWords } from '../moment'
import type { RouteHead, RouteReader } from './index'

/** How many of the newest videos the page shows while nothing is on. */
const NEWEST = 3

function headOf(stream: StreamView | null, channel: string, siteName: string): RouteHead {
  const canonicalPath = LIVE_PATH
  if (!stream) return { title: `Watch Live · ${siteName}`, description: `When ${channel} goes live, the stream plays here.`, canonicalPath }
  if (stream.status === 'live') {
    return { title: `Live now: ${stream.title} · ${siteName}`, description: `${channel} is live now: ${stream.title}. Watch the stream here.`, image: stream.still, canonicalPath }
  }
  const when = momentWords(stream.startsAt, 'day', 'UTC')
  return { title: `Next live: ${stream.title} · ${siteName}`, description: `${channel} goes live${when ? ` on ${when}` : ''}: ${stream.title}. Watch the stream here.`, image: stream.still, canonicalPath }
}

/** The page without what could not be read, for this answer alone. */
function without(): null {
  doNotStore()
  return null
}

export const readLive: RouteReader = async ({ bg, pathname, resolved, siteName, orgName }) => {
  if (resolved.kind !== 'not_found' || pathname.replace(/\/+$/, '') !== LIVE_PATH) return null
  const [live, newest, types] = await Promise.all([
    liveStreamOf(bg),
    bg.client.entries('video', { limit: NEWEST }).catch(without),
    bg.client.types().catch(without),
  ])
  const stream = live ? streamView(live, new URL(bg.siteUrl).hostname) : null
  const channel = stream?.channel ?? orgName
  const video = types?.types.find((type) => type.key === 'video')
  return {
    component: LivePage,
    props: {
      stream,
      channel,
      videos: (newest?.entries ?? []).slice(0, NEWEST),
      allVideos: video?.routable && video.url_base ? `/${encodeURIComponent(video.url_base)}` : null,
    },
    head: headOf(stream, channel, siteName),
    areas: newest?.areas ?? null,
  }
}
