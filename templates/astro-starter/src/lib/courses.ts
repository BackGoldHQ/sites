// Courses and lessons: which one a section draws, read from BackGold for
// whoever is reading, and the words the components share.
//
// Every read passes `locals.backgold.visitorReads`: for a signed-in visitor
// the answer carries their locks and their progress and is never cached; for
// anyone else it is the public one. BackGold decides who may open a lesson
// (`locked`, and `lock.reason` for why); nothing here does.

import type { ContentAccessLevel, CourseDetail, EntryLock, LessonResponse, Section } from '@backgold/content'
import { safeHref } from '@backgold/astro/server'
import { formatBytes, text } from './format'

/** The key of BackGold's course type, whose entries are the courses. */
export const COURSE_TYPE = 'course'

/** The site's own pages a door sends a visitor to, each only when it is published. */
export const JOIN_PAGE = '/join'
export const CONTACT_PAGE = '/contact'

const SLUG = /^[A-Za-z0-9][A-Za-z0-9_-]{0,120}$/

// ── Which course, which lesson ───────────────────────────────────────────────

/** What a component reads a course with: the `Astro` global fits. */
interface Context {
  locals: App.Locals
  url: URL
}

/** The section a course or a lesson is drawn in on its own page, where BackGold sends none. */
export function pageSection(type: 'Course' | 'Lesson', courseSlug: string): Section {
  return { id: `${type}-page`, type, band: 'plain', bleed: 'full', variant: null, copy: {}, media: {}, links: [], options: { courseSlug } }
}

/** The course and lesson the address names, `/<courses>/<course>/<lesson>`; null for any other address. */
async function addressed({ locals, url }: Context): Promise<{ course: string; lesson: string | null } | null> {
  const { client } = locals.backgold
  if (!client) return null
  const base = (await client.types()).types.find((type) => type.key === COURSE_TYPE)?.url_base
  const [first, course, lesson, ...rest] = url.pathname.split('/').filter(Boolean)
  if (!base || first !== base || !course || rest.length > 0) return null
  return { course, lesson: lesson ?? null }
}

/** The course the section was given in BackGold (`options.courseSlug`), else the address's. */
async function chosen(section: Section, context: Context): Promise<{ course: string; lesson: string | null } | null> {
  const pinned = text(section.options?.courseSlug)
  const here = await addressed(context)
  if (!pinned || here?.course === pinned) return here
  return { course: pinned, lesson: null }
}

/** The course a Course section draws; null when there is none. */
export async function courseFor(section: Section, context: Context): Promise<CourseDetail | null> {
  const { client, visitorReads } = context.locals.backgold
  const slugs = await chosen(section, context)
  if (!client || !slugs || !SLUG.test(slugs.course)) return null
  return (await client.course(slugs.course, visitorReads))?.course ?? null
}

/** The lesson a Lesson section draws: the address's, else the visitor's next one in the course, else its first. */
export async function lessonFor(section: Section, context: Context): Promise<LessonResponse | null> {
  const { client, visitorReads } = context.locals.backgold
  const slugs = await chosen(section, context)
  if (!client || !slugs || !SLUG.test(slugs.course)) return null
  let slug = slugs.lesson
  if (!slug) {
    const course = (await client.course(slugs.course, visitorReads))?.course
    slug = course?.progress?.next_lesson_slug ?? course?.lessons[0]?.slug ?? null
  }
  return slug && SLUG.test(slug) ? client.lesson(slugs.course, slug, visitorReads) : null
}

/**
 * A lesson's address under its course. The lesson itself is a video entry, so
 * `lesson.url` is the video's own address; the course's row has this one.
 */
export function lessonPath({ lesson, course }: LessonResponse): string {
  return course.lessons.find((row) => row.slug === lesson.slug)?.url ?? course.url
}

/** `path` when the site has a published page there, else null. */
export async function pageAt(locals: App.Locals, path: string): Promise<string | null> {
  const { client } = locals.backgold
  if (!client) return null
  return (await client.pages()).pages.some((page) => page.url === path) ? path : null
}

// ── Materials ────────────────────────────────────────────────────────────────

/** A file as Materials.astro draws it. */
export interface MaterialLink {
  title: string
  href: string
  /** "PDF, 180 KB", or null. */
  detail: string | null
}

/**
 * The files the organization attached to a course (the course's `materials`)
 * or to a lesson (the lesson answer's), in its order; an address a link may
 * not carry is left out.
 */
export function materialLinks(materials: CourseDetail['materials']): MaterialLink[] {
  return materials.flatMap((file) => {
    const href = safeHref(file.url)
    if (!href) return []
    const detail = [file.content_type === 'application/pdf' && 'PDF', formatBytes(file.size_bytes)].filter(Boolean).join(', ')
    return [{ title: text(file.title) ?? file.file_name, href, detail: detail || null }]
  })
}

// ── Words ────────────────────────────────────────────────────────────────────

/** What it takes to open a course or a lesson; null for one anyone can open. */
export function accessWord(access: unknown): string | null {
  const words: Partial<Record<ContentAccessLevel, string>> = { signed_in: 'Free with your email', members: 'For members', tag: 'By invitation' }
  return words[access as ContentAccessLevel] ?? null
}

/** The same for one that is locked for this visitor: a tag is named when BackGold names it. */
export function lockWord(lock: EntryLock | null): string {
  if (lock?.reason === 'signed_in') return 'Sign in to open'
  if (lock?.reason === 'tag') return lock.tag_label ? `For ${lock.tag_label}` : 'By invitation'
  return 'For members'
}

/** "1 lesson", "12 lessons". */
export const lessonCount = (count: number): string => `${count} ${count === 1 ? 'lesson' : 'lessons'}`

/** A length in words, "1 h 5 min"; null without one. */
export function lengthOf(seconds: unknown): string | null {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds <= 0) return null
  const minutes = Math.max(1, Math.round(seconds / 60))
  const hours = Math.floor(minutes / 60)
  return [hours > 0 && `${hours} h`, minutes % 60 > 0 && `${minutes % 60} min`].filter(Boolean).join(' ')
}

/** A length or a place in a video as a clock, "4:50" or "1:02:05"; null without one. */
export function clockOf(seconds: unknown): string | null {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds <= 0) return null
  const whole = Math.floor(seconds)
  const [h, m, s] = [Math.floor(whole / 3600), Math.floor((whole % 3600) / 60), whole % 60]
  const two = (n: number) => String(n).padStart(2, '0')
  return h > 0 ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`
}
