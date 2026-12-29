import { Areas, AreasResponse, AuthorResponse, AuthorsResponse, SiteBillResponse, PublicBillsResponse, CollectionResponse, CollectionsResponse, CompleteInfoSurfaceResponse, CourseResponse, CoursesResponse, EntriesResponse, EntryResponse, EventConventionResponse, EventResponse, EventsResponse, EventsLiveResponse, LessonResponse, LessonProgressResponse, LiveResponse, MenuResponse, Section, PageResponse, PagesResponse, PolicySurfaceResponse, ProductResponse, ProductsResponse, ProductsLiveResponse, RedirectsResponse, RunApplicationSurfaceResponse, RunSurfaceResponse, SectionsResponse, ShiftsResponse, ShiftsLiveResponse, SiteResponse, SiteModule, SitemapResponse, TermsResponse, TypesResponse, VisitorResponse, VisitorExchangeResponse, VolunteerCancelSurfaceResponse } from './content-api.js';
import './constants-BbgZRtuv.js';

/**
 * One example of every headless Content API response, in the contract's own
 * shape: each is typed against its response type in content-api.ts, so tsc
 * fails when a field is added to or removed from the contract without the
 * example.
 *
 * Read by the api's OpenAPI document (each response's `example`, through
 * CONTENT_API_EXAMPLES), the frontend Developer page's sample (`pageExample`)
 * and the @backgold/content client's tests. Type imports only, so the file
 * loads on its own.
 */

/**
 * A page's areas: a dated countdown banner in Top banner (its `until` set; an
 * item whose `until` has passed is never sent), nothing in Sidebar, a sign-up
 * above the footer, framed by its reusable section. Every area of the site is
 * present by key.
 */
declare const areasExample: Areas;
declare const legalExample: {
    readonly disclaimer: "Paid for by Pine Valley for Liberty. Not authorized by any candidate or candidate’s committee.";
    readonly required: true;
};
declare const siteExample: SiteResponse;
declare const menuExample: MenuResponse;
declare const pagesExample: PagesResponse;
declare const pageExample: PageResponse;
declare const sectionsExample: SectionsResponse;
declare const typesExample: TypesResponse;
declare const entriesExample: EntriesResponse;
declare const entryExample: EntryResponse;
declare const areasResponseExample: AreasResponse;
declare const termsExample: TermsResponse;
declare const authorsExample: AuthorsResponse;
declare const authorExample: AuthorResponse;
declare const redirectsExample: RedirectsResponse;
declare const sitemapExample: SitemapResponse;
declare const eventsExample: EventsResponse;
declare const eventExample: EventResponse;
declare const eventConventionExample: EventConventionResponse;
declare const eventsLiveExample: EventsLiveResponse;
/**
 * The party's store at `?department=apparel&attr=fit:Unisex`: the tee (a
 * fitted tee is the department's other listing), the department tree with
 * counts, one collection, and the two facets Apparel defines — fabric,
 * counted under the fit filter, and fit with Unisex chosen, whose sibling
 * keeps its count because a facet is counted without its own key's filter.
 */
declare const productsExample: ProductsResponse;
/** The tee's own page: three sizes as items, the department's attributes, the JSON-LD, the sign as a related listing. */
declare const productExample: ProductResponse;
/** The island's read for the tee: the large just sold out, and the per-unit question the line asks. */
declare const productsLiveExample: ProductsLiveResponse;
declare const collectionsExample: CollectionsResponse;
declare const collectionExample: CollectionResponse;
/** Two open public shifts: one of the town hall's with room, one standalone that is full. */
declare const shiftsExample: ShiftsResponse;
declare const shiftsLiveExample: ShiftsLiveResponse;
declare const billsExample: PublicBillsResponse;
/** HB 41's page: its stage line, summary, sponsor, the organization's position, its contact-your-legislator embed and its follow form. */
declare const billExample: SiteBillResponse;
/** SB 12's page: published with no position, no contact-your-legislator page and no follow form. */
declare const billWithoutPositionExample: SiteBillResponse;
/** The organization's channel is live: the town hall, streamed from the Grange. */
declare const liveExample: LiveResponse;
declare const coursesExample: CoursesResponse;
declare const courseExample: CourseResponse;
declare const lessonExample: LessonResponse;
declare const lessonProgressExample: LessonProgressResponse;
declare const visitorExample: VisitorResponse;
declare const visitorExchangeExample: VisitorExchangeResponse;
/** The run-for-office door, rendered (its markup and stylesheet cut short here). */
declare const siteModuleExample: SiteModule;
/** A Form section as a template site's page read carries it: the frame, and the same form rendered. */
declare const moduleSectionExample: Section;
declare const runSurfaceExample: RunSurfaceResponse;
declare const runApplicationSurfaceExample: RunApplicationSurfaceResponse;
declare const policySurfaceExample: PolicySurfaceResponse;
declare const completeInfoSurfaceExample: CompleteInfoSurfaceResponse;
declare const volunteerCancelSurfaceExample: VolunteerCancelSurfaceResponse;
/** Each response's example, by its OpenAPI schema name (the api's openapi-content.test.ts holds each against its schema). */
declare const CONTENT_API_EXAMPLES: Record<string, unknown>;

export { CONTENT_API_EXAMPLES, areasExample, areasResponseExample, authorExample, authorsExample, billExample, billWithoutPositionExample, billsExample, collectionExample, collectionsExample, completeInfoSurfaceExample, courseExample, coursesExample, entriesExample, entryExample, eventConventionExample, eventExample, eventsExample, eventsLiveExample, legalExample, lessonExample, lessonProgressExample, liveExample, menuExample, moduleSectionExample, pageExample, pagesExample, policySurfaceExample, productExample, productsExample, productsLiveExample, redirectsExample, runApplicationSurfaceExample, runSurfaceExample, sectionsExample, shiftsExample, shiftsLiveExample, siteExample, siteModuleExample, sitemapExample, termsExample, typesExample, visitorExample, visitorExchangeExample, volunteerCancelSurfaceExample };
