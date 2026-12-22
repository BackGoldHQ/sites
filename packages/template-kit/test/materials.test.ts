// lib/materials.ts, and the course's and the lesson's views that carry its rows.
import { describe, expect, it } from 'vitest'
import { courseExample, lessonExample } from '@backgold/contract/content-api-examples'
import type { CourseDetail, EntryLock, LessonResponse, Material } from '@backgold/contract/content-api'
import { courseView } from '../src/components/sections/Course/course'
import { lessonView } from '../src/components/sections/Lesson/lesson'
import { materialRows } from '../src/lib/materials'

const file = (over: Partial<Material> = {}): Material => ({
  title: 'Course workbook',
  url: 'https://api.backgold.com/api/media-files/med_1',
  file_name: 'workbook.pdf',
  content_type: 'application/pdf',
  size_bytes: 842113,
  ...over,
})
const lock: EntryLock = { reason: 'members', tag_label: null, org_name: 'Pine Valley' }
const names = (rows: { title: string }[]) => rows.map((r) => r.title)

/** An answer from an api that does not send `materials`. */
function without<T extends { materials: Material[] }>(answer: T): T {
  const { materials: _, ...rest } = answer
  return rest as T
}

describe('materialRows', () => {
  it('lists the files in order, a PDF with its reader and any other file without', () => {
    const slides = file({ title: 'The slides', url: '/files/slides.pptx', content_type: 'application/vnd.ms-powerpoint', size_bytes: 2411724 })
    expect(materialRows([slides, file()])).toEqual([
      { title: 'The slides', href: '/files/slides.pptx', detail: 'File · 2.3 MB', pdf: false },
      { title: 'Course workbook', href: 'https://api.backgold.com/api/media-files/med_1', detail: 'PDF · 822 KB', pdf: true },
    ])
  })

  it('names the kind from the type', () => {
    const kinds = ['application/pdf; charset=binary', 'image/png', 'audio/mpeg', 'video/mp4', 'text/csv', 'application/zip', '']
    expect(materialRows(kinds.map((content_type) => file({ content_type, size_bytes: 2048 }))).map((r) => r.detail)).toEqual([
      'PDF · 2 KB', 'Image · 2 KB', 'Audio · 2 KB', 'Video · 2 KB', 'Text · 2 KB', 'File · 2 KB', 'File · 2 KB',
    ])
  })

  it("falls back to the file's name, and leaves out an unsafe address", () => {
    expect(names(materialRows([file({ title: ' ' }), file({ url: 'javascript:alert(1)' })]))).toEqual(['workbook.pdf'])
  })

  it('is empty for no field', () => {
    expect(materialRows(undefined)).toEqual([])
  })
})

describe('a course', () => {
  const view = (course: CourseDetail) => courseView(course, null, course.url, null)
  const open: CourseDetail = { ...courseExample.course, locked: false, lock: null }

  it('carries its materials, none when locked or not sent', () => {
    expect(names(view(open).materials)).toEqual(['Course workbook'])
    expect(view({ ...open, locked: true, lock }).materials).toEqual([])
    expect(view(without(open)).materials).toEqual([])
  })
})

describe('a lesson', () => {
  const view = (answer: LessonResponse) => lessonView(answer, null, '/courses/foundations/decide-what-you-want', null)
  const open: LessonResponse = {
    ...lessonExample,
    lesson: { ...lessonExample.lesson, locked: false, lock: null },
    course: { ...lessonExample.course, locked: false, lock: null, lessons: lessonExample.course.lessons.map((l) => ({ ...l, locked: false, lock: null })) },
  }

  it("carries its own materials and its course's", () => {
    const { materials } = view(open)
    expect(names(materials.lesson)).toEqual(['The three questions'])
    expect(names(materials.course)).toEqual(['Course workbook'])
  })

  it('carries none when locked, whatever was sent, nor when the api sends no field', () => {
    const none = { lesson: [], course: [] }
    expect(view({ ...open, lesson: { ...open.lesson, locked: true, lock } }).materials).toEqual(none)
    expect(view({ ...without(open), course: without(open.course) }).materials).toEqual(none)
  })

  it('leaves out the materials of a course that is itself locked', () => {
    const { materials } = view({ ...open, course: { ...open.course, locked: true, lock } })
    expect(names(materials.lesson)).toEqual(['The three questions'])
    expect(materials.course).toEqual([])
  })
})
