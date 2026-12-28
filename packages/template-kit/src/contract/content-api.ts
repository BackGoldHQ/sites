// The Content API contract names the kit and its templates use, bundled from
// the vendored contract (@backgold/contract, private to the workspace) into
// dist/contract/content-api.js by `pnpm build`, so the published kit carries
// them. The kit imports them as `#contract/content-api`; a template as
// `@backgold/template-kit/contract/content-api`.
export { PRODUCT_ATTR_FILTERS_MAX, PRODUCT_ATTR_KEY_PATTERN, PRODUCT_ATTR_VALUE_MAX, UNNAMED_RECRUITER, VISITOR_PROGRESS_PATH, VISITOR_SIGN_IN_PATH } from '@backgold/contract/content-api'
export type {
  Areas,
  ContentAccessLevel,
  ConventionAddon,
  ConventionDay,
  ConventionEntitlement,
  ConventionOffer,
  ConventionPackage,
  ConventionPackageWindow,
  ConventionProgram,
  ConventionRoom,
  ConventionSession,
  ConventionSpeaker,
  ConventionSponsor,
  ConventionSponsors,
  ConventionSponsorship,
  ConventionTrack,
  ConventionWindow,
  CourseDetail,
  CourseLesson,
  CourseProgress,
  CourseSummary,
  EntryLock,
  EventConvention,
  EventConventionResponse,
  EventPackageSaleState,
  EventPhase,
  LessonResponse,
  PetitionDistrictCounts,
  PetitionOfficial,
  PetitionOfficialsEvent,
  PetitionRecruiter,
  SectionPetition,
  Visitor,
} from '@backgold/contract/content-api'
