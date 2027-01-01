// `/events/<slug>` that is no page and no entry: that event's own page
// (src/components/EventPage.astro), read with the client's `event(slug)`.
// BackGold links every event there, an ended one included. A slug the
// organization has no public event for answers null.

import { safeSrc } from '@backgold/astro/server'
import EventPage from '../../components/EventPage.astro'
import { formatWhen } from '../format'
import type { RouteReader } from './index'

/** `/events/<slug>`, with the slugs the api accepts. */
const EVENT_PATH = /^\/events\/([A-Za-z0-9_-]{1,200})\/?$/

export const readEvent: RouteReader = async ({ bg, pathname, resolved, siteName }) => {
  const slug = resolved.kind === 'not_found' ? EVENT_PATH.exec(pathname)?.[1] : undefined
  const found = slug ? await bg.client.event(slug) : null
  if (!found) return null
  const { event, areas } = found
  return {
    component: EventPage,
    props: { event },
    head: {
      title: `${event.title} · ${siteName}`,
      description: [formatWhen(event.starts_at, event.timezone), event.venue ?? event.location].filter(Boolean).join(' · ') || undefined,
      image: safeSrc(event.image_url) ?? undefined,
      canonicalPath: `/events/${event.slug}`,
    },
    areas,
  }
}
