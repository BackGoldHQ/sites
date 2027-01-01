// The organization's YouTube stream: as the /live page draws it, and the
// header's link to that page while it is live (src/layouts/Site.astro). Every
// address on the page is built from or checked against the video id:
// BackGold's answer names a stream, and only YouTube's own pages are ever
// framed or linked from it.

import type { LiveStream, MenuItem } from '@backgold/content'
import { menuOf, safeSrc, type MenuPage } from '@backgold/astro/server'

/** The stream's page on this site. */
export const LIVE_PATH = '/live'

const WATCH_LIVE: MenuItem = {
  id: 'watch-live',
  label: 'Watch Live',
  kind: 'page',
  target: { kind: 'page' },
  url: LIVE_PATH,
  external: false,
  header_button: false,
  shows_on: { rule: 'every_page' },
  children: [],
}

/** The header's menu with Watch Live last; as it is when one of its own links, on this page, already leads to /live. */
export function withWatchLive(items: MenuItem[], pathname: string, page?: MenuPage | null): MenuItem[] {
  return menuOf(items, pathname, page).some((node) => node.href === LIVE_PATH) ? items : [...items, WATCH_LIVE]
}

const VIDEO_ID = /^[A-Za-z0-9_-]{6,20}$/

export interface StreamView {
  status: 'live' | 'upcoming'
  title: string
  /** YouTube's player, playing on arrival. */
  player: string
  /** YouTube's live chat, for this site's host (YouTube refuses to be framed by any other). */
  chat: string
  /** The stream on YouTube. */
  watch: string
  /** Its picture. */
  still: string
  /** When it went live; null when YouTube does not say. */
  startedAt: string | null
  /** When an upcoming one starts; null when YouTube does not say. */
  startsAt: string | null
  /** The channel's name. */
  channel: string | null
}

/** The stream as the page on `host` draws it; null when it names no YouTube video. */
export function streamView(stream: LiveStream, host: string): StreamView | null {
  const id = stream.video_id
  if (!VIDEO_ID.test(id)) return null
  return {
    status: stream.status,
    title: stream.title.trim() || 'Live on YouTube',
    player: `https://www.youtube.com/embed/${id}?autoplay=1&rel=0`,
    chat: `https://www.youtube.com/live_chat?v=${id}&embed_domain=${encodeURIComponent(host)}`,
    watch: `https://www.youtube.com/watch?v=${id}`,
    still: safeSrc(stream.thumbnail_url) ?? `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    startedAt: stream.started_at,
    startsAt: stream.scheduled_start_at,
    channel: stream.channel_title?.trim() || null,
  }
}
