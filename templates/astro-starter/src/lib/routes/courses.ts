// A course's lesson, `/<courses>/<course>/<lesson>`: src/components/LessonPage.astro,
// drawn from the lesson resolveRoute read for whoever is asking. A lesson the
// reader may not open is a page too, with the way in on it. A course's own
// page and the list of courses are an entry and a list like any other type's,
// which the catch-all draws.

import { safeSrc } from '@backgold/astro/server'
import LessonPage from '../../components/LessonPage.astro'
import type { RouteReader } from './index'

export const readCourses: RouteReader = async ({ bg, pathname, resolved }) => {
  if (resolved.kind !== 'lesson') return null
  const answer = resolved.lesson
  const { lesson, course } = answer
  return {
    component: LessonPage,
    props: { answer },
    head: {
      title: `${lesson.title} · ${course.title}`,
      description: lesson.summary ?? undefined,
      image: safeSrc(lesson.hero?.url) ?? safeSrc(course.hero?.url) ?? undefined,
      canonicalPath: pathname,
    },
    areas: resolved.areas,
    // Signed in, the page carries this visitor's locks and progress.
    noStore: bg.visitor !== null,
  }
}
