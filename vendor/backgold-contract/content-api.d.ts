import { B as BackgoldSurfacePath, P as PetitionPictureFormat, a as ProductAvailability, S as SurfaceCompleteInfoState, C as ContentFieldKind, E as EventAddonSoldWith, b as EventEntitlementKind, c as EventSessionKind, d as EventSessionReservationMode, e as EventPackageSaleState, f as EventSaleWindowKind, g as EventTrackColor, h as EventSponsorBenefitKind, i as ContentAccessLevel, j as BylineRoleLabel, k as EventPhase, L as LiveStreamStatus, l as SiteNavItemType, m as SiteNavShowsOn, n as SiteMenuKey, O as OfficialStance, o as CouncilLabelKind, p as StoreAttributeKind, q as ProductShipTo, I as ItemQuestionScope, r as BillStepKey, s as BillPublicStepState, t as BillPositionKind, u as BillReadAlignment, v as BillCitationBearing, w as SurfaceRunApplicationState, x as SurfaceRunState, y as SiteSectionKind, z as SiteSectionRole, A as ShiftPublicState, D as ShiftPublicSubjectKind, F as SiteMode, G as SitemapUrlKind, H as StatTileFigure, J as SurfaceVolunteerCancelState, K as AfterSignEventState, M as SiteApiKeyKind } from './constants-C4yGZ_3u.js';
export { N as ContentWebhookEvent, Q as SITE_KEY_PREFIXES, R as SitePageModuleKind, T as SurfacePolicyKind } from './constants-C4yGZ_3u.js';

type ComityChamber = 'lower' | 'upper';
type BillStageStep = 0 | 1 | 2 | 3 | 4 | 5;

/**
 * Whether an authored href may be handed to a partner as a link: a same-page
 * anchor, a same-origin path with no backslash (a browser reads `/\x` as
 * `//x`, another host), or an http(s) or mailto URL — never
 * javascript:, data:, vbscript: or anything unparseable. A copy of
 * isSafeLinkHref in packages/site/src/urls.ts (shared cannot import the block
 * library); the api's content-api tests hold the two to the same answers.
 *
 * Its own module so the Map region parser (map-status.ts) and the Content API
 * projection (content-api.ts, which re-exports it) read one rule.
 */
declare function isSafeContentHref(href: string): boolean;
/** The longest site path a link may carry. */
declare const SITE_PATH_MAX = 300;
/**
 * Whether `value` is a path on the site itself, and nothing that could name
 * another host: exactly one leading `/`, then no backslash (a browser reads
 * `/\x` as `//x`), no whitespace and no control character (a browser drops a
 * tab or a line break, so `/<tab>/x` is `//x` too), at most SITE_PATH_MAX long.
 */
declare function isSitePath(value: unknown): value is string;

/** The site's colours a module paints with, in their order in `look`. */
declare const EMBED_LOOK_TOKENS: readonly ["ink", "muted", "accent", "link", "button", "button_ink", "button_2", "button_2_ink", "surface", "line", "line_strong"];
type EmbedLookToken = (typeof EMBED_LOOK_TOKENS)[number];
/** A colour set: each token as `#rrggbb`. */
type EmbedLookColors = Record<EmbedLookToken, string>;
/**
 * The type a module may set itself in, by key: faces every module page can
 * load (system stacks need nothing; the others are Google Fonts families the
 * frames' CSP admits). The value is the CSS font-family stack.
 */
declare const EMBED_LOOK_FONTS: {
    readonly 'public-sans': "'Public Sans',system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif";
    readonly inter: "Inter,system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif";
    readonly 'system-sans': "system-ui,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
    readonly 'system-serif': "Georgia,'Times New Roman',Times,serif";
    readonly 'ubuntu-sans-mono': "'Ubuntu Sans Mono',ui-monospace,SFMono-Regular,Menlo,Consolas,monospace";
    readonly 'jetbrains-mono': "'JetBrains Mono',ui-monospace,SFMono-Regular,Menlo,Consolas,monospace";
};
type EmbedLookFont = keyof typeof EMBED_LOOK_FONTS;
interface EmbedLook {
    light: EmbedLookColors;
    dark: EmbedLookColors | null;
    radius: number | null;
    font: EmbedLookFont | null;
}
/**
 * What `embedLookCss` writes for a module placed in the site's page rather
 * than in a frame.
 */
interface EmbedLookPage {
    /**
     * The sets the page can show: one, for a site pinned to it, or both for a
     * site that follows the visitor's system unless `data-gg-mode` on <html>
     * says `light` or `dark`.
     */
    mode: 'light' | 'dark' | 'auto';
    /** The site's own font-family stacks, which a frame cannot load: literal faces, never a var(), which could name a variable the module sets from it. */
    fontBody?: string;
    fontDisplay?: string;
}
/**
 * The look as CSS custom properties, `--bg-look-<token>` (and
 * `--bg-look-field-edge` from embedFieldEdge, `--bg-look-link-text` and
 * `--bg-look-muted-text` (the link and muted colors, moved only as far as
 * 4.5:1 on the surface asks), `--bg-look-radius`,
 * `--bg-look-font`), on `scope`: the light set, the dark
 * set under the visitor's dark scheme unless the parent chose light
 * (`data-bg-look-mode` on <html>), and the dark set when it chose dark. A
 * module page maps these onto its own names. Values are the parsed `#rrggbb`
 * and allowlisted stacks, never raw query text.
 *
 * With `page`, `scope` is a wrapper in the site's own page: the sets follow
 * `page.mode` and the page's `data-gg-mode`, and the site's faces are written
 * as `--bg-look-font-body` and `--bg-look-font-display`. A look with no dark
 * set is its light set in every mode.
 */
declare function embedLookCss(look: EmbedLook, scope?: string, page?: EmbedLookPage): string;

/**
 * The headless Content API contract — `/api/content/v1`, read with a per-site
 * key by a partner-built website (Sites CMS W6).
 *
 * One source for the api routes and the OpenAPI text: every response shape,
 * the site-key helpers, the entry-list cursor, and `projectDocument`, the pure
 * projection of a page's baked Puck document into the ordered `Section`s the
 * API returns.
 *
 * Responses are top-level named objects (no `{ data }` wrapper); an error is
 * `{ error, code }`. Every link carries its typed target and a resolved `url`
 * (absolute for an external address, path-absolute for the site's own).
 *
 * Money and consent never pass through partner code: a compliance module
 * (donate, form, poll, petition, store, event, calendar, signup, advocacy,
 * frames)
 * projects to an embed of the module BackGold renders. A keyed read (a
 * partner's, a custom site's, a headless site's) never receives the module's
 * fields, form ids, consent copy, amounts or markup. BackGold's own template
 * Worker, reading a site in template mode with no key, receives the rendered
 * module beside the embed (`SiteModule`): BackGold's markup to place as it is,
 * never the fields to draw a form of its own from.
 */

/** The Content API mount. */
declare const CONTENT_API_PREFIX = "/api/content/v1";
/** The most days a GET /events window spans, first and last included: six weeks, a month grid's whole face. */
declare const EVENTS_WINDOW_MAX_DAYS = 42;
/** Every error the Content API answers with. */
interface ContentApiError {
    error: string;
    code: string;
}
/** The legal line a partner site must show. `required` is always true. */
interface ContentApiLegal {
    disclaimer: string | null;
    required: true;
}
/**
 * BackGold's page-view reporting for a site drawn from this API: what a
 * browser needs to report a page view to the organization's Reports, as a
 * hosted page does.
 */
interface SiteAnalytics {
    provider: 'posthog';
    /** The BackGold project token: public, as every hosted page carries it. */
    key: string;
    /** The api's ingest proxy: the address events are posted to. */
    ingest: string;
    /** The group every event is filed under: the organization's id. */
    group: {
        organization: string;
    };
    /** The site's id, stamped on every event. */
    site_domain_id: string;
    /** The deploy that answered: development, staging or production. */
    environment: string;
}
interface SiteResponse {
    site: {
        id: string;
        name: string | null;
        /** The site's host: its domain, the organization's platform host for the org-host site, or a convention site's platform address while its own domain is not verified. */
        domain: string;
        mode: SiteMode;
        favicon_url: string | null;
        /**
         * The content of the site's `<meta name="facebook-domain-verification">`
         * tag: the site's own value, else its organization's; null when neither
         * has one (draw no tag).
         */
        meta_domain_verification: string | null;
        pack: string | null;
        style: string | null;
        /** The saved theme the site wears, resolved; null when it wears its palette. */
        theme: SiteTheme | null;
        brand: {
            logo_url: string | null;
            primary_color: string | null;
            secondary_color: string | null;
            accent_color: string | null;
            palette_id: string | null;
        };
        social: Array<{
            platform: string;
            url: string;
        }>;
        seo: {
            title: string | null;
            description: string | null;
        };
        /** The site's header and footer as its operator set them up (its header and footer sections). */
        chrome: SiteChromeResponse;
        /**
         * The one event the site is about (a convention site, 0817): its slug,
         * which GET /events/:slug and its convention read take. Null on every
         * other site, and while the bound event has no public page (a draft,
         * cancelled or members-only event).
         */
        event: {
            slug: string;
        } | null;
    };
    /** The site's areas in Areas-screen order (0458). */
    areas: SiteArea[];
    legal: ContentApiLegal;
    version: number;
    /** The organization's name, for the words a site draws around a members or tag rule ("Members of <org>"). */
    org_name: string;
    /**
     * The organization's own public address (its designated site's verified
     * domain, else its platform host), for a link back to the organization;
     * null on the organization's home site itself and when it has no address.
     */
    org_url: string | null;
    /**
     * BackGold's page-view reporting, on a template site in a deploy that
     * reports (production); null on every other site and deploy, and on a
     * preview link's read. A site that gets the block reports its page views
     * with it; there is no switch.
     */
    analytics: SiteAnalytics | null;
}
/**
 * GET /preview/:token for a `site` token: the whole site as it stands. The
 * Worker draws the link's `path` in preview mode, sending the token as
 * PREVIEW_HEADER on every read; `site` is GET /site read that way.
 */
interface SitePreviewResponse {
    kind: 'site';
    site: SiteResponse;
}
/** One link on the footer's bottom row (privacy, terms, bylaws). */
interface SiteChromeLink {
    label: string;
    url: string;
}
/**
 * The footer's closing call (its `closing` layout): a band over the columns
 * with a headline, a line, an italic tagline, up to two buttons and a photo
 * behind. Null unless the layout is `closing` and a headline was written.
 */
interface SiteChromeClosing {
    headline: string;
    body: string | null;
    tagline: string | null;
    image_url: string | null;
    /** The buttons that have both a label and an address, in order. */
    buttons: SiteChromeLink[];
}
/**
 * The header and footer as the operator set them up in BackGold. The menus
 * they hold come from `/menus/primary`, `/menus/footer` and `/menus/utility`,
 * the social links and the legal line from `/site`; this is the rest: each
 * part's layout (one of SITE_CHROME_LAYOUTS, the stored choice when it is
 * one, else the first), whether the header sets the name beside the logo,
 * and the footer's own words.
 */
interface SiteChromeResponse {
    header: {
        layout: SiteHeaderLayout;
        /**
         * True when the operator asked for the site's name in type beside the
         * organization's logo; false (the default) draws the logo alone. A site
         * with no logo draws its name whatever this says.
         */
        show_name: boolean;
    };
    footer: {
        layout: SiteFooterLayout;
        /** The short line under the organization's name. */
        blurb: string | null;
        /** The postal address; newlines break lines. */
        address: string | null;
        /**
         * The phone line. The footer's contact email never leaves BackGold: the
         * Content API answers with no email address at all.
         */
        phone: string | null;
        /** The bottom row's links, in order; every address safe to follow. */
        legal_links: SiteChromeLink[];
        /** The copyright line as written; null leaves it to the site ("© year name"). */
        copyright: string | null;
        closing: SiteChromeClosing | null;
    };
}
/** One of a site's areas: its name, and its key (the name in code, which never changes). */
interface SiteArea {
    key: string;
    name: string;
}
/**
 * One reusable section meant for an area of the page, entry or list it came
 * with. `from` and `until` are UTC instants (null when unset): show the item
 * between them, decided when the page is viewed. An item whose `until` has
 * passed is never sent; one whose `from` is ahead is.
 */
interface AreaItem {
    key: string;
    label: string;
    from: string | null;
    until: string | null;
    sections: Section[];
}
/** Every area of the site by its key, each an ordered list (empty when nothing shows there). */
type Areas = Record<string, AreaItem[]>;
/** GET /areas?holds= — the areas for a route of yours with no BackGold page, described by the modules it holds. */
interface AreasResponse {
    areas: Areas;
}
/** A theme mode's five seed colours (`#rrggbb`; the four optional ones may be null). */
interface SiteThemeColors {
    primary: string;
    secondary: string | null;
    accent: string | null;
    bg: string | null;
    backdrop: string | null;
}
/**
 * A theme mode's resolved palette tokens, every value a `#rrggbb` or
 * `#rrggbbaa` hex: the values a baked page's CSS custom properties carry
 * (`accent_text` is `--accent-text`).
 */
interface SiteThemeTokens {
    bg: string;
    surface: string;
    surface_2: string;
    ink: string;
    muted: string;
    faint: string;
    line: string;
    line_strong: string;
    accent_1: string;
    accent_2: string;
    accent_text: string;
    accent_ink: string;
    accent_soft: string;
    accent_line: string;
    hero_1: string;
    hero_2: string;
    map_open: string;
    map_open_h: string;
    map_stroke: string;
}
/** One of a theme's two faces: what to name in CSS and the woff2 files to load. */
interface SiteThemeFont {
    /** The family name as the face's @font-face rules declare it. */
    family: string;
    /** The full CSS font-family stack, fallbacks included. */
    stack: string;
    /** builtin: a BackGold face; fontsource: an imported family; system: no download. */
    source: 'builtin' | 'fontsource' | 'system';
    /** Absolute woff2 addresses by weight; empty for a system face. */
    files: Array<{
        weight: number;
        url: string;
    }>;
}
/** A saved theme, resolved: what a baked page of the site wears. */
interface SiteTheme {
    id: string;
    name: string;
    heading_transform: 'none' | 'uppercase';
    /** The heading weight actually used (snapped to one the face ships). */
    heading_weight: number;
    radius_px: number;
    light: {
        colors: SiteThemeColors;
        tokens: SiteThemeTokens;
    };
    dark: {
        colors: SiteThemeColors;
        tokens: SiteThemeTokens;
    };
    fonts: {
        heading: SiteThemeFont;
        body: SiteThemeFont;
    };
    /** Absolute address of GET /site/theme.css: the @font-face rules and both modes' custom properties. */
    css_url: string;
}
/**
 * Where a menu item points, by kind; only the fields its kind uses are set.
 * `content_list` carries `type_key`; `entry` carries `type_key` and
 * `entry_slug`; `term` carries `taxonomy` (`category`, `tag`, …) and
 * `term_slug`; `blog`, `donate`, `events`, `store` and `group` carry only
 * `kind`.
 */
interface MenuTarget {
    kind: SiteNavItemType;
    page_id?: string;
    slug?: string;
    url?: string;
    anchor?: string;
    entry_slug?: string;
    type_key?: string;
    term_slug?: string;
    taxonomy?: string;
}
/** One page a Shows on rule names: its id and its address on the site. */
interface MenuShowsOnPage {
    id: string;
    url: string;
}
/**
 * Where the site's owner wants a link to show, as data for whoever draws the
 * page to follow, bend or ignore: on every page; only on (or on every page
 * but) the pages listed; or only on pages that take donations (each page
 * response's `takes_donations`). A group, and a campaign's form under its
 * dropdown, always read `every_page`.
 */
type MenuShowsOn = {
    rule: Extract<SiteNavShowsOn, 'every_page' | 'donation_pages'>;
} | {
    rule: Extract<SiteNavShowsOn, 'only_pages' | 'except_pages'>;
    pages: MenuShowsOnPage[];
};
interface MenuItem {
    id: string;
    label: string;
    kind: SiteNavItemType;
    target: MenuTarget;
    /**
     * Resolved address; null for a group without a page of its own. A
     * donate/events/store link is the site's own page of that kind when it holds
     * one, else the home site's, else the organization's door.
     */
    url: string | null;
    external: boolean;
    /** True on the one link the header draws as its button. */
    header_button: boolean;
    shows_on: MenuShowsOn;
    children: MenuItem[];
}
interface MenuResponse {
    menu: {
        key: SiteMenuKey;
    };
    items: MenuItem[];
}
interface PageSummary {
    id: string;
    slug: string;
    title: string | null;
    url: string;
    is_home: boolean;
    published_at: string | null;
    updated_at: string;
    /** Whether the page holds a section that takes donations (a `donation_pages` link shows on it). */
    takes_donations: boolean;
}
interface PagesResponse {
    pages: PageSummary[];
}
interface PageResponse {
    page: {
        id: string;
        slug: string;
        title: string | null;
        url: string;
        is_home: boolean;
        published_at: string | null;
        /** Whether the page holds a section that takes donations (a `donation_pages` link shows on it). */
        takes_donations: boolean;
        meta: {
            title: string | null;
            description: string | null;
            image_url: string | null;
        };
    };
    sections: Section[];
    areas: Areas;
    legal: ContentApiLegal;
}
/** A section's ground role (the §56 band vocabulary of packages/site). */
declare const SECTION_BANDS: readonly ["plain", "tint", "panel", "wash", "contrast"];
type SectionBand = (typeof SECTION_BANDS)[number];
/** A section's geometry. */
declare const SECTION_BLEEDS: readonly ["full", "contained"];
type SectionBleed = (typeof SECTION_BLEEDS)[number];
/**
 * The layouts CONTRACT.md §2 names for every section type with a variant key
 * (the prop CONTENT_API_BLOCKS names as its `variant`), in §2's order. A
 * template draws the one it was given; BackGold's hosted renderer draws the
 * ones it has and its default for the rest. The site's page schema accepts
 * exactly these values and its editor offers them, so a stored layout the
 * contract names is never refused.
 */
declare const SECTION_LAYOUTS: {
    readonly Hero: readonly ["centered", "split", "overlap", "cover", "statement", "donate", "video", "rotating", "portrait", "field", "colonnade", "two_inks", "sunburst", "name_across", "marked", "press_play", "printed", "cut_paper", "tag", "shop_front"];
    readonly About: readonly ["right", "left", "letter", "portrait", "books"];
    readonly Issues: readonly ["cards", "steps", "numbered", "rows", "checklist", "tabs", "drawer"];
    readonly StatCards: readonly ["row", "ribbon", "feature", "wall", "archive"];
    readonly Cta: readonly ["card", "banner", "strip", "photo"];
    readonly QuoteStrip: readonly ["row", "single", "ticker", "logos", "carousel", "wall"];
    readonly Map: readonly ["directory", "map", "bar"];
    readonly VideoEmbed: readonly ["auto", "landscape", "portrait", "square"];
    readonly PdfEmbed: readonly ["short", "medium", "tall", "card"];
    readonly QuickDonate: readonly ["grid", "hero", "bar", "jar", "band", "ladder"];
    readonly VoterTools: readonly ["register", "polling", "dates"];
    readonly SampleBallot: readonly ["slate", "cards", "measures"];
    readonly Scorecard: readonly ["table", "grades", "promise"];
    readonly Faq: readonly ["accordion", "topics", "cards"];
    readonly Comparison: readonly ["table", "cards", "spectrum"];
    readonly Stories: readonly ["spotlight", "cards", "timeline"];
    readonly ShareKit: readonly ["cards", "strip", "compact"];
    readonly Financials: readonly ["bars", "donut", "table"];
    readonly Services: readonly ["packages", "list", "compare", "programs"];
    readonly CaseStudies: readonly ["featured", "grid", "beforeafter"];
    readonly Resources: readonly ["library", "featured", "band"];
    readonly Pathways: readonly ["doors", "tabs", "quiz"];
    readonly Portfolio: readonly ["grid", "featured", "strip"];
    readonly MediaKit: readonly ["kit", "speaker", "press"];
    readonly Progress: readonly ["bar", "ring", "compact", "match"];
    readonly Countdown: readonly ["banner", "tiles", "inline"];
    readonly EventsList: readonly ["list", "cards", "agenda", "compact", "calendar", "shifts", "week", "cohorts", "map"];
    readonly MovementTicker: readonly ["ticker", "list"];
    readonly Blog: readonly ["cards", "list", "feature"];
    readonly Collection: readonly ["cards", "list", "compact", "feature", "library", "shelves", "outline"];
    readonly ContentPost: readonly ["card", "banner", "player", "theater", "prose"];
    readonly PlatformPlanks: readonly ["numbered", "columns", "longread"];
    readonly CandidateRoster: readonly ["cards", "ballot", "compact"];
    readonly TeamGrid: readonly ["grid", "board", "list"];
    readonly Membership: readonly ["card", "tiers", "compare"];
    readonly Booking: readonly ["cards", "list"];
    readonly Classroom: readonly ["grid", "list"];
    readonly Course: readonly ["syllabus", "outline"];
    readonly Lesson: readonly ["player", "reading"];
    readonly ConventionPackages: readonly ["cards", "full"];
    readonly ConventionProgram: readonly ["teaser", "full"];
    readonly ConventionSpeakers: readonly ["strip", "grid"];
    readonly ConventionRegister: readonly ["band", "frame"];
    readonly Donate: readonly ["form", "story"];
    readonly SignupCapture: readonly ["card", "band", "inline"];
    readonly FormBlock: readonly ["card", "wide"];
    readonly PollBlock: readonly ["card"];
    readonly Petition: readonly ["none", "image", "map", "coverage", "landing", "count"];
    readonly Store: readonly ["grid", "featured"];
    readonly Event: readonly ["detail", "card"];
    readonly Calendar: readonly ["month", "agenda", "split"];
    readonly SocialFrame: readonly ["ring", "lower_third", "corner", "countdown"];
    readonly Advocacy: readonly ["full", "compact"];
};
type SectionLayoutType = keyof typeof SECTION_LAYOUTS;
/**
 * The convention sections (CONTRACT §2, added 2026-12-08): a convention
 * site's pages, each drawn by a template from the event the site is bound
 * to. The composer offers them only on such a site.
 */
declare const CONVENTION_SECTION_TYPES: readonly ["ConventionHero", "ConventionFacts", "ConventionPackages", "ConventionProgram", "ConventionSpeakers", "ConventionSponsors", "ConventionRegister", "ConventionPages"];
/**
 * The section types a template draws and BackGold's hosted renderer does not
 * (CONTRACT §2: the political sections, added 2026-10-13, the services
 * sections, added 2026-10-14, ShareKit and Financials, sections batch 3,
 * added 2026-10-14, the academy's, added 2026-10-18, the convention
 * sections, added 2026-12-08, and Locations, added 2026-12-18). The hosted page
 * draws each as one plain section (packages/site TemplateSection.tsx), and the
 * builder offers them only on a site drawn by a template or built elsewhere.
 */
declare const TEMPLATE_SECTION_TYPES: readonly ["QuickDonate", "VoterTools", "SampleBallot", "Scorecard", "Membership", "Faq", "Comparison", "Stories", "ShareKit", "Financials", "Services", "CaseStudies", "Resources", "Pathways", "Portfolio", "MediaKit", "Booking", "Classroom", "Course", "Lesson", "Locations", "ConventionHero", "ConventionFacts", "ConventionPackages", "ConventionProgram", "ConventionSpeakers", "ConventionSponsors", "ConventionRegister", "ConventionPages"];
type TemplateSectionType = (typeof TEMPLATE_SECTION_TYPES)[number];
type SectionLayout<T extends SectionLayoutType> = (typeof SECTION_LAYOUTS)[T][number];
/**
 * The layouts of the two site parts every site has (CONTRACT.md §2 Chrome,
 * the A12 board's site parts), default first: the header (`SiteNav`, the
 * site's header section) and the footer (`Footer`, its footer section). The
 * choice is stored on the chrome block's `layout` and carried to a template
 * as `/site`'s `chrome`; a template draws the ones its manifest lists and its
 * own default for the rest, BackGold's hosted renderer draws `bar` and the
 * three footers it has (`giving` is template-drawn: the columns with a donate
 * strip across the top). The Above-the-footer area always draws above the
 * footer, as board A1 draws it; no footer layout takes it in.
 */
declare const SITE_CHROME_LAYOUTS: {
    readonly header: readonly ["bar", "centered"];
    readonly footer: readonly ["columns", "closing", "compact", "giving"];
};
type SiteHeaderLayout = (typeof SITE_CHROME_LAYOUTS.header)[number];
type SiteFooterLayout = (typeof SITE_CHROME_LAYOUTS.footer)[number];
/**
 * Where a section's link points. 'surface' is a surface BackGold serves itself
 * (donate, join, store, events, …), and `path` is the path as authored. A
 * surface's name is a 'page' link when the site holds its own page at that
 * address (ProjectDocumentContext.sitePages). Any other bare
 * surface path resolves per site (ProjectDocumentContext.surfaceUrls): the
 * site's own page of that kind when it holds one, else the home site's, else
 * the organization's door; `/join` is always the membership checkout. A deeper
 * path (`/donate/give`, `/events/<slug>`) is on the org's platform host.
 */
interface SectionLinkTarget {
    kind: 'page' | 'section' | 'external' | 'surface';
    slug?: string;
    anchor?: string;
    /**
     * An external target's address; on a page or surface link, the address as
     * the author wrote it when that was absolute on the site's own host.
     */
    url?: string;
    surface?: BackgoldSurfacePath;
    path?: string;
}
interface SectionLink {
    label: string;
    target: SectionLinkTarget;
    url: string;
    /** The button treatment the author picked for a link in a list (Issues: primary, outline, ghost). */
    style?: string;
}
/** One authored choice of a section: an enum value as stored, a number or a switch. */
type SectionOption = string | number | boolean;
interface SectionMedia {
    url: string;
    alt?: string;
}
/** A data-bound section's rows: what the module lists, ids and public fields only. */
interface SectionData {
    source: string;
    items: unknown[];
    /** A Petition section's petition (ProjectDocumentContext `petitions`); null
     *  when it names none that is public. On no other section. */
    petition?: SectionPetition | null;
}
/**
 * The petition a Petition section frames, so a template can draw its words
 * beside the sign sheet: never who signed. `text_html` is the petition's
 * text as the sheet draws it (packages/site statementHtml: a <p> per
 * paragraph, links in a new tab, everything typed escaped); '' when it has
 * none. `signature_count` is the count when the page was read. `open` is false once
 * it is closed: its frame then draws the closed card, with no form.
 */
interface SectionPetition {
    slug: string;
    title: string;
    text_html: string;
    addressed_to: string | null;
    signature_count: number;
    /** Whether it takes signatures. */
    open: boolean;
    goal: number | null;
    /** The petition's share picture in each shape (routes/petitions-public.ts): a PNG with the count and the title on it, at an address that changes with the count. */
    share_pictures: Record<PetitionPictureFormat, string>;
}
/**
 * How a compliance module renders on a partner site: the iframe of the module
 * BackGold serves, and the loader script for a partner who lets BackGold
 * build the frame — the script fills `data-backgold-*` containers present
 * when it loads and sizes the frames it built. An iframe the partner places
 * itself is never touched by the script; the partner's page sizes it from
 * the frame's `givegold:resize` message ({ type, height }). A script-only
 * module (Advocacy) has no iframe; `mount` is the container its script fills.
 */
interface SectionEmbed {
    iframe: string | null;
    script: string;
    mount?: Record<string, string>;
}
/** A module BackGold renders, for BackGold's own template Worker to place in its page with no frame. */
interface SiteModule {
    /** The module's markup, its component styles included. BackGold rendered it; the site places it unescaped. */
    html: string;
    /**
     * The stylesheet that dresses an in-page module in the page's look: it reads the
     * `--bg-look-*` properties from the wrapper the site puts around the module
     * (`.bg-module[data-bg-look]`, the module's markup directly inside it).
     * The same text for every module of one api deploy; a page emits it once.
     */
    css: string;
    /** The runtime that runs the module: a script on the site's own host, and the page-level config it reads. */
    runtime: {
        src: string;
        config: Record<string, unknown>;
    };
}
interface Section {
    /** The block's Puck id. */
    id: string;
    type: string;
    band: SectionBand;
    bleed: SectionBleed;
    variant: string | null;
    /**
     * Authored words by key. An empty string is a word hidden on purpose; an
     * absent key was never set, and the renderer chooses.
     */
    copy: Record<string, string>;
    media: Record<string, SectionMedia>;
    links: SectionLink[];
    /**
     * The block's other authored choices (columns, counts, switches, its anchor
     * id), as stored: never an id, a slug of an internal record, a url or a secret.
     * projectDocument sets it on every section; a section built elsewhere may
     * leave it out.
     */
    options?: Record<string, SectionOption>;
    data?: SectionData;
    embed?: SectionEmbed;
    /**
     * The module `embed` frames, rendered, for BackGold's own template Worker to
     * place in the page. Absent on every keyed read; a section without one is
     * drawn from `embed`.
     */
    module?: SiteModule | null;
    /** Set when the block came from a synced site section placed on the page. */
    section_ref?: {
        key: string;
        label: string;
    };
}
interface SectionsResponse {
    section: {
        key: string;
        label: string;
        kind: SiteSectionKind | null;
        role: SiteSectionRole | null;
    };
    sections: Section[];
}
interface ContentTypeField {
    key: string;
    label: string;
    kind: ContentFieldKind;
    required: boolean;
    choices?: string[];
}
interface ContentTypeSummary {
    key: string;
    singular_label: string;
    plural_label: string;
    routable: boolean;
    /**
     * Where the type's entries live on the site (`/<url_base>/<slug>`): the
     * org's blog base for the three blog built-ins (post, podcast and video
     * share it), the type's own address for any other routable type, null for
     * a type with no pages.
     */
    url_base: string | null;
    built_in: boolean;
    /**
     * The list the type's entries are listed in together with other types':
     * `blog` for the three blog built-ins, which list together at their shared
     * url_base; null for every other type, which lists alone.
     */
    index: 'blog' | null;
    fields: ContentTypeField[];
}
interface TypesResponse {
    types: ContentTypeSummary[];
}
interface EntryTerm {
    taxonomy: string;
    slug: string;
    label: string;
}
interface EntryAuthor {
    slug: string;
    display_name: string;
    avatar_url: string | null;
    link_url: string | null;
    role: BylineRoleLabel;
}
interface Entry {
    id: string;
    slug: string;
    type: string;
    title: string;
    summary: string | null;
    url: string | null;
    hero: {
        url: string;
    } | null;
    media_url: string | null;
    publish_at: string | null;
    updated_at: string;
    terms: EntryTerm[];
    authors: EntryAuthor[];
    /** Preview only: the entry's state ('draft' or 'published'). */
    status?: string;
    /**
     * Only on a list read with `?include=fields`: the entry's field values by
     * key, as its detail carries them (EntryDetail.fields; `{}` when the entry
     * is locked for this reader), so a site builds an index of a type one page
     * at a time instead of one detail read per entry. Absent on every other
     * list read.
     */
    fields?: Record<string, unknown>;
    /**
     * Who may open the entry (0552): its own rule, or the one it follows. Read
     * through a course, a lesson with no rule of its own follows the course;
     * read anywhere else, an entry with no rule of its own that sits in
     * published courses opens for a reader who qualifies for one of them (and
     * reports the rule that opened it, else the strictest), and any other is
     * public.
     */
    access: ContentAccessLevel;
    /**
     * True when this reader may not open the entry: the media (and on a detail
     * the body and fields) are withheld and `lock` says why. A public entry is
     * never locked, and neither is a preview.
     */
    locked: boolean;
    lock: EntryLock | null;
    /** A video's running time in seconds, when the upload, the YouTube import or the author said. */
    duration_seconds: number | null;
    /** A video's number in its show, 1 or more; null when the author gave none. */
    episode_number: number | null;
    /**
     * The copies of an uploaded video (media-renditions.ts), each the media
     * file's address with `?size=`: 720p for a narrow viewport, 1080p for a wide
     * one; a size the source was too small for is null. Null when the entry's
     * media is not an uploaded file, the copies are not ready, or the entry is
     * locked for this reader. The original stays at `media_url`.
     */
    renditions: EntryRenditions | null;
}
interface EntryRenditions {
    '720': string | null;
    '1080': string | null;
}
interface EntryDetail extends Entry {
    /** Empty markdown when the entry is locked for this reader. */
    body: {
        markdown: string;
    };
    /** `{}` when the entry is locked for this reader. */
    fields: Record<string, unknown>;
}
/** Why an entry is locked for this reader: the door the site draws. */
interface EntryLock {
    reason: Exclude<ContentAccessLevel, 'public'>;
    /** The tag's name when the reason is `tag`, else null. */
    tag_label: string | null;
    /** The org's name, for "Join <org> to watch" and "members of <org>". */
    org_name: string;
}
interface EntriesResponse {
    entries: Entry[];
    next_cursor: string | null;
    /** The areas of the type's list page. */
    areas: Areas;
}
interface EntryResponse {
    entry: EntryDetail;
    areas: Areas;
}
declare const VISITOR_COOKIE = "bg_visitor";
/**
 * The cookie a claimed guest pass rides in, on the organization's own host
 * (HttpOnly, Secure, host-only, SameSite=Lax, Path=/): its own name and its
 * own token (packages/api/src/lib/guest-claim-token.ts), never a visitor. The
 * Content API never reads it.
 */
declare const GUEST_CLAIM_COOKIE = "bg_guest";
declare const VISITOR_HEADER = "X-BackGold-Visitor";
/**
 * The header a template site's Worker sends on its first-party reads while it
 * draws a site preview: the preview link's `site` token. With a valid token
 * for the site the read is for, the read is a preview read (drafts as they
 * stand, the site's bound event whatever its status); otherwise it is ignored.
 */
declare const PREVIEW_HEADER = "X-BackGold-Preview";
declare const VISITOR_RENEW_HEADER = "X-BackGold-Visitor-Renew";
declare const VISITOR_TOKEN_TTL_SECONDS: number;
declare const VISITOR_RENEW_WINDOW_SECONDS: number;
/**
 * A path on a template or custom site's own host, as a sign-in returns to it
 * and a check-in link lands on it: absolute, one leading slash, no query.
 */
declare const SITE_RETURN_PATH_RE: RegExp;
/** The path on the site's own host that redeems the portal's hand-off code. */
declare const VISITOR_RETURN_PATH = "/_backgold/visitor";
/** The path on the site's own host that signs the visitor out of the site. */
declare const VISITOR_SIGN_OUT_PATH = "/_backgold/sign-out";
/** The path on the site's own host that sends the visitor to the portal's door. */
declare const VISITOR_SIGN_IN_PATH = "/_backgold/sign-in";
/** The path on the site's own host the lesson page posts progress to. */
declare const VISITOR_PROGRESS_PATH = "/_backgold/progress";
interface Visitor {
    first_name: string | null;
    email: string;
    /** An active membership of the site's org. */
    member: boolean;
}
/** GET /visitor: who the token is; `visitor: null` without a valid token. */
interface VisitorResponse {
    visitor: Visitor | null;
}
/** POST /visitor/exchange { code } (first-party, or a secret key from a server): the hand-off code the portal minted for this site. */
interface VisitorExchangeRequest {
    code: string;
}
interface VisitorExchangeResponse {
    token: string;
    expires_at: string;
    visitor: Visitor;
}
/** This visitor's place in a course; null for a reader with no visitor. */
interface CourseProgress {
    /** Lessons this visitor finished. */
    completed: number;
    /** Lessons in the course. */
    total: number;
    /** Lessons this visitor can open (a members lesson counts for members only). "Finished" means completed === openable. */
    openable: number;
    /** Seconds left in the openable lessons not yet finished; null when no lesson carries a length. */
    seconds_left: number | null;
    /** The next unfinished lesson this visitor can open, or null. */
    next_lesson_slug: string | null;
}
interface CourseSummary {
    id: string;
    slug: string;
    title: string;
    summary: string | null;
    url: string;
    hero: {
        url: string;
    } | null;
    publish_at: string | null;
    updated_at: string;
    access: ContentAccessLevel;
    locked: boolean;
    lock: EntryLock | null;
    lesson_count: number;
    /** The lessons' lengths added up; null when none carries one. */
    total_seconds: number | null;
    progress: CourseProgress | null;
}
interface CourseLesson {
    id: string;
    slug: string;
    title: string;
    summary: string | null;
    /** The lesson's address under its course: /<courses base>/<course>/<lesson>. */
    url: string;
    hero: {
        url: string;
    } | null;
    duration_seconds: number | null;
    position: number;
    access: ContentAccessLevel;
    locked: boolean;
    lock: EntryLock | null;
    /** This visitor finished it; false without a visitor. */
    completed: boolean;
    /** When this visitor finished it; null when they have not, or without a visitor. */
    completed_at: string | null;
    /** Where this visitor stopped, in seconds; null without a visitor or a saved place. */
    position_seconds: number | null;
}
/**
 * A file a course or a lesson hands its students (a handout, a worksheet, the
 * slides): a file of the organization's library, in the order the
 * organization set.
 */
interface Material {
    /** The name to show: the one the organization gave it, else the file's own name. */
    title: string;
    /** The file itself. */
    url: string;
    file_name: string;
    /** The file's type, e.g. application/pdf. */
    content_type: string;
    size_bytes: number;
}
interface CourseDetail extends CourseSummary {
    body: {
        markdown: string;
    };
    lessons: CourseLesson[];
    /** The course's own materials; empty when the course is locked for this reader. */
    materials: Material[];
}
interface CoursesResponse {
    courses: CourseSummary[];
    next_cursor: string | null;
    areas: Areas;
}
interface CourseResponse {
    course: CourseDetail;
    areas: Areas;
}
/** GET /courses/:slug/:lesson: the lesson as this reader may see it, in its course. */
interface LessonResponse {
    /** The video entry: the teaser when locked (empty body, no media_url, `lock` set), else whole. */
    lesson: EntryDetail;
    /** The lesson's own materials; empty when the lesson is locked for this reader. */
    materials: Material[];
    course: CourseDetail;
    previous: Pick<CourseLesson, 'slug' | 'title' | 'url'> | null;
    next: Pick<CourseLesson, 'slug' | 'title' | 'url'> | null;
    areas: Areas;
}
/** POST /courses/:slug/:lesson/progress with a visitor: the upsert. Either field alone is fine. */
interface LessonProgressRequest {
    completed?: boolean;
    position_seconds?: number;
}
interface LessonProgressResponse {
    progress: {
        completed: boolean;
        completed_at: string | null;
        position_seconds: number | null;
    };
    course: CourseProgress;
}
/**
 * One upcoming event as an EventsList section's data row carries it (the
 * block's row fields in CONTENT_API_BLOCKS), and as GET /events lists it.
 * `url` and `tickets_url` are the event's own page on BackGold.
 *
 * A read that asks with `?shared=1` also carries the events connected
 * organizations share and this one lists on its site. Such a row has
 * `shared_by`, and its `url` is the page on that organization's own address:
 * a site links out to it, since GET /events/:slug does not answer for it.
 */
interface EventsListRow {
    id: string;
    title: string;
    starts_at: string;
    ends_at: string | null;
    /** The event's IANA zone; null when it has none. */
    timezone: string | null;
    location: string | null;
    is_virtual: boolean;
    /** The event's type key (`rally`, `convention`, `fundraiser`, `blank`). */
    type: string | null;
    registration_closed: boolean;
    url: string | null;
    /** True when the event has a live ticket type priced above zero and its registration is open. */
    sells_tickets: boolean;
    /** The event's own page when it sells tickets; null when it does not. */
    tickets_url: string | null;
    /** The event's pinned location, for a map; null when it has none (sections batch 3, 2026-10-14). */
    lat: number | null;
    lng: number | null;
    /** The name of the organization that shares the event; absent on the org's own, and on every read without `shared=1`. */
    shared_by?: string;
}
/** An event type with at least one upcoming event (in a window: one event in it), and how many. */
interface EventTypeSummary {
    key: string;
    label: string;
    upcoming: number;
}
/**
 * GET /events — the org's upcoming public events, soonest first, one page at
 * a time. `types` counts every upcoming event by type, whatever `?type=`
 * narrowed the page to. With `?from=&to=` (a window of at most 42 days) the
 * list is instead every public event starting inside the window, ended ones
 * included, and `types` counts those. With `?shared=1` the list and the
 * counts also take in the events shared with the org that it lists on its
 * site (an ended one only when its organization shares past events).
 */
interface EventsResponse {
    events: EventsListRow[];
    types: EventTypeSummary[];
    next_cursor: string | null;
}
/** One event's live counts: confirmed seats, and seats left (null without a capacity). */
interface EventLiveCounts {
    id: string;
    going: number;
    seats_left: number | null;
}
/** GET /events/live?ids= — live counts for the named events; an id the site cannot read is omitted. Never versioned. */
interface EventsLiveResponse {
    events: EventLiveCounts[];
}
/** One of a listing's photos, as the public photo route serves it. */
interface ProductPhoto {
    url: string;
}
/** A tag on a listing: the term's taxonomy, slug and label. */
type ProductTerm = EntryTerm;
/**
 * A node of a listing's department path (root first). `category_page` is
 * false when the department's storefront page is switched off: GET /products
 * does not list it and `?department=<its slug>` answers no listings, so a site
 * names it without linking it.
 */
interface ProductDepartmentTerm extends EntryTerm {
    category_page: boolean;
}
/** A collection a listing is in, as its page is addressed. */
interface ProductCollectionRef {
    slug: string;
    title: string;
}
/**
 * One sellable unit of a listing (ruling 2: every unit is an item with its
 * own SKU, UPC and stock). `availability` is the word, never a count. The
 * price is the one built; the island's live read wins when it differs.
 */
interface ProductItem {
    id: string;
    name: string;
    sku: string | null;
    /** The GTIN the structured data carries. */
    upc: string | null;
    price_cents: number;
    compare_at_cents: number | null;
    availability: ProductAvailability;
}
/**
 * One listing as GET /products lists it and as a collection's grid carries
 * it. `url` is the listing's page on the site (`/store/<slug>`), the one the
 * site builds; `buy_url` is the page on BackGold where the cart and checkout
 * live, for a site that builds no island.
 */
interface ProductSummary {
    id: string;
    slug: string;
    name: string;
    /** The grid copy, plain text; null when the listing has none. */
    short_description: string | null;
    url: string;
    buy_url: string;
    photos: ProductPhoto[];
    /** The least and greatest item prices; equal for a single-item listing. */
    price_from_cents: number;
    price_to_cents: number;
    /** The best word across the listing's items: in_stock if any item is, else low, preorder, out. */
    availability: ProductAvailability;
    /** The department path, root first; empty for an unclassified listing. */
    department: ProductDepartmentTerm[];
    tags: ProductTerm[];
    collections: ProductCollectionRef[];
    /** `service` for an offering with nothing to ship; null otherwise. */
    offering_kind: string | null;
    /** True when buying the listing ships something (a physical item that is not a service). */
    ships: boolean;
    /**
     * True when buying the listing is a political contribution: its compliance
     * treatment is full_price (the whole price) or above_cost (the markup over
     * cost). False for commercial and for a listing with no treatment chosen.
     * A site says so before the buyer adds it to the cart, and the shop page
     * when any listing on it does.
     */
    counts_as_contribution: boolean;
    updated_at: string;
}
/** One attribute the listing's department asks for, with the listing's value. */
interface ProductAttribute {
    key: string;
    label: string;
    kind: StoreAttributeKind;
    value: string | string[] | boolean | null;
}
/** The listing's SEO fields; each falls back to the listing's own name, short copy and first photo. */
interface ProductSeo {
    title: string;
    description: string | null;
    image_url: string | null;
}
/** GET /products/:slug — the listing for its own page. */
interface ProductDetail extends ProductSummary {
    /** The long copy as sanitized HTML; empty when the listing has none. */
    description_html: string;
    /** The listing's manufacturer (an archived one still names it); null when it has none. */
    manufacturer: {
        name: string;
    } | null;
    /**
     * Where the order goes: `buyer` (ships to the buyer, or nothing to ship),
     * `store` (picked up at the store), `third_party` (ships to a licensed
     * dealer the buyer names at checkout). One value, never a choice.
     */
    ship_to: ProductShipTo;
    items: ProductItem[];
    attributes: ProductAttribute[];
    seo: ProductSeo;
    /** A schema.org Product (with its offers), ready to serialize into the page. */
    structured_data: Record<string, unknown>;
    /** Other listings from the same collections, at most eight. */
    related: ProductSummary[];
}
/**
 * A department node with its published-listing count, for the storefront's
 * rail. Only departments whose storefront page is on are listed; `parent_id`
 * names the nearest listed ancestor (null for none), so a node under a
 * department whose page is off hangs from the department above that one.
 */
interface ProductDepartment {
    id: string;
    slug: string;
    label: string;
    parent_id: string | null;
    position: number;
    /** Published listings in this node and its descendants. */
    count: number;
}
/** One value a facet offers, with the listings in scope that have it. */
interface ProductFacetValue {
    /** The value as `?attr=<key>:<value>` names it: a choice's text, a number's decimal form, `true` or `false`. */
    value: string;
    /** Published listings in the page's scope with this value that match every other key's `?attr=` filter. */
    count: number;
}
/**
 * One filterable attribute on the department's path, for the storefront's
 * filter panel. Its values are counted under every OTHER key's `?attr=`
 * filter and never its own, so a chosen value's siblings keep their counts.
 * Values run by count, most first, then by text; at most
 * PRODUCT_FACET_VALUES_MAX of them.
 */
interface ProductFacet {
    key: string;
    label: string;
    kind: StoreAttributeKind;
    values: ProductFacetValue[];
}
/**
 * GET /products — the published listings, newest first, one page at a time,
 * with the department tree and the published collections the storefront's
 * rail and bands draw from. `?department=<slug>` narrows to a node and its
 * descendants; `?collection=<slug>` to a collection's members in its order;
 * `?attr=<key>:<value>` (repeatable) to listings with that filterable
 * attribute value — every key named must match, and a key named more than
 * once matches any of its values (`attr=color:red&attr=color:blue&attr=size:m`
 * is red or blue, and size m).
 *
 * `facets` answers a department page: with `?department=` naming a
 * department whose storefront page is on, one facet per filterable attribute
 * definition on its path, root first and each node's by position (a node
 * below redefining a key wins, and may turn its filtering off). A facet's
 * counts cover the department and every node under it, the collection when
 * `?collection=` names one, and every other key's `?attr=` filter; a facet
 * with no values is left out. Every page of a cursor carries the same
 * facets: they are the scope's, not the page's. Empty without
 * `?department=`.
 */
interface ProductsResponse {
    products: ProductSummary[];
    departments: ProductDepartment[];
    collections: CollectionSummary[];
    facets: ProductFacet[];
    next_cursor: string | null;
}
/** An attribute key as `?attr=` names it: a department attribute definition's key. */
declare const PRODUCT_ATTR_KEY_PATTERN: RegExp;
/** The longest value one `?attr=` may name. */
declare const PRODUCT_ATTR_VALUE_MAX = 200;
/** The most `?attr=` parameters one GET /products takes. */
declare const PRODUCT_ATTR_FILTERS_MAX = 20;
/** The most values one facet of GET /products lists: the most common first, the rest left off. */
declare const PRODUCT_FACET_VALUES_MAX = 50;
interface ProductResponse {
    product: ProductDetail;
    areas: Areas;
}
/**
 * One checkout question an item asks (products.questions_json), in the form
 * vocabulary the island renders with: the field's label, type and choices,
 * and whether it is asked once per order or once per unit in the line.
 */
interface ProductQuestion {
    label: string;
    type: string;
    required: boolean;
    options: string[] | null;
    placeholder: string | null;
    help: string | null;
    /** A `note` question's text, plain (the island escapes it and splits it into paragraphs); null for every other type. */
    body: string | null;
    /** True when a choice question (select, radio, checkboxes) takes a write-in; false otherwise. */
    allow_other: boolean;
    scope: ItemQuestionScope;
}
/**
 * One listing's live read: each item's price, compare-at price and
 * availability now, and the questions its line asks.
 */
interface ProductLive {
    id: string;
    items: Array<{
        id: string;
        price_cents: number;
        compare_at_cents: number | null;
        availability: ProductAvailability;
    }>;
    questions: ProductQuestion[];
}
/** GET /products/live?ids= — live price, availability and questions for the named listings; an id the site cannot read is omitted. Never versioned. */
interface ProductsLiveResponse {
    products: ProductLive[];
}
/** One collection as GET /collections lists it and as a product's band carries it. */
interface CollectionSummary {
    id: string;
    slug: string;
    title: string;
    /** The intro line, plain text; null when the entry has none. */
    intro: string | null;
    /** The collection's page on the site (`/collections/<slug>`). */
    url: string;
    cover: {
        url: string;
    } | null;
    /** Published listings in the collection. */
    count: number;
    updated_at: string;
}
/** GET /collections/:slug — the collection for its own page: the entry's body and the ordered grid. */
interface CollectionDetail extends CollectionSummary {
    body: {
        markdown: string;
    };
    products: ProductSummary[];
}
interface CollectionsResponse {
    collections: CollectionSummary[];
    next_cursor: string | null;
}
interface CollectionResponse {
    collection: CollectionDetail;
    areas: Areas;
}
/** What a public shift belongs to: a public event (its slug, as GET /events/:slug reads it), else `standalone` with no slug. */
interface ShiftSubject {
    kind: ShiftPublicSubjectKind;
    slug: string | null;
}
/**
 * One open volunteer shift as GET /shifts lists it. Counts only: who signed
 * up is never part of the Content API. `signup_url` is the shift's signup
 * card on BackGold (`/volunteer/<slug>` on the site's own host, or on the
 * organization's host for a headless site): a page links there.
 * `signup_embed` is the same card as a frame on the api origin
 * (`/embed/shift/<org>/<slug>`), the shape a section's `embed` carries: a
 * template frames it on its own shift page and never rebuilds the form.
 */
interface ShiftsListRow {
    id: string;
    slug: string;
    title: string;
    starts_at: string;
    ends_at: string;
    /** The organization's IANA zone: show the shift's times in it. */
    timezone: string;
    location: string | null;
    /** The organizer's notes, plain text; null when empty. */
    notes: string | null;
    /** Spots on the shift; null for no limit. */
    capacity: number | null;
    /** Signed up, confirmed and attended: the people holding a spot. */
    signed_up: number;
    waitlisted: number;
    state: ShiftPublicState;
    subject: ShiftSubject;
    /**
     * Who may open the shift's page and sign up: `public` is anyone; the other
     * levels read the site's signed-in visitor, as an entry's do. A gated shift
     * is still listed, so a page can show it and say who it is for.
     */
    access: ContentAccessLevel;
    /** Why this visitor cannot sign up yet, or null when they can (or the shift is public). */
    lock: EntryLock | null;
    signup_url: string;
    signup_embed: SectionEmbed;
    /**
     * The card `signup_embed` frames, rendered, as a section's `module` is: only
     * on the one shift BackGold's own template Worker names
     * (`?signup_module=<slug>`), and absent everywhere else. Null when that shift
     * is for some people only or its card could not be rendered: frame it.
     */
    signup_module?: SiteModule | null;
}
/** GET /shifts — the organization's open public shifts, soonest first, one page at a time. */
interface ShiftsResponse {
    shifts: ShiftsListRow[];
    next_cursor: string | null;
}
/** One shift's live counts and the state they make. */
interface ShiftLiveCounts {
    id: string;
    signed_up: number;
    waitlisted: number;
    state: ShiftPublicState;
}
/** GET /shifts/live?ids= — live counts for the named shifts; an id the site cannot read is omitted. Never versioned. */
interface ShiftsLiveResponse {
    shifts: ShiftLiveCounts[];
}
/** What a door with nothing to fill in says: a heading and a sentence or two under it, plain text. */
interface SurfaceNotice {
    heading: string;
    body: string;
}
/** Where a door stands for the visitor who opened it, and the one thing its page holds. */
type SurfaceResponse<State extends string> = {
    state: State;
    title: string;
} & ({
    module: SiteModule;
    notice: null;
} | {
    module: null;
    notice: SurfaceNotice;
});
/** GET /surfaces/run: the run-for-office door while it is open, a notice while it is closed. */
type RunSurfaceResponse = SurfaceResponse<SurfaceRunState>;
/** GET /surfaces/run/:token: the application an applicant's personal link opens; a notice once it is in, and for a link that opens nothing. */
type RunApplicationSurfaceResponse = SurfaceResponse<SurfaceRunApplicationState>;
/** GET /surfaces/policy/:kind: a policy as BackGold writes it. `html` is its body, its own h1 included, with no page around it. */
interface PolicySurfaceResponse {
    title: string;
    html: string;
}
/**
 * GET /surfaces/complete-info/:token: the form for the two details a gift is
 * missing, which needs no script; a notice once they are in, and for a link
 * that is unknown or expired. A form sent from the site's page lands back on
 * the same address, where the state is then `done`.
 */
type CompleteInfoSurfaceResponse = SurfaceResponse<SurfaceCompleteInfoState>;
/**
 * GET /surfaces/volunteer-cancel/:token: the page a shift confirmation's cancel
 * link opens, a module in every state. A cancel sent from the site's page lands
 * back on the same address with `?done=1`: pass it on (`?done=1`) and a
 * `cancelled` module thanks the volunteer, where without it the module says the
 * spot was already canceled.
 */
type VolunteerCancelSurfaceResponse = SurfaceResponse<SurfaceVolunteerCancelState>;
/**
 * The response header a template sets, to any value, on the 404 page it draws
 * itself at a door's address (`/run/<token>`, `/privacy`, …). BackGold gives
 * the visitor that page. A 404 at a door without it means the template draws no
 * such door, and BackGold answers with its own page instead.
 */
declare const DOOR_HEADER = "X-BackGold-Door";
/**
 * The header on every answer to BackGold's own template Worker (a 304 and
 * GET /site included) that names what draws its modules now: 16 hex
 * characters, the ones after `.m` in the ETag of an answer that carries any.
 * It changes when BackGold deploys a new module renderer or runtime, or
 * changes a key or address its modules run with, none of which moves
 * X-Content-Version: keep an answer, or a page drawn from one, under both. No
 * other reader is given modules, and none is sent this.
 */
declare const MODULE_VERSION_HEADER = "X-BackGold-Module-Version";
/**
 * One bill the organization put on its site, as GET /bills lists it. Bill
 * facts are the legislature's, as ComityNews reports them; `stance` is the
 * organization's when it supports or opposes the bill (the page's position
 * then leads with it, PublicBill `position`). Nothing here is proposed, and
 * nothing names who read it.
 */
interface PublicBillRow {
    /** The bill's address segment: `<session>-<type>-<number>`, lowercased (`136-hb-96`). */
    slug: string;
    /** "HB 96". */
    citation: string;
    title: string;
    chamber: ComityChamber | null;
    stage: {
        /** The stage chip's words ("Committee", "Law"). */
        label: string;
        /** The committee (step 2) or the other chamber (step 4), else null. */
        detail: string | null;
        /** 1 to 5 on the stage line, 0 for none. */
        step: BillStageStep;
    };
    /** The organization's stance in one word; null when it neither supports nor opposes the bill. */
    stance: 'support' | 'oppose' | null;
    latest_action: {
        text: string;
        at: string | null;
    } | null;
    next_hearing: {
        date: string;
        committee: string | null;
    } | null;
    /** The bill's path on the site: `/bills/<slug>`. */
    path: string;
}
/** GET /bills — the organization's published bills of its current session, newest action first, one page at a time. */
interface PublicBillsResponse {
    bills: PublicBillRow[];
    /** Published bills matching the same search. */
    total: number;
    next_cursor: string | null;
    /** "Ohio General Assembly"; null when unknown. */
    legislature: string | null;
    /** "136th General Assembly"; null when unknown. */
    session_name: string | null;
}
/** One point of a published bill's stage line. */
interface PublicBillStep {
    key: BillStepKey;
    /** "Introduced", "Committee", "Floor", the other chamber's name ("Senate"), "Governor". */
    label: string;
    state: BillPublicStepState;
    /** The step's date (YYYY-MM-DD), or the committee's name while the bill stands there; null for none. */
    note: string | null;
}
/** A primary sponsor of a published bill. */
interface PublicBillSponsor {
    name: string;
    party: string | null;
    chamber: ComityChamber | null;
    district: string | null;
}
/** One plank of the organization's platform a published position cites. */
interface PublicBillPlank {
    number: number;
    title: string;
    bearing: BillCitationBearing;
}
/**
 * The organization's position on a published bill: drawn when the
 * organization supports or opposes it, or when its read of the bill against
 * the platform it shows is confirmed; absent otherwise. The heading leads with
 * the stance ("We support HB 96", "We oppose HB 96"), else "Our read of HB
 * 96". The words are the organization's own when it wrote them, else the
 * confirmed read's rationale; a heading alone is a complete position. The
 * alignment, the planks and the platform come only from a confirmed read.
 */
interface PublicBillPosition {
    kind: BillPositionKind;
    heading: string;
    /** The position's words, as plain text (paragraphs split on blank lines); null for a heading alone. */
    words: string | null;
    /** The confirmed read's alignment; null without one. */
    alignment: BillReadAlignment | null;
    /** The alignment in words ("Aligns", "Mixed"); null without a confirmed read. */
    alignment_label: string | null;
    /** The platform's planks the confirmed read cites; empty without one. */
    planks: PublicBillPlank[];
    /** The platform the confirmed read is of, by its name; null without one. */
    platform: string | null;
    /** When the organization adopted what is shown: the words written, else the read confirmed, else the stance set. */
    adopted_at: string | null;
}
/** One published bill, as GET /bills/:slug reads it. */
interface PublicBill extends PublicBillRow {
    long_title: string | null;
    steps: PublicBillStep[];
    /** ComityNews's plain-language summary of the bill's newest print; null when it has none. */
    summary: string | null;
    sponsors: PublicBillSponsor[];
    /** The bill's page on the legislature's site. */
    source_url: string | null;
    /** The bill on ComityNews, the source of its facts and summary. */
    comity_url: string;
    position: PublicBillPosition | null;
    /**
     * The organization's contact-your-legislator page for the bill, once it is
     * published: draw it with the advocacy embed (`data-org`, `data-set`).
     */
    advocacy: {
        org_slug: string;
        set_slug: string;
    } | null;
    /**
     * Following the bill by email, while the organization lets visitors follow
     * its bills: a page draws a "Follow this bill" form that posts the visitor's
     * email and the bill's `slug` to `POST /api/public/bills/{org_id}/follow`
     * on the API's origin. Null when following is off.
     */
    follow: {
        open: boolean;
        org_id: string;
    } | null;
    published_at: string;
}
/** One published bill and its legislature, as the hosted bill page reads it. */
interface PublicBillResponse {
    bill: PublicBill;
    legislature: string | null;
    session_name: string | null;
}
/**
 * One published bill as GET /bills/:slug answers it: the hosted page's bill,
 * and its contact-your-legislator page as the embed a site draws, the shape
 * the Advocacy section's embed carries (no frame; the widget script and the
 * container it fills). Null when `advocacy` is. `follow` adds the bot check
 * the follow route asks for.
 */
interface SiteBill extends Omit<PublicBill, 'follow'> {
    advocacy_embed: SectionEmbed | null;
    follow: SiteBillFollow | null;
}
/**
 * A bill's follow form as a site draws it: the hosted page's `follow`, and
 * `turnstile`, the bot check the follow route asks for where the API runs
 * one, else null (send no token). With it, the page frames
 * `challenge_url?action=bill_follow&theme=<light|dark>&origin=<the page's origin>`,
 * a page on the API's origin that posts `{ type: 'gg:turnstile:token', token }`
 * to the page that framed it, and sends that token with the follow as
 * `turnstile_token`. A token is spent by one follow.
 */
interface SiteBillFollow {
    open: boolean;
    org_id: string;
    turnstile: {
        site_key: string;
        challenge_url: string;
    } | null;
}
/** GET /bills/:slug */
interface SiteBillResponse {
    bill: SiteBill;
    legislature: string | null;
    session_name: string | null;
}
/**
 * The organization's YouTube stream that is on now, else its next scheduled
 * one, as BackGold last read the connected channel's live address (every five
 * minutes). `url` is the watch page; `embed_url` plays it in a frame. Times
 * are ISO UTC: `scheduled_start_at` is an upcoming stream's start,
 * `started_at` a live stream's (when YouTube gave none, when BackGold first
 * saw it live). `channel_title` names the channel as it was connected.
 */
interface LiveStream {
    status: LiveStreamStatus;
    video_id: string;
    url: string;
    embed_url: string;
    title: string | null;
    thumbnail_url: string | null;
    scheduled_start_at: string | null;
    started_at: string | null;
    channel_title: string | null;
}
/**
 * GET /live — the stream, or null when nothing is on or scheduled. A live
 * stream beats an upcoming one; among live streams the latest start wins,
 * among upcoming ones the soonest. Never versioned: answered with
 * LIVE_STREAM_CACHE_CONTROL.
 */
interface LiveResponse {
    live: LiveStream | null;
}
/** GET /live's Cache-Control: a browser, a shared cache and the edge keep it a minute. */
declare const LIVE_STREAM_CACHE_CONTROL = "public, max-age=60";
/**
 * One event by its slug, for a site that draws the event's own page at
 * `/events/<slug>`: its list row, and what the page shows around BackGold's
 * RSVP and tickets. Unlisted events open from their link, and ended events
 * stay readable (their page outlives them).
 */
interface EventDetail extends Omit<EventsListRow, 'shared_by'> {
    slug: string;
    /** Sanitized rich text (prose HTML) or plain paragraphs, as the operator wrote it; null when empty. */
    description: string | null;
    /** The venue's name; null when it has none. */
    venue: string | null;
    /** The street address on one line ("14 Rail Street, Fenwick, WM 80412"); null when it has none. */
    address: string | null;
    /** The cover picture's absolute address; null when it has none. */
    image_url: string | null;
    /** Directions to the venue (a maps link out), from the coordinates or the address; null when there is neither. */
    directions_url: string | null;
    /** BackGold's RSVP and tickets for the event, as a compliance section's embed. */
    embed: SectionEmbed;
}
interface EventResponse {
    event: EventDetail;
    /** The areas for a route that holds an event module. */
    areas: Areas;
}
/** One kind a seat holds, in words, and how many of it. */
interface ConventionEntitlement {
    kind: EventEntitlementKind;
    /** The kind as a person reads it ("Gala seat"). */
    label: string;
    count: number;
}
/** A sale window of one package: its kind in words, its price and its dates. */
interface ConventionPackageWindow {
    kind: EventSaleWindowKind;
    /** "Early", "Regular" or "Late". */
    label: string;
    price_cents: number;
    starts_at: string;
    ends_at: string;
}
/**
 * One package of the event's offer, in display order. A package sold by
 * access code (`state: 'code'`) is named with what a seat of it holds and
 * nothing else: its price, windows and places left are null or empty, and the
 * code itself is never served.
 */
interface ConventionPackage {
    id: string;
    name: string;
    /** The organization's words for the package, plain text; null when empty. */
    description: string | null;
    state: EventPackageSaleState;
    /** True when only the organization's members may buy it. */
    members_only: boolean;
    /**
     * The price to print: the open window's when one is open, the opening
     * window's when sales have not opened, the last window's once every window
     * has passed, the package's own price when it has no windows. Null behind a code.
     */
    price_cents: number | null;
    /** The window `price_cents` belongs to: the open one, else the next to open. Null with one price, once every window has passed, or behind a code. */
    window: ConventionPackageWindow | null;
    /** The window that follows `window` ("then $300"); null when none does. */
    next_window: ConventionPackageWindow | null;
    /** When the package goes on sale: set while `state` is `not_open`, else null. */
    opens_at: string | null;
    /** Places left: the least of its own capacity left and what each pool it draws from still fits. Null when nothing caps it, or behind a code. */
    seats_left: number | null;
    /** What a seat of the package holds. */
    entitlements: ConventionEntitlement[];
    /** Every sale window of the package, earliest first; empty with one price or behind a code. */
    windows: ConventionPackageWindow[];
}
/** One add-on of the event's offer, in display order. */
interface ConventionAddon {
    id: string;
    name: string;
    /** The organization's words for the add-on, plain text; null when empty. */
    description: string | null;
    price_cents: number;
    /** Bought only with a package, only on its own, or either way. */
    sold_with: EventAddonSoldWith;
    /** The kind a buyer's seat must already hold to buy it; null when anyone may. */
    requires: {
        kind: EventEntitlementKind;
        label: string;
    } | null;
    /** The heading a page lists it under: the first kind it grants. Null for an add-on that grants none (merchandise). */
    group: {
        kind: EventEntitlementKind;
        label: string;
    } | null;
    /** What the add-on grants its buyer. */
    entitlements: ConventionEntitlement[];
    /** The ids of the listed packages whose seat already holds every kind the add-on grants; empty when it grants none. */
    included_in: string[];
    /** Units left, from its own capacity and its pools; null when nothing caps it. */
    seats_left: number | null;
    sold_out: boolean;
}
/** A sale period of the offer: the distinct windows of its openly sold packages, earliest first. Prices are each package's own. */
interface ConventionWindow {
    kind: EventSaleWindowKind;
    label: string;
    starts_at: string;
    ends_at: string;
    /** True while the period is open at `as_of`. */
    open: boolean;
}
interface ConventionOffer {
    packages: ConventionPackage[];
    addons: ConventionAddon[];
    windows: ConventionWindow[];
}
interface ConventionRoom {
    id: string;
    name: string;
}
interface ConventionTrack {
    id: string;
    name: string;
    /** A color token name, never a hex. */
    color: EventTrackColor;
}
/** A speaker on the published program. */
interface ConventionSpeaker {
    id: string;
    name: string;
    /** Their role as the organization wrote it; null when empty. */
    title: string | null;
    /** Their biography as the organization wrote it, plain text; null when empty. */
    bio: string | null;
    /** Their portrait's absolute address; null when they have none. */
    photo_url: string | null;
}
/** One published session. */
interface ConventionSession {
    id: string;
    kind: EventSessionKind;
    title: string;
    /** Plain text; null when empty. */
    description: string | null;
    starts_at: string;
    ends_at: string;
    /** A room of `program.rooms`; null when it has none. */
    room_id: string | null;
    /** A track of `program.tracks`; null when it has none. */
    track_id: string | null;
    /** Speakers of `program.speakers`, in the session's order. */
    speaker_ids: string[];
    /** Who may attend, in words to print: "Everyone", a package's name, "Gold+", an entitlement, "Invitation only". */
    gate: string;
    /** Whether a seat reserves a place: `none` (walk in), `optional`, `required`, `pick_n` (required, from a counted allowance). */
    reservation: EventSessionReservationMode;
    /** Places left, for a session that takes reservations and has a capacity; null otherwise. */
    seats_left: number | null;
}
/** One day of the program, in the event's time zone. */
interface ConventionDay {
    /** "2028-02-18". */
    date: string;
    /** "Fri, Feb 18". */
    label: string;
    /** The day's sessions by start. */
    sessions: ConventionSession[];
}
interface ConventionProgram {
    days: ConventionDay[];
    rooms: ConventionRoom[];
    tracks: ConventionTrack[];
    /** Only the speakers on a published session. */
    speakers: ConventionSpeaker[];
}
/** A sponsor the page thanks: one whose sponsorship includes its name on the event's page. */
interface ConventionSponsor {
    id: string;
    name: string;
    /** Absolute; null when the sponsor has no logo (the page sets the name in type). */
    logo_url: string | null;
    website_url: string | null;
}
/** A sponsorship on sale. */
interface ConventionSponsorship {
    id: string;
    name: string;
    /** Plain text; null when empty. */
    description: string | null;
    price_cents: number;
    /** Sponsorships left at this tier; null when nothing caps it. */
    left: number | null;
    sold_out: boolean;
    benefits: Array<{
        kind: EventSponsorBenefitKind;
        label: string;
        count: number;
    }>;
}
interface ConventionSponsors {
    /** The sponsors to thank, grouped by tier in tier order; a tier nobody holds is absent. */
    tiers: Array<{
        name: string;
        sponsors: ConventionSponsor[];
    }>;
    /** The sponsorships the event sells, in display order; empty when it sells none. */
    sponsorships: ConventionSponsorship[];
    /** False once the event's registration is closed: the sponsorships are then listed, not for sale. */
    sponsorships_open: boolean;
    /** The event's sponsor page on BackGold, where a sponsorship is bought, while `sponsorships_open`; null otherwise. */
    purchase_url: string | null;
}
/**
 * One event as a convention's page reads it. An event with no packages, no
 * published program and no sponsors answers the same shape with empty lists,
 * so a page draws the convention sections it has rows for and none otherwise.
 */
interface EventConvention {
    id: string;
    slug: string;
    /** The instant every price, count and the phase were read at (ISO UTC). */
    as_of: string;
    phase: EventPhase;
    /** When sales open: the earliest opening among packages not yet on sale, while `phase` is `announced`; else null. */
    sales_open_at: string | null;
    /** Confirmed seats. */
    going: number;
    /** The event's capacity less confirmed seats and seats held at checkout; null when it has no capacity. */
    seats_left: number | null;
    offer: ConventionOffer;
    program: ConventionProgram;
    sponsors: ConventionSponsors;
}
/** GET /events/:slug/convention. Never versioned. */
interface EventConventionResponse {
    convention: EventConvention;
}
interface TermsResponse {
    taxonomy: {
        key: string;
        label: string;
        hierarchical: boolean;
    };
    terms: Array<{
        id: string;
        slug: string;
        label: string;
        parent_id: string | null;
        position: number;
    }>;
}
/** A byline's public face; the user/contact it may stand for never leaves the server. */
interface Author {
    slug: string;
    display_name: string;
    bio: string | null;
    avatar_url: string | null;
    link_url: string | null;
}
interface AuthorsResponse {
    authors: Author[];
}
interface AuthorResponse {
    author: Author;
}
interface RedirectsResponse {
    redirects: Array<{
        source: string;
        destination: string | null;
        status_code: number;
    }>;
}
interface SitemapResponse {
    urls: Array<{
        url: string;
        kind: SitemapUrlKind;
        updated_at: string | null;
    }>;
}
/** A key's kind from its prefix, or null when it is not a site key. */
declare function siteKeyKind(key: string): SiteApiKeyKind | null;
/** A secret key as it is shown after creation: prefix, eight dots, its last four. */
declare function maskSiteKey(last4: string): string;
/**
 * The keyset position of the last row a page returned: an entry list's
 * (newest first, by publish_at) or the events list's (soonest first, by
 * starts_at, carried in `publish_at`).
 */
interface EntryCursor {
    publish_at: string;
    id: string;
}
/** base64url of `<publish_at>|<id>`. */
declare function encodeEntryCursor(cursor: EntryCursor): string;
/** The cursor `encodeEntryCursor` wrote, or null for anything else. */
declare function decodeEntryCursor(value: string): EntryCursor | null;
/**
 * The embed address of each compliance module, from the embed envelopes the
 * operator snippets mint (packages/frontend/app/utils/embed-envelope.ts):
 * the donor host serves the donation form, petition, event and store frames;
 * the api worker serves the standalone form/poll page (`/f`), the framed
 * signup, the events list, the calendar and the advocacy widget. The form and
 * poll frames are on `formOrigin` when one is given: a first-party template
 * site's own address, whose host answers `/f` itself, so the frame and the
 * page share the site's visitor cookie; on the api origin otherwise.
 */
interface ContentApiEmbedUrls {
    donate(formId: string): string;
    form(pageId: string, blockId: string): string;
    poll(pageId: string, blockId: string): string;
    /** A SignupCapture's (or a Hero's) supporter capture, framed. */
    signup(pageId: string, blockId: string): string;
    /** The same capture in a reusable site section, framed by the section's id
     *  (an area item has no page of its own). */
    signupSection(sectionId: string, blockId: string): string;
    petition(orgSlug: string, slug: string): string;
    /** A page's Petition block framed under its landing or count header, the
     *  landing with its heading; under its map header, the petition's page with
     *  its map in dots; or under its coverage header, the sheet with its county
     *  band (api routes/form-embed.ts petitionEmbed). */
    petitionBlock(pageId: string, blockId: string): string;
    /** A page's MovementMap block framed: the live map its visitors can zoom
     *  and explore, with the block's legend, count badge and stat tiles (api
     *  routes/form-embed.ts movementMapEmbed). */
    movementMapBlock(pageId: string, blockId: string): string;
    /** A page's MovementTicker block framed: the live feed of the people
     *  signing, giving and RSVPing, with its count and stat tiles (api
     *  routes/form-embed.ts movementTickerEmbed). */
    movementTickerBlock(pageId: string, blockId: string): string;
    /** A page's PetitionDistricts block framed: its heading and the signers by
     *  city council district (api routes/form-embed.ts petitionDistrictsEmbed). */
    petitionDistrictsBlock(pageId: string, blockId: string): string;
    /** A page's PetitionRecruiters block framed: its heading and the signers
     *  whose own link brought the most others (api routes/form-embed.ts
     *  petitionRecruitersEmbed). */
    petitionRecruitersBlock(pageId: string, blockId: string): string;
    /** A page's PetitionOfficials block framed: who decides, where each stands and
     *  the next event (api routes/form-embed.ts petitionOfficialsEmbed). */
    petitionOfficialsBlock(pageId: string, blockId: string): string;
    event(orgSlug: string, slug: string): string;
    events(orgSlug: string): string;
    calendar(orgSlug: string): string;
    /** One volunteer shift's signup card, framed (api routes/shift-embed.ts). */
    shift(orgSlug: string, slug: string): string;
    store(orgSlug: string): string;
    /** The embed loader script (public/embed.js on the donor host): builds and sizes frames in the `data-backgold-*` containers on the page when it loads. */
    loaderScript: string;
    /** The advocacy widget script. */
    advocacyScript: string;
}
/**
 * The embed addresses for one environment's donor and api origins; the form
 * and poll frames on `formOrigin` when it is set (see ContentApiEmbedUrls),
 * else on the api origin.
 */
declare function contentApiEmbedUrls(origins: {
    apiOrigin: string;
    donateOrigin: string;
    formOrigin?: string | null;
}): ContentApiEmbedUrls;
/**
 * An advocacy set as an embed: no frame, the widget script, and the container
 * it fills (`data-bg-advocacy`, `data-org`, `data-set`). The Advocacy block's
 * embed and a published bill's `advocacy_embed` (GET /bills/:slug).
 */
declare function advocacyEmbed(urls: Pick<ContentApiEmbedUrls, 'advocacyScript'>, orgSlug: string, setSlug: string): SectionEmbed;
/** What the projection needs to know about where it is serving. */
interface ProjectDocumentContext {
    /** The api worker origin; relative asset paths are made absolute against it. */
    apiOrigin: string;
    /** The donor host origin. */
    donateOrigin: string;
    /** The site's own public origin (`https://<domain>`); a link to it is the site's own. */
    siteUrl: string;
    /**
     * The org's platform host origin (api lib/org-host.ts orgHostUrl), where a
     * link to a BackGold surface is sent; null where the environment has none,
     * and then the site's own origin stands in.
     */
    orgHostUrl: string | null;
    /**
     * The resolved address of each BackGold surface for THIS site, which a bare
     * surface link (`/donate`, `/events`, `/join`, …) takes: the site's own page
     * of that kind when it holds one, else the home site's, else the
     * organization's door; `/join` is always the membership checkout. A surface
     * with no entry goes to `orgHostUrl` as a deeper surface path does.
     */
    surfaceUrls?: Partial<Record<BackgoldSurfacePath, string>>;
    /**
     * The surface names (`petition`, `events`, …) the site holds a page of its
     * own at: a bare link to one is that page's and stays on the site, except
     * `/join`. None when absent.
     */
    sitePages?: readonly string[];
    /** The org's slug, which the org-keyed embeds are addressed by. */
    orgSlug: string;
    embedUrls: ContentApiEmbedUrls;
    /**
     * The synced sections inlined into the document (api loadRenderDocument):
     * a block whose id is listed carries `section_ref`.
     */
    sectionRefs?: ReadonlyArray<{
        key: string;
        label: string;
        blockIds: readonly string[];
    }>;
    /**
     * Who reads the sections. 'api' (the default) is a site built elsewhere:
     * data rows lose contact details (mailto:/tel:/sms: values, email/phone/
     * address keys) and asset paths are made absolute. 'hosted' is BackGold's
     * own renderer, which shows those contact links on the page exactly as the
     * block stores them, so its rows are left as they are.
     */
    audience?: 'api' | 'hosted';
    /**
     * True when projecting the sections of an area item: the blocks of
     * CONTENT_API_AREA_BLOCKS (the TakeoverBanner) are projected there and
     * nowhere else.
     */
    areaItem?: boolean;
    /**
     * The reusable section (site_sections id) an area item's blocks come from.
     * A SignupCapture or Hero capture there is framed by this section
     * (`embedUrls.signupSection`) rather than by a page. Unset, or on any other
     * read, the capture is framed by the page the bake names.
     */
    areaSectionId?: string;
    /**
     * The public petitions the document's Petition blocks name, by slug (the
     * api reads them, org-scoped). A Petition section's `data.petition` is its
     * petition's entry, or null with none.
     */
    petitions?: Readonly<Record<string, SectionPetition>>;
}
/** What a block is to the Content API. */
type ContentApiBlockRole = 'compliance' | 'data' | 'chrome' | 'presentational';
/**
 * A link the block authors: the label prop and the href prop (inside `list`
 * when it is an array prop; `style` names the list entry's button treatment).
 * A link in a list comes after the block's single links.
 */
interface ContentApiLinkSpec {
    label: string;
    href: string;
    list?: string;
    style?: string;
}
type Props = Record<string, unknown>;
/**
 * How one field of a data row reads its block prop: the prop's name (its
 * string; blank reads as null), or a typed reading of it. Each reading has an
 * exact way back to the prop (sectionProps).
 */
type ContentApiRowField = string
/** True only when the prop is true. */
 | {
    prop: string;
    as: 'flag';
}
/** The prop's string entries. */
 | {
    prop: string;
    as: 'strings';
}
/** The prop when it is a finite number, else null. */
 | {
    prop: string;
    as: 'number';
}
/** The prop's string; the row has no such key when it is blank or missing. */
 | {
    prop: string;
    as: 'present';
}
/** The prop's string, else one derived from the row's place. */
 | {
    prop: string;
    fallback: (index: number) => string;
}
/** A nested list, field by field. */
 | {
    prop: string;
    rows: ContentApiRowFields;
};
type ContentApiRowFields = Readonly<Record<string, ContentApiRowField>>;
/** A list prop whose entries are a data block's rows. */
interface ContentApiRowList {
    prop: string;
    /** Stamped on each row as `group` when several list props feed one section. */
    group?: string;
    /** The row's fields by API key; '*' passes each entry through as stored. */
    fields: ContentApiRowFields | '*';
    /** A row filled from the block's baked props (null leaves it out), and the way back to the row as authored. */
    live?: {
        read: (row: Props, props: Props) => Props | null;
        write: (row: Props) => Props;
    };
}
/** The rows a data-bound (or list-authoring) block shows, from its baked props. */
interface ContentApiDataSpec {
    source: string | ((props: Props) => string);
    /** The list props the rows come from, in order. */
    lists?: readonly ContentApiRowList[];
    /** The most rows the block shows; every row when absent. */
    cap?: (props: Props) => number;
    /** Rows computed from the block's scalar props, and the props they come back to. */
    rows?: {
        read: (props: Props) => Props[];
        write: (items: Props[]) => Props;
    };
}
interface ContentApiBlockSpec {
    role: ContentApiBlockRole;
    /** Authored string props that are copy. A compliance block lists only its frame's words: `heading` (and Donate's story, a sign-up's kicker and lede, a petition's addressed-to, goal and volunteer lines). */
    copy?: readonly string[];
    /** Image / video / document URL props. */
    media?: readonly string[];
    links?: readonly ContentApiLinkSpec[];
    /** The block's one presentational choice. */
    variant?: string;
    /** Its other authored choices: enum, number and switch props (`Section.options`). */
    options?: readonly string[];
    /**
     * Props only a page BackGold serves reads: the ids and slugs its islands are
     * wired with. Never projected; the hosted bake carries them from the block.
     */
    hosted?: readonly string[];
    data?: ContentApiDataSpec;
    /** A compliance module's embed (or a Hero's framed capture); null when the
     *  block names nothing to embed. */
    embed?: (props: Props, ctx: ProjectDocumentContext) => SectionEmbed | null;
}
/**
 * The figures of the page's petition, baked onto a StatCards block with a live
 * tile (api lib/stat-figures.ts). A figure the petition does not have is
 * null: one with no map has no `total`.
 */
type StatFigures = Record<StatTileFigure, number | null> & {
    orgSlug: string;
    petitionSlug: string;
};
/** The live figure a stat tile's value names (`auto:signatures`); null for a value that is drawn as typed. */
declare function statTileFigure(value: unknown): StatTileFigure | null;
/** A live figure as a tile shows it; null when the petition has none, and the tile is then not drawn. */
declare function statFigureText(figure: StatTileFigure, figures: StatFigures | null | undefined): string | null;
/** A petition's signatures by city council district, as the public endpoint answers them (api lib/petition-council.ts). */
interface PetitionDistrictCounts {
    place: {
        geoid: string;
        name: string;
    } | null;
    label_kind: CouncilLabelKind | null;
    /** Every district of the place, in the city's order. `count` is null exactly when `few` is true. */
    districts: {
        key: string;
        label: string;
        count: number | null;
        few: boolean;
    }[];
    /** Signatures in none of `districts`: no district known, or another city's. */
    elsewhere: number;
    total: number;
}
/** The counts baked onto a PetitionDistricts block (api lib/petition-district-figures.ts), and the petition they are of. */
type PetitionDistrictFigures = PetitionDistrictCounts & {
    orgSlug: string;
    petitionSlug: string;
};
/** Whether there is anything to draw: the place has districts, and at least one signer is in one. */
declare function petitionDistrictsShow(counts: PetitionDistrictCounts | null | undefined): counts is PetitionDistrictCounts;
/** A signer whose own link brought others to a petition. */
interface PetitionRecruiter {
    rank: number;
    /** "First L.", or UNNAMED_RECRUITER. */
    name: string;
    /** How many signed through their link; at least one. */
    count: number;
}
/** A petition's top recruiters, as the public endpoint answers them (api lib/petition-recruiters.ts). */
interface PetitionRecruiters {
    /** At most PETITION_RECRUITER_ROWS.max, the most signers first. */
    recruiters: PetitionRecruiter[];
    /** Everyone who signed through a signer's link, the listed recruiters' and all others'. */
    total_referred: number;
}
/** The recruiters baked onto a PetitionRecruiters block (api lib/petition-recruiters.ts), and the petition they are of. */
type PetitionRecruiterFigures = PetitionRecruiters & {
    orgSlug: string;
    petitionSlug: string;
};
/** What a recruiter with no usable name is called. */
declare const UNNAMED_RECRUITER = "A neighbor";
/** How many rows a PetitionRecruiters block may show. */
declare const PETITION_RECRUITER_ROWS: {
    readonly min: 3;
    readonly max: 10;
    readonly default: 5;
};
/** The rows a PetitionRecruiters block shows: the first `max` of them, or the default count. */
declare function topRecruiters(answer: PetitionRecruiters | null | undefined, max: unknown): PetitionRecruiter[];
/** One of the officials a petition is addressed to, and where they stand on it. */
interface PetitionOfficial {
    id: string;
    name: string;
    /** Their seat ("District 7", "Mayor"). */
    title: string;
    /** Null = has not said. Never set without `source_url`. */
    stance: OfficialStance | null;
    /** The vote, statement or letter the stance rests on; null exactly when `stance` is. */
    source_url: string | null;
    /** The link's words ("Oct 14 minutes"); null = none were given. */
    source_label: string | null;
    /** When the organization recorded the stance. */
    noted_at: string | null;
}
/** The event a petition sends people to, as a PetitionOfficials card draws it. */
interface PetitionOfficialsEvent {
    name: string;
    /** What the group calls it ("The hearing"); null = nothing. */
    label: string | null;
    starts_at: string;
    timezone: string;
    venue_name: string | null;
    city: string | null;
    state: string | null;
    is_online: boolean;
    /** The event's own public page. */
    page_url: string;
}
/** What a PetitionOfficials block draws. */
interface PetitionOfficialsContent {
    /** In the organization's own order. */
    officials: PetitionOfficial[];
    /** Who marks the positions (null for a petition that does not name its organization), and where a wrong one is reported. */
    positions: {
        org_name: string | null;
        corrections_email: string | null;
    };
    event: PetitionOfficialsEvent | null;
}
/** What is baked onto a PetitionOfficials block (api lib/petition-official-figures.ts), what it was read from, and the organization's time zone. */
type PetitionOfficialFigures = PetitionOfficialsContent & {
    orgSlug: string;
    petitionSlug: string;
    setSlug: string;
    timezone: string;
};
/** The parts of an advocacy page's `roster` (api lib/advocacy-officials.ts officialRoster) a petition's officials are read from. */
interface OfficialRosterSeat {
    officeholders: {
        id: string;
        fullName: string;
        roleTitle: string;
        stance: OfficialStance | null;
        stance_source_url: string | null;
        stance_source_label: string | null;
        stance_noted_at: string | null;
    }[];
}
/** An advocacy page's roster as a petition's officials. A stance with no https link to rest on is not carried: that official has not said. */
declare function petitionOfficialsOf(roster: readonly OfficialRosterSeat[]): PetitionOfficial[];
/**
 * The petition's event (api lib/petition-hearing.ts) as the card draws it, or
 * null when there is no card: no event the public can reach, one that is over,
 * or one with no date. An event with no zone of its own is in `timezone`.
 */
declare function petitionOfficialsEventOf(event: (Omit<PetitionOfficialsEvent, 'starts_at' | 'timezone'> & {
    starts_at: string | null;
    timezone: string | null;
    status: AfterSignEventState;
}) | null | undefined, timezone: string): PetitionOfficialsEvent | null;
/** Region rows written back as the `rows` lines the parser reads them from. */
declare function mapRows(items: Props[]): Props;
/**
 * What a Progress block shows: the raised and goal figures, or no row when
 * the hosted block shows nothing (no goal and nothing raised — an unwired
 * block, or a source with nothing counted yet). A goal of zero is no goal.
 */
declare function progressRows(p: Props): Props[];
/** The framed capture form of a SignupCapture, or of a Hero with its capture
 *  on: only the frame's address, never the consent copy, fields or campaign.
 *  In an area item it is addressed by the reusable section it comes from. */
declare function signupEmbed(p: Props, ctx: ProjectDocumentContext): SectionEmbed | null;
/** True for a Petition header that draws the block's dataset (`map`, `landing`). */
declare function petitionHeaderHasMap(header: unknown): boolean;
/** True for the petition drive's landing layouts (`landing`, `count`). */
declare function petitionHeaderIsLanding(header: unknown): boolean;
/** True for a Petition header the server draws whole, from the petition itself (`map`, `landing`, `count`). */
declare function petitionHeaderIsDrawn(header: unknown): boolean;
/** True for a Petition header framed by the page's block; any other is framed by the petition record. */
declare function petitionHeaderFramesBlock(header: unknown): boolean;
/** A PetitionDistricts block's one row: the counts as the public endpoint answers them, or none when there is nothing to draw. */
declare function petitionDistrictRows(p: Props): Props[];
/** A PetitionRecruiters block's rows, as many as it shows. */
declare function petitionRecruiterRows(p: Props): Props[];
/**
 * A PetitionOfficials block's one row, or none when the petition names no
 * officials. The corrections address stays behind, as every email address does
 * (PRIVATE_KEY_RE): the frame draws "Send a correction".
 */
declare function petitionOfficialRows(p: Props): Props[];
/**
 * Every block type of packages/site COMPONENT_TYPES, and what the Content API
 * makes of it. content-api.test.ts fails when a type is missing or extra, and
 * packages/site's projection-parity test renders every presentational and
 * data block both from its props and from `sectionProps` of its projection
 * and fails unless the two are byte-identical.
 *
 *   compliance     → `embed` (+ `copy.heading`, and the few words a site
 *                    draws around the frame: Donate's story, SignupCapture's
 *                    kicker and lede); never fields, form ids, consent copy,
 *                    amounts or a form's switches (SignupCapture's
 *                    `collectZip` stays in the frame). Petition alone also
 *                    carries its frame's options and its authored asks and
 *                    stat tiles as `data`.
 *   data           → `data: { source, items }` from the baked props (and,
 *                    for EventsList, its list frame as an `embed` as well).
 *   presentational → copy, media, links, options (+ data for an authored
 *                    list; + the framed capture as an `embed` for a Hero with
 *                    it on).
 *   chrome         → dropped from page sections; the header and footer are
 *                    `/sections/header|footer` and the legal line `/site.legal`.
 *
 * A single link's label prop is copy as well, so a button hidden on purpose
 * ('') and one left to the renderer (absent) read apart.
 *
 * `hosted` props never leave BackGold: Hero (showSignup, signupHeading,
 * signupButtonText, campaignId, pageId, issue, consentOrgName, consentUseCase
 * — its capture form, which a partner gets only as the framed embed), Progress (campaignId,
 * fundDesignationId), Leaderboard and SocialFeed (campaignId), TeamGrid
 * (campaignId, pageId — its interest form), StatCards (figures, the page's
 * petition's own, sent in its rows), MovementTicker (orgSlug,
 * petitionSlug, eventSlug, pageId — its frame's address), PetitionDistricts
 * and PetitionOfficials (petitionSlug, pageId, and figures, sent as its row),
 * PetitionRecruiters (the same three, its figures sent as its rows), Blog and
 * Collection (orgSlug, siteId), MovementMap (datasetPath, the same-origin
 * dataset proxy).
 *                    A TakeoverBanner reaches the API only inside an area
 *                    item's sections (CONTENT_API_AREA_BLOCKS).
 */
declare const CONTENT_API_BLOCKS: {
    readonly Navbar: {
        readonly role: "chrome";
    };
    readonly SiteNav: {
        readonly role: "chrome";
    };
    readonly TakeoverBanner: {
        readonly role: "chrome";
    };
    readonly Footer: {
        readonly role: "chrome";
    };
    readonly Disclaimer: {
        readonly role: "chrome";
    };
    readonly SectionRef: {
        readonly role: "chrome";
    };
    readonly Hero: {
        readonly role: "presentational";
        readonly copy: readonly ["kicker", "headline", "subheadline", "ctaText", "secondaryText", "monthlyLabel", "note", "caption", "imageAlt"];
        readonly media: readonly ["imageUrl", "photoUrl", "videoUrl", "videoPosterUrl"];
        readonly links: readonly [{
            readonly label: "ctaText";
            readonly href: "donateHref";
        }, {
            readonly label: "secondaryText";
            readonly href: "secondaryHref";
        }];
        readonly variant: "layout";
        readonly options: readonly ["photoTint", "photoStyle", "amounts", "defaultAmount", "monthly"];
        readonly hosted: readonly ["showSignup", "signupHeading", "signupButtonText", "campaignId", "pageId", "issue", "consentOrgName", "consentUseCase"];
        readonly embed: (p: Props, ctx: ProjectDocumentContext) => SectionEmbed | null;
        readonly data: {
            readonly source: "words";
            readonly lists: readonly [{
                readonly prop: "words";
                readonly fields: {
                    readonly title: "title";
                };
            }];
        };
    };
    readonly About: {
        readonly role: "presentational";
        readonly copy: readonly ["kicker", "heading", "role", "signature", "body", "quote", "quoteSource", "buttonLabel"];
        readonly media: readonly ["photoUrl"];
        readonly links: readonly [{
            readonly label: "buttonLabel";
            readonly href: "buttonHref";
        }];
        readonly variant: "photoSide";
        readonly options: readonly ["photoStyle", "anchorId"];
        readonly data: {
            readonly source: "credentials";
            readonly lists: readonly [{
                readonly prop: "items";
                readonly fields: {
                    readonly kind: "kind";
                    readonly label: "label";
                    readonly detail: "detail";
                    readonly year: "year";
                    readonly href: "href";
                    readonly imageUrl: "imageUrl";
                };
            }];
        };
    };
    readonly Issues: {
        readonly role: "presentational";
        readonly copy: readonly ["heading", "kicker", "lead"];
        readonly links: readonly [{
            readonly list: "ctas";
            readonly label: "label";
            readonly href: "href";
            readonly style: "style";
        }];
        readonly variant: "style";
        readonly options: readonly ["columns", "anchorId"];
        readonly data: {
            readonly source: "issues";
            readonly lists: readonly [{
                readonly prop: "items";
                readonly fields: {
                    readonly title: "title";
                    readonly body: "body";
                    readonly icon: "icon";
                    readonly imageUrl: "imageUrl";
                    readonly note: "note";
                    readonly includes: {
                        readonly prop: "includes";
                        readonly as: "strings";
                    };
                };
            }];
        };
    };
    readonly StatCards: {
        readonly role: "presentational";
        readonly copy: readonly ["heading"];
        readonly variant: "layout";
        readonly options: readonly ["anchorId"];
        readonly hosted: readonly ["figures"];
        readonly data: {
            readonly source: "stats";
            readonly lists: readonly [{
                readonly prop: "tiles";
                readonly fields: {
                    readonly label: "label";
                    readonly value: "value";
                    readonly note: "note";
                    readonly accent: {
                        readonly prop: "accent";
                        readonly as: "flag";
                    };
                };
                readonly live: {
                    readonly read: (row: Props, p: Props) => Props | null;
                    readonly write: ({ live, ...row }: Props) => {
                        [x: string]: unknown;
                    };
                };
            }];
        };
    };
    readonly Cta: {
        readonly role: "presentational";
        readonly copy: readonly ["eyebrow", "heading", "body", "donateButtonText", "volunteerButtonText"];
        readonly media: readonly ["photoUrl"];
        readonly links: readonly [{
            readonly label: "donateButtonText";
            readonly href: "donateHref";
        }, {
            readonly label: "volunteerButtonText";
            readonly href: "volunteerUrl";
        }];
        readonly variant: "layout";
        readonly options: readonly ["anchorId"];
    };
    readonly QuoteStrip: {
        readonly role: "presentational";
        readonly copy: readonly ["heading"];
        readonly variant: "layout";
        readonly options: readonly ["anchorId"];
        readonly data: {
            readonly source: "quotes";
            readonly lists: readonly [{
                readonly prop: "items";
                readonly fields: {
                    readonly quote: "quote";
                    readonly attribution: "attribution";
                    readonly role: "role";
                    readonly logoUrl: "logoUrl";
                };
            }];
        };
    };
    readonly Map: {
        readonly role: "presentational";
        readonly copy: readonly ["kicker", "heading", "litLabel", "darkLabel", "startingLabel", "charterCtaText", "organizerText"];
        readonly media: readonly ["geoUrl"];
        readonly links: readonly [{
            readonly label: "charterCtaText";
            readonly href: "charterCtaHref";
        }, {
            readonly label: "organizerText";
            readonly href: "organizerHref";
        }];
        readonly variant: "layout";
        readonly options: readonly ["geoId", "focusRegion", "regionTotal", "regionNoun", "anchorId"];
        readonly data: {
            readonly source: "regions";
            readonly rows: {
                readonly read: (p: Props) => Props[];
                readonly write: typeof mapRows;
            };
        };
    };
    readonly MovementMap: {
        readonly role: "presentational";
        readonly copy: readonly ["kicker", "heading", "badgeNoun", "uncategorizedLabel", "sourceLabel"];
        readonly media: readonly ["datasetUrl"];
        readonly links: readonly [{
            readonly label: "sourceLabel";
            readonly href: "sourceHref";
        }];
        readonly options: readonly ["datasetPreset", "datasetArea", "categoryProperty", "centerLat", "centerLng", "zoom", "anchorId"];
        readonly hosted: readonly ["datasetPath", "pageId"];
        readonly embed: (p: Props, ctx: ProjectDocumentContext) => SectionEmbed | null;
        readonly data: {
            readonly source: "movement_map";
            readonly lists: readonly [{
                readonly prop: "statTiles";
                readonly fields: "*";
            }, {
                readonly prop: "categories";
                readonly group: "category";
                readonly fields: {
                    readonly value: "value";
                    readonly label: "label";
                };
            }];
        };
    };
    readonly VideoEmbed: {
        readonly role: "presentational";
        readonly copy: readonly ["caption"];
        readonly media: readonly ["url", "videoUrl", "videoPosterUrl"];
        readonly variant: "orientation";
        readonly options: readonly ["anchorId"];
    };
    readonly PdfEmbed: {
        readonly role: "presentational";
        readonly copy: readonly ["title", "caption"];
        readonly media: readonly ["pdfUrl"];
        readonly variant: "height";
        readonly options: readonly ["anchorId"];
    };
    readonly QuickDonate: {
        readonly role: "presentational";
        readonly copy: readonly ["kicker", "heading", "body", "buttonLabel", "monthlyLabel", "note"];
        readonly media: readonly ["imageUrl"];
        readonly links: readonly [{
            readonly label: "buttonLabel";
            readonly href: "donateHref";
        }];
        readonly variant: "layout";
        readonly options: readonly ["amounts", "defaultAmount", "monthly", "anchorId"];
        readonly data: {
            readonly source: "ladder";
            readonly lists: readonly [{
                readonly prop: "ladder";
                readonly fields: {
                    readonly amount: {
                        readonly prop: "amount";
                        readonly as: "number";
                    };
                    readonly impact: "impact";
                };
            }];
        };
    };
    readonly VoterTools: {
        readonly role: "presentational";
        readonly copy: readonly ["kicker", "heading", "body", "registerLabel", "pollingLabel", "idNote", "earlyVoting", "electionDay", "datesHeading"];
        readonly links: readonly [{
            readonly label: "registerLabel";
            readonly href: "registerHref";
        }, {
            readonly label: "pollingLabel";
            readonly href: "pollingHref";
        }];
        readonly variant: "layout";
        readonly options: readonly ["anchorId"];
        readonly data: {
            readonly source: "dates";
            readonly lists: readonly [{
                readonly prop: "dates";
                readonly fields: {
                    readonly label: "label";
                    readonly date: "date";
                    readonly note: "note";
                };
            }];
        };
    };
    readonly SampleBallot: {
        readonly role: "presentational";
        readonly copy: readonly ["kicker", "heading", "body", "printLabel", "endorsedLabel", "measuresHeading", "note"];
        readonly variant: "layout";
        readonly options: readonly ["anchorId"];
        readonly data: {
            readonly source: "ballot";
            readonly lists: readonly [{
                readonly prop: "rows";
                readonly fields: {
                    readonly office: "office";
                    readonly name: "name";
                    readonly party: "party";
                    readonly region: "region";
                    readonly position: "position";
                    readonly summary: "summary";
                    readonly kind: "kind";
                    readonly href: "href";
                    readonly imageUrl: "imageUrl";
                    readonly endorsed: {
                        readonly prop: "endorsed";
                        readonly as: "flag";
                    };
                };
            }];
        };
    };
    readonly Scorecard: {
        readonly role: "presentational";
        readonly copy: readonly ["kicker", "heading", "body", "sourceNote", "promiseLabel", "promise", "promiseSource", "didLabel", "did", "didDetail"];
        readonly variant: "layout";
        readonly options: readonly ["anchorId"];
        readonly data: {
            readonly source: "votes";
            readonly lists: readonly [{
                readonly prop: "rows";
                readonly fields: {
                    readonly bill: "bill";
                    readonly issue: "issue";
                    readonly vote: "vote";
                    readonly position: "position";
                    readonly date: "date";
                    readonly href: "href";
                    readonly name: "name";
                    readonly office: "office";
                    readonly grade: "grade";
                    readonly score: {
                        readonly prop: "score";
                        readonly as: "number";
                    };
                    readonly imageUrl: "imageUrl";
                };
            }];
        };
    };
    readonly Faq: {
        readonly role: "presentational";
        readonly copy: readonly ["kicker", "heading", "body", "contactHeading", "contactLabel"];
        readonly links: readonly [{
            readonly label: "contactLabel";
            readonly href: "contactHref";
        }];
        readonly variant: "layout";
        readonly options: readonly ["firstOpen", "anchorId"];
        readonly data: {
            readonly source: "faq";
            readonly lists: readonly [{
                readonly prop: "items";
                readonly fields: {
                    readonly question: "question";
                    readonly answer: "answer";
                    readonly topic: "topic";
                };
            }];
        };
    };
    readonly Comparison: {
        readonly role: "presentational";
        readonly copy: readonly ["kicker", "heading", "body", "usLabel", "themLabel", "them2Label", "leftLabel", "rightLabel"];
        readonly variant: "layout";
        readonly options: readonly ["anchorId"];
        readonly data: {
            readonly source: "comparison";
            readonly lists: readonly [{
                readonly prop: "rows";
                readonly fields: {
                    readonly issue: "issue";
                    readonly us: "us";
                    readonly them: "them";
                    readonly them2: "them2";
                    readonly usAt: {
                        readonly prop: "usAt";
                        readonly as: "number";
                    };
                    readonly themAt: {
                        readonly prop: "themAt";
                        readonly as: "number";
                    };
                    readonly them2At: {
                        readonly prop: "them2At";
                        readonly as: "number";
                    };
                };
            }];
        };
    };
    readonly Stories: {
        readonly role: "presentational";
        readonly copy: readonly ["kicker", "heading", "body", "label", "title", "summary", "status", "outcome", "readLabel", "watchLabel"];
        readonly media: readonly ["imageUrl"];
        readonly links: readonly [{
            readonly label: "readLabel";
            readonly href: "readHref";
        }, {
            readonly label: "watchLabel";
            readonly href: "watchHref";
        }];
        readonly variant: "layout";
        readonly options: readonly ["anchorId"];
        readonly data: {
            readonly source: "stories";
            readonly lists: readonly [{
                readonly prop: "items";
                readonly fields: {
                    readonly label: "label";
                    readonly title: "title";
                    readonly body: "body";
                    readonly status: "status";
                    readonly tone: "tone";
                    readonly imageUrl: "imageUrl";
                    readonly href: "href";
                };
            }];
        };
    };
    readonly ShareKit: {
        readonly role: "presentational";
        readonly copy: readonly ["kicker", "heading", "body", "copyLabel", "shareLabel"];
        readonly variant: "layout";
        readonly options: readonly ["anchorId"];
        readonly data: {
            readonly source: "share";
            readonly lists: readonly [{
                readonly prop: "items";
                readonly fields: {
                    readonly network: "network";
                    readonly text: "text";
                    readonly href: "href";
                    readonly imageUrl: "imageUrl";
                };
            }];
        };
    };
    readonly Financials: {
        readonly role: "presentational";
        readonly copy: readonly ["kicker", "heading", "body", "year", "sourceNote", "reportLabel"];
        readonly links: readonly [{
            readonly label: "reportLabel";
            readonly href: "reportHref";
        }];
        readonly variant: "layout";
        readonly options: readonly ["source", "reportLayout", "showPastReports", "pastReports", "anchorId"];
        readonly hosted: readonly ["approvalPlaceholder"];
        readonly data: {
            readonly source: "financials";
            readonly lists: readonly [{
                readonly prop: "rows";
                readonly fields: {
                    readonly category: "category";
                    readonly share: {
                        readonly prop: "share";
                        readonly as: "number";
                    };
                    readonly amount: "amount";
                    readonly note: "note";
                };
            }, {
                readonly prop: "reports";
                readonly group: "report";
                readonly fields: {
                    readonly title: "title";
                    readonly period_from: "period_from";
                    readonly period_through: "period_through";
                    readonly version: {
                        readonly prop: "version";
                        readonly as: "number";
                    };
                    readonly amended: {
                        readonly prop: "amended";
                        readonly as: "flag";
                    };
                    readonly approved_at: "approved_at";
                    readonly sections: {
                        readonly prop: "sections";
                        readonly rows: {
                            readonly section: "section";
                            readonly lines: {
                                readonly prop: "lines";
                                readonly rows: {
                                    readonly key: "key";
                                    readonly label: "label";
                                    readonly amount_cents: {
                                        readonly prop: "amount_cents";
                                        readonly as: "number";
                                    };
                                    readonly body: "body";
                                };
                            };
                        };
                    };
                    readonly budget: {
                        readonly prop: "budget";
                        readonly rows: {
                            readonly side: "side";
                            readonly lines: {
                                readonly prop: "lines";
                                readonly rows: {
                                    readonly label: "label";
                                    readonly budget_cents: {
                                        readonly prop: "budget_cents";
                                        readonly as: "number";
                                    };
                                    readonly actual_cents: {
                                        readonly prop: "actual_cents";
                                        readonly as: "number";
                                    };
                                };
                            };
                        };
                    };
                };
            }];
        };
    };
    readonly Services: {
        readonly role: "presentational";
        readonly copy: readonly ["kicker", "heading", "body", "featuredLabel", "startingLabel", "note"];
        readonly variant: "layout";
        readonly options: readonly ["anchorId"];
        readonly data: {
            readonly source: "services";
            readonly lists: readonly [{
                readonly prop: "items";
                readonly fields: {
                    readonly name: "name";
                    readonly summary: "summary";
                    readonly price: "price";
                    readonly term: "term";
                    readonly includes: {
                        readonly prop: "includes";
                        readonly as: "strings";
                    };
                    readonly href: "href";
                    readonly buttonLabel: "buttonLabel";
                    readonly featured: {
                        readonly prop: "featured";
                        readonly as: "flag";
                    };
                    readonly icon: "icon";
                };
            }];
        };
    };
    readonly CaseStudies: {
        readonly role: "presentational";
        readonly copy: readonly ["kicker", "heading", "body", "readLabel", "beforeLabel", "afterLabel", "note"];
        readonly media: readonly ["imageUrl"];
        readonly links: readonly [{
            readonly label: "readLabel";
            readonly href: "readHref";
        }];
        readonly variant: "layout";
        readonly options: readonly ["anchorId"];
        readonly data: {
            readonly source: "cases";
            readonly lists: readonly [{
                readonly prop: "items";
                readonly fields: {
                    readonly title: "title";
                    readonly tag: "tag";
                    readonly challenge: "challenge";
                    readonly approach: "approach";
                    readonly result: "result";
                    readonly metric: "metric";
                    readonly metricLabel: "metricLabel";
                    readonly metric2: "metric2";
                    readonly metric2Label: "metric2Label";
                    readonly metric3: "metric3";
                    readonly metric3Label: "metric3Label";
                    readonly before: "before";
                    readonly after: "after";
                    readonly href: "href";
                    readonly imageUrl: "imageUrl";
                };
            }];
        };
    };
    readonly Resources: {
        readonly role: "presentational";
        readonly copy: readonly ["kicker", "heading", "body", "gatedLabel", "openLabel", "buttonLabel"];
        readonly links: readonly [{
            readonly label: "buttonLabel";
            readonly href: "buttonHref";
        }];
        readonly variant: "layout";
        readonly options: readonly ["anchorId"];
        readonly data: {
            readonly source: "resources";
            readonly lists: readonly [{
                readonly prop: "items";
                readonly fields: {
                    readonly title: "title";
                    readonly kind: "kind";
                    readonly detail: "detail";
                    readonly summary: "summary";
                    readonly href: "href";
                    readonly imageUrl: "imageUrl";
                    readonly gated: {
                        readonly prop: "gated";
                        readonly as: "flag";
                    };
                };
            }];
        };
    };
    readonly Pathways: {
        readonly role: "presentational";
        readonly copy: readonly ["kicker", "heading", "body", "programsLabel", "quizHeading", "resultLabel", "startLabel"];
        readonly variant: "layout";
        readonly options: readonly ["anchorId"];
        readonly data: {
            readonly source: "pathways";
            readonly lists: readonly [{
                readonly prop: "items";
                readonly fields: {
                    readonly title: "title";
                    readonly summary: "summary";
                    readonly outcome: "outcome";
                    readonly icon: "icon";
                    readonly href: "href";
                    readonly programs: {
                        readonly prop: "programs";
                        readonly as: "strings";
                    };
                    readonly fits: {
                        readonly prop: "fits";
                        readonly as: "strings";
                    };
                };
            }];
        };
    };
    readonly Portfolio: {
        readonly role: "presentational";
        readonly copy: readonly ["kicker", "heading", "body", "clientLabel"];
        readonly variant: "layout";
        readonly options: readonly ["anchorId"];
        readonly data: {
            readonly source: "work";
            readonly lists: readonly [{
                readonly prop: "items";
                readonly fields: {
                    readonly title: "title";
                    readonly kind: "kind";
                    readonly client: "client";
                    readonly year: "year";
                    readonly summary: "summary";
                    readonly role: "role";
                    readonly result: "result";
                    readonly imageUrl: "imageUrl";
                    readonly href: "href";
                    readonly images: {
                        readonly prop: "images";
                        readonly as: "strings";
                    };
                };
            }];
        };
    };
    readonly MediaKit: {
        readonly role: "presentational";
        readonly copy: readonly ["kicker", "heading", "role", "shortBio", "longBio", "facts", "talksHeading", "bookLabel", "contactHeading", "contactLine", "kitLabel"];
        readonly media: readonly ["imageUrl"];
        readonly links: readonly [{
            readonly label: "bookLabel";
            readonly href: "bookHref";
        }, {
            readonly label: "kitLabel";
            readonly href: "kitHref";
        }];
        readonly variant: "layout";
        readonly options: readonly ["anchorId"];
        readonly data: {
            readonly source: "mediakit";
            readonly lists: readonly [{
                readonly prop: "items";
                readonly fields: {
                    readonly title: "title";
                    readonly kind: "kind";
                    readonly detail: "detail";
                    readonly outlet: "outlet";
                    readonly date: "date";
                    readonly href: "href";
                    readonly imageUrl: "imageUrl";
                };
            }];
        };
    };
    readonly Progress: {
        readonly role: "data";
        readonly copy: readonly ["kicker", "heading", "buttonLabel"];
        readonly links: readonly [{
            readonly label: "buttonLabel";
            readonly href: "donateHref";
        }];
        readonly variant: "layout";
        readonly options: readonly ["matchMultiplier", "matchUntil", "anchorId"];
        readonly hosted: readonly ["campaignId", "fundDesignationId"];
        readonly data: {
            readonly source: "progress";
            readonly rows: {
                readonly read: typeof progressRows;
                readonly write: ([row]: Props[]) => {};
            };
        };
    };
    readonly Countdown: {
        readonly role: "data";
        readonly copy: readonly ["eyebrow", "heading", "body", "linkText"];
        readonly links: readonly [{
            readonly label: "linkText";
            readonly href: "linkHref";
        }];
        readonly variant: "layout";
        readonly options: readonly ["source", "anchorId"];
        readonly data: {
            readonly source: "countdown";
            readonly rows: {
                readonly read: (p: Props) => {
                    deadline: unknown;
                }[];
                readonly write: ([row]: Props[]) => {
                    deadline: unknown;
                };
            };
        };
    };
    readonly Leaderboard: {
        readonly role: "data";
        readonly copy: readonly ["heading"];
        readonly options: readonly ["limit", "anchorId"];
        readonly hosted: readonly ["campaignId"];
        readonly data: {
            readonly source: "leaderboard";
        };
    };
    readonly SocialFeed: {
        readonly role: "data";
        readonly copy: readonly ["heading"];
        readonly options: readonly ["maxPosts", "anchorId"];
        readonly hosted: readonly ["campaignId"];
        readonly data: {
            readonly source: "social_feed";
        };
    };
    readonly MovementTicker: {
        readonly role: "data";
        readonly copy: readonly ["heading"];
        readonly variant: "layout";
        readonly options: readonly ["kinds", "showTotal", "anchorId"];
        readonly hosted: readonly ["orgSlug", "petitionSlug", "eventSlug", "pageId"];
        readonly embed: (p: Props, ctx: ProjectDocumentContext) => SectionEmbed | null;
        readonly data: {
            readonly source: "movement";
            readonly lists: readonly [{
                readonly prop: "statTiles";
                readonly fields: {
                    readonly value: "value";
                    readonly label: "label";
                };
            }];
        };
    };
    readonly PetitionDistricts: {
        readonly role: "data";
        readonly copy: readonly ["kicker", "heading"];
        readonly options: readonly ["anchorId"];
        readonly hosted: readonly ["petitionSlug", "figures", "pageId"];
        readonly embed: (p: Props, ctx: ProjectDocumentContext) => SectionEmbed | null;
        readonly data: {
            readonly source: "petition_districts";
            readonly rows: {
                readonly read: typeof petitionDistrictRows;
                readonly write: () => {};
            };
        };
    };
    readonly PetitionRecruiters: {
        readonly role: "data";
        readonly copy: readonly ["heading"];
        readonly options: readonly ["max", "anchorId"];
        readonly hosted: readonly ["petitionSlug", "figures", "pageId"];
        readonly embed: (p: Props, ctx: ProjectDocumentContext) => SectionEmbed | null;
        readonly data: {
            readonly source: "petition_recruiters";
            readonly rows: {
                readonly read: typeof petitionRecruiterRows;
                readonly write: () => {};
            };
        };
    };
    readonly PetitionOfficials: {
        readonly role: "data";
        readonly copy: readonly ["kicker", "heading", "lede", "standHeading"];
        readonly options: readonly ["showHearing", "anchorId"];
        readonly hosted: readonly ["petitionSlug", "figures", "pageId"];
        readonly embed: (p: Props, ctx: ProjectDocumentContext) => SectionEmbed | null;
        readonly data: {
            readonly source: "petition_officials";
            readonly rows: {
                readonly read: typeof petitionOfficialRows;
                readonly write: () => {};
            };
        };
    };
    readonly EventsList: {
        readonly role: "data";
        readonly copy: readonly ["kicker", "heading", "allLabel", "eventsEmptyCta"];
        readonly links: readonly [{
            readonly label: "allLabel";
            readonly href: "allHref";
        }];
        readonly variant: "layout";
        readonly options: readonly ["max", "actions", "anchorId"];
        readonly data: {
            readonly source: "events";
            readonly cap: (p: Props) => number;
            readonly lists: readonly [{
                readonly prop: "events";
                readonly fields: {
                    readonly id: "id";
                    readonly title: "title";
                    readonly starts_at: "startsAt";
                    readonly ends_at: "endsAt";
                    readonly timezone: "timezone";
                    readonly location: "location";
                    readonly is_virtual: {
                        readonly prop: "isVirtual";
                        readonly as: "flag";
                    };
                    readonly type: "type";
                    readonly registration_closed: {
                        readonly prop: "registrationClosed";
                        readonly as: "flag";
                    };
                    readonly url: "href";
                    readonly sells_tickets: {
                        readonly prop: "sellsTickets";
                        readonly as: "flag";
                    };
                    readonly tickets_url: "ticketsHref";
                    readonly lat: {
                        readonly prop: "lat";
                        readonly as: "number";
                    };
                    readonly lng: {
                        readonly prop: "lng";
                        readonly as: "number";
                    };
                    readonly shared_by: {
                        readonly prop: "sharedBy";
                        readonly as: "present";
                    };
                };
            }];
        };
        readonly embed: (_p: Props, ctx: ProjectDocumentContext) => SectionEmbed | null;
    };
    readonly Blog: {
        readonly role: "data";
        readonly copy: readonly ["kicker", "heading", "allLabel"];
        readonly links: readonly [{
            readonly label: "allLabel";
            readonly href: "allHref";
        }];
        readonly variant: "layout";
        readonly options: readonly ["kindFilter", "maxItems"];
        readonly hosted: readonly ["orgSlug", "siteId", "blogBase"];
        readonly data: {
            readonly source: "blog";
        };
    };
    readonly Collection: {
        readonly role: "data";
        readonly copy: readonly ["heading", "pluralLabel"];
        readonly links: readonly [{
            readonly label: "pluralLabel";
            readonly href: "moreHref";
        }];
        readonly variant: "layout";
        readonly options: readonly ["type", "term", "limit", "anchorId"];
        readonly hosted: readonly ["orgSlug", "siteId"];
        readonly data: {
            readonly source: (p: Props) => string;
            readonly lists: readonly [{
                readonly prop: "entries";
                readonly fields: {
                    readonly slug: "slug";
                    readonly title: "title";
                    readonly summary: "summary";
                    readonly url: "href";
                    readonly image_url: "hero_url";
                    readonly publish_at: "publish_at";
                    readonly terms: {
                        readonly prop: "terms";
                        readonly rows: {
                            readonly label: "label";
                        };
                    };
                    readonly authors: {
                        readonly prop: "authors";
                        readonly rows: {
                            readonly name: "name";
                            readonly role: "role_label";
                        };
                    };
                };
            }];
        };
    };
    readonly ContentPost: {
        readonly role: "data";
        readonly copy: readonly ["heading", "postHtml", "notesLabel", "linksHeading"];
        readonly links: readonly [{
            readonly list: "links";
            readonly label: "label";
            readonly href: "href";
        }];
        readonly variant: "layout";
        readonly options: readonly ["showTitle", "showDate", "anchorId"];
        readonly data: {
            readonly source: "entry";
            readonly rows: {
                readonly read: (p: Props) => {
                    slug: string | null;
                    title: unknown;
                    kind: string | null;
                    date: string | null;
                    media_url: string | null;
                    media_kind: string | null;
                    image_url: string | null;
                }[];
                readonly write: ([row]: Props[]) => {
                    [k: string]: unknown;
                };
            };
        };
    };
    readonly PlatformPlanks: {
        readonly role: "data";
        readonly copy: readonly ["kicker", "heading", "pdfLabel"];
        readonly links: readonly [{
            readonly label: "pdfLabel";
            readonly href: "pdfHref";
        }];
        readonly variant: "layout";
        readonly options: readonly ["anchorId"];
        readonly data: {
            readonly source: "platform";
            readonly lists: readonly [{
                readonly prop: "sections";
                readonly fields: {
                    readonly num: {
                        readonly prop: "num";
                        readonly fallback: (i: number) => string;
                    };
                    readonly title: "title";
                    readonly ethos: "ethos";
                    readonly icon: "icon";
                    readonly planks: {
                        readonly prop: "planks";
                        readonly rows: {
                            readonly headline: "headline";
                            readonly plain: "plain";
                            readonly full: "full";
                        };
                    };
                };
            }];
        };
    };
    readonly CandidateRoster: {
        readonly role: "data";
        readonly copy: readonly ["kicker", "heading", "allLabel", "candidatesEmptyCta"];
        readonly links: readonly [{
            readonly label: "allLabel";
            readonly href: "allHref";
        }];
        readonly variant: "layout";
        readonly options: readonly ["showFilters", "cycleYear", "anchorId"];
        readonly data: {
            readonly source: "candidates";
            readonly lists: readonly [{
                readonly prop: "entries";
                readonly fields: {
                    readonly name: "name";
                    readonly office: "office";
                    readonly level: "level";
                    readonly region: "region";
                    readonly issues: {
                        readonly prop: "issues";
                        readonly as: "strings";
                    };
                    readonly status: "status";
                    readonly donate_url: "donateUrl";
                    readonly web_url: "webUrl";
                    readonly image_url: "photoUrl";
                    readonly endorsed: {
                        readonly prop: "endorsed";
                        readonly as: "flag";
                    };
                };
            }];
        };
    };
    readonly TeamGrid: {
        readonly role: "data";
        readonly copy: readonly ["heading", "teamOpenRolesIntro", "interestButtonText"];
        readonly links: readonly [{
            readonly label: "interestButtonText";
            readonly href: "interestUrl";
        }];
        readonly variant: "layout";
        readonly options: readonly ["showOpenRoles", "anchorId"];
        readonly hosted: readonly ["campaignId", "pageId"];
        readonly data: {
            readonly source: "team";
            readonly lists: readonly [{
                readonly prop: "exec";
                readonly group: "exec";
                readonly fields: {
                    readonly name: "name";
                    readonly role: "role";
                    readonly bio: "bio";
                    readonly image_url: "photoUrl";
                    readonly link_url: "linkUrl";
                };
            }, {
                readonly prop: "staff";
                readonly group: "staff";
                readonly fields: {
                    readonly name: "name";
                    readonly role: "role";
                    readonly dept: "dept";
                    readonly image_url: "photoUrl";
                    readonly link_url: "linkUrl";
                };
            }, {
                readonly prop: "open";
                readonly group: "open";
                readonly fields: {
                    readonly role: "role";
                    readonly dept: "dept";
                    readonly blurb: "blurb";
                    readonly link_url: "linkUrl";
                };
            }, {
                readonly prop: "roster";
                readonly group: "roster";
                readonly fields: {
                    readonly body: "body";
                    readonly body_key: "bodyKey";
                    readonly seat: "seat";
                    readonly name: "name";
                    readonly since: "since";
                    readonly term_ends: "termEnds";
                    readonly is_officer: {
                        readonly prop: "isOfficer";
                        readonly as: "flag";
                    };
                    readonly photo_url: "photoUrl";
                    readonly bio: "bio";
                    readonly link: "linkUrl";
                    readonly url: "url";
                };
            }];
        };
    };
    readonly Membership: {
        readonly role: "data";
        readonly copy: readonly ["kicker", "heading", "body", "joinLabel", "benefitsHeading", "note"];
        readonly links: readonly [{
            readonly label: "joinLabel";
            readonly href: "joinHref";
        }];
        readonly variant: "layout";
        readonly options: readonly ["anchorId"];
        readonly data: {
            readonly source: "membership";
            readonly lists: readonly [{
                readonly prop: "paths";
                readonly fields: {
                    readonly name: "name";
                    readonly model: "model";
                    readonly monthly_cents: {
                        readonly prop: "monthly_cents";
                        readonly as: "number";
                    };
                    readonly annual_cents: {
                        readonly prop: "annual_cents";
                        readonly as: "number";
                    };
                    readonly lifetime_cents: {
                        readonly prop: "lifetime_cents";
                        readonly as: "number";
                    };
                    readonly onetime_cents: {
                        readonly prop: "onetime_cents";
                        readonly as: "number";
                    };
                    readonly symbolic: {
                        readonly prop: "symbolic";
                        readonly as: "flag";
                    };
                    readonly featured: {
                        readonly prop: "featured";
                        readonly as: "flag";
                    };
                    readonly featured_label: "featured_label";
                    readonly benefits: {
                        readonly prop: "benefits";
                        readonly as: "strings";
                    };
                };
            }];
        };
    };
    readonly Booking: {
        readonly role: "data";
        readonly copy: readonly ["kicker", "heading", "body", "pickLabel"];
        readonly variant: "layout";
        readonly options: readonly ["inlineSlots", "slotsLink", "anchorId"];
        readonly data: {
            readonly source: "booking";
            readonly lists: readonly [{
                readonly prop: "types";
                readonly fields: {
                    readonly name: "name";
                    readonly slug: "slug";
                    readonly description: "description";
                    readonly duration_minutes: {
                        readonly prop: "duration_minutes";
                        readonly as: "number";
                    };
                    readonly durations: "durations";
                    readonly host_first_name: "host_first_name";
                    readonly location_kind: "location_kind";
                    readonly price_cents: {
                        readonly prop: "price_cents";
                        readonly as: "number";
                    };
                    readonly url: "url";
                };
            }];
        };
    };
    readonly Classroom: {
        readonly role: "data";
        readonly copy: readonly ["heading", "kicker"];
        readonly links: readonly [];
        readonly variant: "layout";
        readonly options: readonly ["limit", "anchorId"];
        readonly hosted: readonly ["orgSlug", "siteId"];
        readonly data: {
            readonly source: "courses";
            readonly lists: readonly [{
                readonly prop: "courses";
                readonly fields: {
                    readonly slug: "slug";
                    readonly title: "title";
                    readonly summary: "summary";
                    readonly url: "url";
                    readonly hero_url: "hero_url";
                    readonly lesson_count: {
                        readonly prop: "lesson_count";
                        readonly as: "number";
                    };
                    readonly total_seconds: {
                        readonly prop: "total_seconds";
                        readonly as: "number";
                    };
                    readonly access: "access";
                    readonly locked: {
                        readonly prop: "locked";
                        readonly as: "flag";
                    };
                };
            }];
        };
    };
    readonly Course: {
        readonly role: "data";
        readonly copy: readonly [];
        readonly variant: "layout";
        readonly options: readonly ["courseSlug", "anchorId"];
    };
    readonly Lesson: {
        readonly role: "data";
        readonly copy: readonly [];
        readonly variant: "layout";
        readonly options: readonly ["courseSlug", "anchorId"];
    };
    readonly Locations: {
        readonly role: "presentational";
        readonly copy: readonly ["kicker", "heading", "body"];
        readonly options: readonly ["showVenue", "anchorId"];
        readonly data: {
            readonly source: "locations";
            readonly lists: readonly [{
                readonly prop: "items";
                readonly fields: {
                    readonly name: "name";
                    readonly label: "label";
                    readonly location: "address";
                    readonly note: "note";
                    readonly href: "href";
                    readonly linkLabel: "linkLabel";
                    readonly lat: {
                        readonly prop: "lat";
                        readonly as: "number";
                    };
                    readonly lng: {
                        readonly prop: "lng";
                        readonly as: "number";
                    };
                };
            }];
        };
    };
    readonly ConventionHero: {
        readonly role: "presentational";
        readonly copy: readonly ["kicker", "heading", "body"];
        readonly media: readonly ["photoUrl"];
        readonly options: readonly ["anchorId"];
    };
    readonly ConventionFacts: {
        readonly role: "presentational";
        readonly copy: readonly [];
        readonly options: readonly ["anchorId"];
    };
    readonly ConventionPackages: {
        readonly role: "presentational";
        readonly copy: readonly ["kicker", "heading", "body"];
        readonly variant: "layout";
        readonly options: readonly ["anchorId"];
    };
    readonly ConventionProgram: {
        readonly role: "presentational";
        readonly copy: readonly ["kicker", "heading", "body"];
        readonly variant: "layout";
        readonly options: readonly ["anchorId"];
    };
    readonly ConventionSpeakers: {
        readonly role: "presentational";
        readonly copy: readonly ["kicker", "heading", "body"];
        readonly variant: "layout";
        readonly options: readonly ["anchorId"];
    };
    readonly ConventionSponsors: {
        readonly role: "presentational";
        readonly copy: readonly ["kicker", "heading", "body"];
        readonly options: readonly ["anchorId"];
    };
    readonly ConventionRegister: {
        readonly role: "presentational";
        readonly copy: readonly ["kicker", "heading", "body"];
        readonly variant: "layout";
        readonly options: readonly ["anchorId"];
    };
    readonly ConventionPages: {
        readonly role: "presentational";
        readonly copy: readonly ["kicker", "heading", "body"];
        readonly options: readonly ["anchorId"];
    };
    readonly Donate: {
        readonly role: "compliance";
        readonly copy: readonly ["heading", "storyHeadline", "storyBody"];
        readonly media: readonly ["storyImageUrl"];
        readonly variant: "layout";
        readonly embed: (p: Props, ctx: ProjectDocumentContext) => SectionEmbed | null;
    };
    readonly FormBlock: {
        readonly role: "compliance";
        readonly copy: readonly ["heading"];
        readonly variant: "layout";
        readonly embed: (p: Props, ctx: ProjectDocumentContext) => SectionEmbed | null;
    };
    readonly PollBlock: {
        readonly role: "compliance";
        readonly copy: readonly ["heading"];
        readonly variant: "layout";
        readonly embed: (p: Props, ctx: ProjectDocumentContext) => SectionEmbed | null;
    };
    readonly Petition: {
        readonly role: "compliance";
        readonly copy: readonly ["heading", "emphasis", "legendHeading", "addressedTo", "goalNote", "volunteerPrompt"];
        readonly variant: "header";
        readonly options: readonly ["mapStyle", "datasetPreset", "datasetArea", "badgeNoun", "uncategorizedLabel", "volunteerAsk", "recognition", "signPath", "anchorId"];
        readonly data: {
            readonly source: "petition";
            readonly lists: readonly [{
                readonly prop: "asks";
                readonly fields: {
                    readonly title: "title";
                    readonly body: "body";
                };
            }, {
                readonly prop: "statTiles";
                readonly group: "tile";
                readonly fields: {
                    readonly label: "label";
                    readonly value: "value";
                    readonly note: "note";
                };
            }];
        };
        readonly hosted: readonly ["pageId", "landing"];
        readonly embed: (p: Props, ctx: ProjectDocumentContext) => SectionEmbed | null;
    };
    readonly Store: {
        readonly role: "compliance";
        readonly copy: readonly ["heading"];
        readonly variant: "layout";
        readonly embed: (_p: Props, ctx: ProjectDocumentContext) => SectionEmbed | null;
    };
    readonly Event: {
        readonly role: "compliance";
        readonly copy: readonly ["heading"];
        readonly variant: "layout";
        readonly embed: (p: Props, ctx: ProjectDocumentContext) => SectionEmbed | null;
    };
    readonly Calendar: {
        readonly role: "compliance";
        readonly copy: readonly ["heading"];
        readonly variant: "opensOn";
        readonly embed: (_p: Props, ctx: ProjectDocumentContext) => SectionEmbed | null;
    };
    readonly SignupCapture: {
        readonly role: "compliance";
        readonly copy: readonly ["kicker", "heading", "lede"];
        readonly variant: "layout";
        readonly embed: typeof signupEmbed;
    };
    readonly SocialFrame: {
        readonly role: "compliance";
        readonly copy: readonly ["heading"];
        readonly variant: "family";
    };
    readonly Advocacy: {
        readonly role: "compliance";
        readonly copy: readonly ["heading"];
        readonly variant: "layout";
        readonly embed: (p: Props, ctx: ProjectDocumentContext) => SectionEmbed | null;
    };
};
type ContentApiBlockType = keyof typeof CONTENT_API_BLOCKS;
/**
 * The chrome blocks the Content API projects inside an area item's sections
 * only (ProjectDocumentContext.areaItem), never in a page's own `sections`:
 * an un-updated site drawing unknown types through its default section never
 * suddenly shows one there. A TakeoverBanner is its headline and pitch.
 */
declare const CONTENT_API_AREA_BLOCKS: {
    readonly TakeoverBanner: {
        readonly role: "presentational";
        readonly copy: readonly ["headline", "pitch"];
    };
};
/**
 * Each block's band and bleed when its props set neither — a copy of
 * BAND_INTRINSICS in packages/site/src/components/band.tsx (shared cannot
 * import the block library). content-api.test.ts reads that file and fails
 * when the two differ. Chrome blocks carry no band.
 */
declare const BLOCK_BAND_INTRINSICS: Record<string, {
    role: SectionBand;
    bleed: SectionBleed;
}>;
/** A data section's rows written back to the props they were read from. */
declare function dataProps(spec: ContentApiDataSpec, data: SectionData | undefined): Props;
/**
 * A baked page document as the Content API's ordered sections. Pure: the api
 * bakes the document (published snapshot, inlined synced sections, bake
 * deltas) and this only reads it. Chrome blocks and unknown types are dropped.
 */
declare function projectDocument(doc: {
    content?: unknown;
}, ctx: ProjectDocumentContext): Section[];
/**
 * The block props a presentational or data section renders from: the inverse
 * of its CONTENT_API_BLOCKS entry (copy, media, links, variant, options and
 * rows back to the props they were read from; band and bleed as the props the
 * block reads). Null for a compliance or chrome section, which renders from
 * its own props. The block's `hosted` props are not here: they never reach a
 * section. A projection made with an empty `apiOrigin` leaves asset paths as
 * authored, so its props match the block's.
 */
declare function sectionProps(section: Section): Props | null;
/**
 * The props BackGold's own renderer draws a presentational or data block
 * from: the block projected alone and read back through `sectionProps`, its
 * `hosted` props carried from the block as stored, and the block's own id
 * (none when it has none). Null for a compliance, chrome or unknown block,
 * which renders from its own props.
 */
declare function projectedBlockProps(block: {
    type: string;
    props: Props;
}, ctx: ProjectDocumentContext): Props | null;

export { type AreaItem, type Areas, type AreasResponse, type Author, type AuthorResponse, type AuthorsResponse, BLOCK_BAND_INTRINSICS, CONTENT_API_AREA_BLOCKS, CONTENT_API_BLOCKS, CONTENT_API_PREFIX, CONVENTION_SECTION_TYPES, type CollectionDetail, type CollectionResponse, type CollectionSummary, type CollectionsResponse, type CompleteInfoSurfaceResponse, ContentAccessLevel, type ContentApiBlockRole, type ContentApiBlockSpec, type ContentApiBlockType, type ContentApiDataSpec, type ContentApiEmbedUrls, type ContentApiError, type ContentApiLegal, type ContentApiLinkSpec, type ContentApiRowField, type ContentApiRowFields, type ContentApiRowList, ContentFieldKind, type ContentTypeField, type ContentTypeSummary, type ConventionAddon, type ConventionDay, type ConventionEntitlement, type ConventionOffer, type ConventionPackage, type ConventionPackageWindow, type ConventionProgram, type ConventionRoom, type ConventionSession, type ConventionSpeaker, type ConventionSponsor, type ConventionSponsors, type ConventionSponsorship, type ConventionTrack, type ConventionWindow, type CourseDetail, type CourseLesson, type CourseProgress, type CourseResponse, type CourseSummary, type CoursesResponse, DOOR_HEADER, EVENTS_WINDOW_MAX_DAYS, type EmbedLook, type EmbedLookColors, type EmbedLookFont, type EmbedLookPage, type EmbedLookToken, type EntriesResponse, type Entry, type EntryAuthor, type EntryCursor, type EntryDetail, type EntryLock, type EntryRenditions, type EntryResponse, type EntryTerm, type EventConvention, type EventConventionResponse, type EventDetail, type EventLiveCounts, EventPackageSaleState, EventPhase, type EventResponse, type EventTypeSummary, type EventsListRow, type EventsLiveResponse, type EventsResponse, GUEST_CLAIM_COOKIE, LIVE_STREAM_CACHE_CONTROL, type LessonProgressRequest, type LessonProgressResponse, type LessonResponse, type LiveResponse, type LiveStream, LiveStreamStatus, MODULE_VERSION_HEADER, type Material, type MenuItem, type MenuResponse, type MenuShowsOn, type MenuShowsOnPage, type MenuTarget, type OfficialRosterSeat, PETITION_RECRUITER_ROWS, PREVIEW_HEADER, PRODUCT_ATTR_FILTERS_MAX, PRODUCT_ATTR_KEY_PATTERN, PRODUCT_ATTR_VALUE_MAX, PRODUCT_FACET_VALUES_MAX, type PageResponse, type PageSummary, type PagesResponse, type PetitionDistrictCounts, type PetitionDistrictFigures, type PetitionOfficial, type PetitionOfficialFigures, type PetitionOfficialsEvent, type PetitionRecruiter, type PetitionRecruiterFigures, type PetitionRecruiters, type PolicySurfaceResponse, type ProductAttribute, type ProductCollectionRef, type ProductDepartment, type ProductDepartmentTerm, type ProductDetail, type ProductFacet, type ProductFacetValue, type ProductItem, type ProductLive, type ProductPhoto, type ProductQuestion, type ProductResponse, type ProductSeo, type ProductSummary, type ProductTerm, type ProductsLiveResponse, type ProductsResponse, type ProjectDocumentContext, type PublicBill, type PublicBillPlank, type PublicBillPosition, type PublicBillResponse, type PublicBillRow, type PublicBillSponsor, type PublicBillStep, type PublicBillsResponse, type RedirectsResponse, type RunApplicationSurfaceResponse, type RunSurfaceResponse, SECTION_BANDS, SECTION_BLEEDS, SECTION_LAYOUTS, SITE_CHROME_LAYOUTS, SITE_PATH_MAX, SITE_RETURN_PATH_RE, type Section, type SectionBand, type SectionBleed, type SectionData, type SectionEmbed, type SectionLayout, type SectionLayoutType, type SectionLink, type SectionLinkTarget, type SectionMedia, type SectionOption, type SectionPetition, type SectionsResponse, type ShiftLiveCounts, type ShiftSubject, type ShiftsListRow, type ShiftsLiveResponse, type ShiftsResponse, type SiteAnalytics, type SiteArea, type SiteBill, type SiteBillFollow, type SiteBillResponse, type SiteChromeClosing, type SiteChromeLink, type SiteChromeResponse, type SiteFooterLayout, type SiteHeaderLayout, SiteMenuKey, type SiteModule, type SitePreviewResponse, type SiteResponse, type SiteTheme, type SiteThemeColors, type SiteThemeFont, type SiteThemeTokens, type SitemapResponse, SitemapUrlKind, type StatFigures, SurfaceCompleteInfoState, type SurfaceNotice, type SurfaceResponse, SurfaceRunApplicationState, SurfaceRunState, SurfaceVolunteerCancelState, TEMPLATE_SECTION_TYPES, type TemplateSectionType, type TermsResponse, type TypesResponse, UNNAMED_RECRUITER, VISITOR_COOKIE, VISITOR_HEADER, VISITOR_PROGRESS_PATH, VISITOR_RENEW_HEADER, VISITOR_RENEW_WINDOW_SECONDS, VISITOR_RETURN_PATH, VISITOR_SIGN_IN_PATH, VISITOR_SIGN_OUT_PATH, VISITOR_TOKEN_TTL_SECONDS, type Visitor, type VisitorExchangeRequest, type VisitorExchangeResponse, type VisitorResponse, type VolunteerCancelSurfaceResponse, advocacyEmbed, contentApiEmbedUrls, dataProps, decodeEntryCursor, embedLookCss, encodeEntryCursor, isSafeContentHref, isSitePath, maskSiteKey, petitionDistrictsShow, petitionHeaderFramesBlock, petitionHeaderHasMap, petitionHeaderIsDrawn, petitionHeaderIsLanding, petitionOfficialsEventOf, petitionOfficialsOf, projectDocument, projectedBlockProps, sectionProps, siteKeyKind, statFigureText, statTileFigure, topRecruiters };
