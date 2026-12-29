/**
 * A public shift's signup state as the Content API reports it (GET /shifts,
 * GET /shifts/live). `open`: there is room, or no capacity. `full`: at
 * capacity with nobody waiting yet, so a signup joins the waitlist.
 * `waitlist`: at capacity with people already waiting; a signup joins the
 * back of the line. `closed`: the floor is closed or the shift is over, so the
 * signup card takes no one.
 */
declare const SHIFT_PUBLIC_STATES: readonly ["open", "full", "waitlist", "closed"];
type ShiftPublicState = (typeof SHIFT_PUBLIC_STATES)[number];
/** What a public shift belongs to, as the Content API names it: a public event (by its slug), or nothing it lists. */
declare const SHIFT_PUBLIC_SUBJECT_KINDS: readonly ["event", "standalone"];
type ShiftPublicSubjectKind = (typeof SHIFT_PUBLIC_SUBJECT_KINDS)[number];
/**
 * The Content API's surfaces: the doors a template site draws itself
 * (content-api.ts "Surfaces"). Each list is where that door stands for the
 * visitor who opened it. Computed on read, never stored.
 */
/** GET /surfaces/run. `closed`: the organization is not taking applications. */
declare const SURFACE_RUN_STATES: readonly ["open", "closed"];
type SurfaceRunState = (typeof SURFACE_RUN_STATES)[number];
/** GET /surfaces/run/:token. `submitted`: the application is already in. `invalid`: the link opens nothing. */
declare const SURFACE_RUN_APPLICATION_STATES: readonly ["open", "submitted", "invalid"];
type SurfaceRunApplicationState = (typeof SURFACE_RUN_APPLICATION_STATES)[number];
/** The policies GET /surfaces/policy/:kind answers, by the path each is served at. */
declare const SURFACE_POLICY_KINDS: readonly ["privacy", "sms-terms"];
type SurfacePolicyKind = (typeof SURFACE_POLICY_KINDS)[number];
/** GET /surfaces/complete-info/:token. `done`: the details are already in. `inactive`: the link is unknown or expired. */
declare const SURFACE_COMPLETE_INFO_STATES: readonly ["open", "done", "inactive"];
type SurfaceCompleteInfoState = (typeof SURFACE_COMPLETE_INFO_STATES)[number];
/** What a complete-info link asks a donor for. */
declare const SURFACE_COMPLETE_INFO_FIELDS: readonly ["employer", "occupation"];
type SurfaceCompleteInfoField = (typeof SURFACE_COMPLETE_INFO_FIELDS)[number];
/** GET /surfaces/volunteer-cancel/:token. `cancelled`: the signup is already off the shift. `invalid`: the link names no signup. */
declare const SURFACE_VOLUNTEER_CANCEL_STATES: readonly ["open", "cancelled", "invalid"];
type SurfaceVolunteerCancelState = (typeof SURFACE_VOLUNTEER_CANCEL_STATES)[number];
/** The statuses GET /live answers with a stream. */
declare const LIVE_STREAM_STATUSES: readonly ["live", "upcoming"];
type LiveStreamStatus = (typeof LIVE_STREAM_STATUSES)[number];
declare const EVENT_ENTITLEMENT_KINDS: readonly ["floor_badge", "breakout_access", "meal_breakout", "gala_seat", "reception", "vip_lounge", "preferred_seating", "program_ad"];
type EventEntitlementKind = (typeof EVENT_ENTITLEMENT_KINDS)[number];
declare const EVENT_SALE_WINDOW_KINDS: readonly ["early", "regular", "late"];
type EventSaleWindowKind = (typeof EVENT_SALE_WINDOW_KINDS)[number];
declare const EVENT_ADDON_SOLD_WITH: readonly ["package", "alone", "either"];
type EventAddonSoldWith = (typeof EVENT_ADDON_SOLD_WITH)[number];
declare const EVENT_PACKAGE_SALE_STATES: readonly ["on_sale", "not_open", "closed", "sold_out", "code"];
type EventPackageSaleState = (typeof EVENT_PACKAGE_SALE_STATES)[number];
declare const EVENT_PHASES: readonly ["announced", "on_sale", "sold_out", "during", "after"];
type EventPhase = (typeof EVENT_PHASES)[number];
declare const EVENT_SESSION_KINDS: readonly ["business", "breakout", "training", "meal", "social", "caucus", "committee", "press"];
type EventSessionKind = (typeof EVENT_SESSION_KINDS)[number];
declare const EVENT_SESSION_RESERVATION_MODES: readonly ["none", "optional", "required", "pick_n"];
type EventSessionReservationMode = (typeof EVENT_SESSION_RESERVATION_MODES)[number];
declare const EVENT_TRACK_COLORS: readonly ["gold", "green", "blue", "red", "amber", "violet", "teal", "slate"];
type EventTrackColor = (typeof EVENT_TRACK_COLORS)[number];
declare const EVENT_SPONSOR_BENEFIT_KINDS: readonly ["logo_on_page", "app_strip", "table", "seats", "program_ad", "lead_capture"];
type EventSponsorBenefitKind = (typeof EVENT_SPONSOR_BENEFIT_KINDS)[number];
declare const SITE_NAV_ITEM_TYPES: readonly ["page", "section", "external", "campaign_forms", "group", "entry", "term", "blog", "content_list", "donate", "events", "store"];
type SiteNavItemType = (typeof SITE_NAV_ITEM_TYPES)[number];
declare const SITE_NAV_SHOWS_ON: readonly ["every_page", "only_pages", "except_pages", "donation_pages"];
type SiteNavShowsOn = (typeof SITE_NAV_SHOWS_ON)[number];
declare const SITE_MENU_KEYS: readonly ["primary", "footer", "utility"];
type SiteMenuKey = (typeof SITE_MENU_KEYS)[number];
declare const SITE_SECTION_KINDS: readonly ["announcement", "pre_footer", "sidebar", "custom"];
type SiteSectionKind = (typeof SITE_SECTION_KINDS)[number];
declare const SITE_SECTION_ROLES: readonly ["header", "footer"];
type SiteSectionRole = (typeof SITE_SECTION_ROLES)[number];
declare const SITE_PAGE_MODULE_KINDS: readonly ["donation_form", "form", "signup", "petition", "poll", "event", "store", "advocacy"];
type SitePageModuleKind = (typeof SITE_PAGE_MODULE_KINDS)[number];
declare const OFFICIAL_STANCES: readonly ["supports", "opposes"];
type OfficialStance = (typeof OFFICIAL_STANCES)[number];
declare const BILL_STEP_KEYS: readonly ["introduced", "committee", "floor", "otherChamber", "governor"];
type BillStepKey = (typeof BILL_STEP_KEYS)[number];
declare const BILL_READ_ALIGNMENTS: readonly ["aligns", "opposes", "mixed", "no_bearing"];
type BillReadAlignment = (typeof BILL_READ_ALIGNMENTS)[number];
declare const BILL_CITATION_BEARINGS: readonly ["supports", "opposes", "neutral"];
type BillCitationBearing = (typeof BILL_CITATION_BEARINGS)[number];
declare const BILL_POSITION_KINDS: readonly ["support", "oppose", "read"];
type BillPositionKind = (typeof BILL_POSITION_KINDS)[number];
declare const BILL_PUBLIC_STEP_STATES: readonly ["done", "current", "later"];
type BillPublicStepState = (typeof BILL_PUBLIC_STEP_STATES)[number];
declare const AFTER_SIGN_EVENT_STATES: readonly ["open", "full", "closed", "past"];
type AfterSignEventState = (typeof AFTER_SIGN_EVENT_STATES)[number];
/**
 * The live figures a StatCards tile can name as its value, written
 * `auto:<figure>`, each read from the page's petition: how many have signed,
 * how many points its map holds, and how many signed in the last seven days.
 */
declare const STAT_TILE_FIGURES: readonly ["signatures", "total", "signed_this_week"];
type StatTileFigure = (typeof STAT_TILE_FIGURES)[number];
/** The shapes of a petition's share picture: 1080 × 1080 and 1080 × 1920. */
declare const PETITION_PICTURE_FORMATS: readonly ["square", "story"];
type PetitionPictureFormat = (typeof PETITION_PICTURE_FORMATS)[number];
declare const COUNCIL_LABEL_KINDS: readonly ["district", "ward"];
type CouncilLabelKind = (typeof COUNCIL_LABEL_KINDS)[number];
declare const PRODUCT_SHIP_TO: readonly ["buyer", "store", "third_party"];
type ProductShipTo = (typeof PRODUCT_SHIP_TO)[number];
declare const STORE_ATTRIBUTE_KINDS: readonly ["short_text", "long_text", "number", "boolean", "choice", "choices", "link", "date"];
type StoreAttributeKind = (typeof STORE_ATTRIBUTE_KINDS)[number];
declare const PRODUCT_AVAILABILITY: readonly ["in_stock", "low", "out", "preorder"];
type ProductAvailability = (typeof PRODUCT_AVAILABILITY)[number];
declare const SITEMAP_URL_KINDS: readonly ["page", "type_index", "entry", "store", "department", "product", "collection"];
type SitemapUrlKind = (typeof SITEMAP_URL_KINDS)[number];
declare const ITEM_QUESTION_SCOPES: readonly ["order", "unit"];
type ItemQuestionScope = (typeof ITEM_QUESTION_SCOPES)[number];
declare const CONTENT_FIELD_KINDS: readonly ["short_text", "long_text", "rich_text", "image", "pdf", "link", "date", "datetime", "boolean", "choice", "choices", "list", "reference"];
type ContentFieldKind = (typeof CONTENT_FIELD_KINDS)[number];
declare const CONTENT_REFERENCE_TARGETS: readonly ["event", "campaign", "candidate", "petition", "form", "fund", "seat"];
type ContentReferenceTarget = (typeof CONTENT_REFERENCE_TARGETS)[number];
declare const CONTENT_ACCESS_LEVELS: readonly ["public", "signed_in", "members", "tag"];
type ContentAccessLevel = (typeof CONTENT_ACCESS_LEVELS)[number];
declare const BYLINE_ROLE_LABELS: readonly ["Written by", "Edited by", "Photos by", "Interview by"];
type BylineRoleLabel = (typeof BYLINE_ROLE_LABELS)[number];
declare const CONTENT_TYPE_ICONS: readonly ["doc", "star", "mega", "flag", "users", "cal", "mic", "video", "shield", "tag"];
type ContentTypeIcon = (typeof CONTENT_TYPE_ICONS)[number];
declare const BUILT_IN_CONTENT_TYPE_KEYS: readonly ["post", "podcast", "video", "plank", "team_member", "open_role", "newsletter", "course", "collection"];
type BuiltInContentTypeKey = (typeof BUILT_IN_CONTENT_TYPE_KEYS)[number];
declare const BUILT_IN_TAXONOMY_KEYS: readonly ["category", "tag", "department"];
type BuiltInTaxonomyKey = (typeof BUILT_IN_TAXONOMY_KEYS)[number];
declare const SITE_MODES: readonly ["hosted", "headless", "template", "custom"];
type SiteMode = (typeof SITE_MODES)[number];
declare const SITE_API_KEY_KINDS: readonly ["publishable", "secret"];
type SiteApiKeyKind = (typeof SITE_API_KEY_KINDS)[number];
declare const SITE_KEY_PREFIXES: {
    readonly publishable: "bg_site_pk_";
    readonly secret: "bg_site_sk_";
};
declare const CONTENT_WEBHOOK_EVENTS: readonly ["site.published", "content.published", "content.unpublished", "menu.updated", "redirects.updated", "site.content.product.updated", "site.content.collection.updated"];
type ContentWebhookEvent = (typeof CONTENT_WEBHOOK_EVENTS)[number];
declare const BACKGOLD_SURFACE_PATHS: readonly ["donate", "join", "store", "events", "blog", "petition", "form", "poll", "frame", "run", "privacy", "sms-terms"];
type BackgoldSurfacePath = (typeof BACKGOLD_SURFACE_PATHS)[number];

export { type SiteSectionRole as A, type BackgoldSurfacePath as B, type ContentFieldKind as C, type ShiftPublicState as D, type EventAddonSoldWith as E, type ShiftPublicSubjectKind as F, type SiteMode as G, type SitemapUrlKind as H, type ItemQuestionScope as I, type StatTileFigure as J, type SurfaceVolunteerCancelState as K, type LiveStreamStatus as L, type AfterSignEventState as M, type SiteApiKeyKind as N, type OfficialStance as O, type PetitionPictureFormat as P, type ContentWebhookEvent as Q, SITE_KEY_PREFIXES as R, type SurfaceCompleteInfoState as S, type SitePageModuleKind as T, type SurfacePolicyKind as U, type BuiltInContentTypeKey as V, type ContentTypeIcon as W, type BuiltInTaxonomyKey as X, type ContentReferenceTarget as Y, type ProductAvailability as a, type SurfaceCompleteInfoField as b, type EventEntitlementKind as c, type EventSessionKind as d, type EventSessionReservationMode as e, type EventPackageSaleState as f, type EventSaleWindowKind as g, type EventTrackColor as h, type EventSponsorBenefitKind as i, type ContentAccessLevel as j, type BylineRoleLabel as k, type EventPhase as l, type SiteNavItemType as m, type SiteNavShowsOn as n, type SiteMenuKey as o, type CouncilLabelKind as p, type StoreAttributeKind as q, type ProductShipTo as r, type BillStepKey as s, type BillPublicStepState as t, type BillPositionKind as u, type BillReadAlignment as v, type BillCitationBearing as w, type SurfaceRunApplicationState as x, type SurfaceRunState as y, type SiteSectionKind as z };
