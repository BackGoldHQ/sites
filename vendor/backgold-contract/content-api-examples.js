// src/content-api-examples.ts
var areasExample = {
  top_banner: [
    {
      key: "levy-vote-countdown",
      label: "Levy vote countdown",
      from: null,
      until: "2026-11-04T05:59:00.000Z",
      sections: [
        {
          id: "TakeoverBanner-1",
          type: "TakeoverBanner",
          band: "plain",
          bleed: "full",
          variant: null,
          copy: { headline: "Vote no on the levy Nov 3", pitch: "Polls open at 7. Find yours in a minute." },
          media: {},
          links: [],
          options: {}
        }
      ]
    }
  ],
  sidebar: [],
  above_footer: [
    {
      key: "join-the-newsletter",
      label: "Join the newsletter",
      from: "2026-10-20T05:00:00.000Z",
      until: null,
      sections: [
        {
          id: "SignupCapture-1",
          type: "SignupCapture",
          band: "panel",
          bleed: "full",
          variant: null,
          copy: {
            kicker: "The weekly letter",
            heading: "Get the weekly update",
            lede: "What happened this week, what is next, and where to show up."
          },
          media: {},
          links: [],
          options: {},
          embed: {
            iframe: "https://api.backgold.com/embed/signup/section/3f9c2e7a1b5d4c8e9a0f6b2d7e1c4a85/SignupCapture-1",
            script: "https://secure.backgold.com/embed.js"
          }
        }
      ]
    }
  ]
};
var legalExample = {
  disclaimer: "Paid for by Pine Valley for Liberty. Not authorized by any candidate or candidate\u2019s committee.",
  required: true
};
var siteExample = {
  site: {
    id: "cd_8f2a",
    name: "Pine Valley for Liberty",
    domain: "pinevalleyliberty.org",
    mode: "headless",
    favicon_url: "https://api.backgold.com/api/media-files/med_logo",
    meta_domain_verification: "x7k2q9w4m1p8z3r6t5v0n2b8c4d6f1",
    pack: "liberty-blue",
    style: '{"width":"full"}',
    theme: {
      id: "thm_3c9e",
      name: "Pine Valley Navy",
      heading_transform: "uppercase",
      heading_weight: 700,
      radius_px: 4,
      light: {
        colors: { primary: "#1b3a5c", secondary: "#0f2238", accent: "#c8102e", bg: null, backdrop: null },
        tokens: {
          bg: "#EEF1F6",
          surface: "#FFFFFF",
          surface_2: "#F4F7FB",
          ink: "#111827",
          muted: "#55607A",
          faint: "#929CB2",
          line: "#E4E8F0",
          line_strong: "#D2D8E6",
          accent_1: "#1b3a5c",
          accent_2: "#17314e",
          accent_text: "#c8102e",
          accent_ink: "#ffffff",
          accent_soft: "#1b3a5c1f",
          accent_line: "#1b3a5c55",
          hero_1: "#0f2238",
          hero_2: "#0a1624",
          map_open: "#D9DFEA",
          map_open_h: "#C5CEDE",
          map_stroke: "#FFFFFF"
        }
      },
      dark: {
        colors: { primary: "#6d9ccc", secondary: "#0f2238", accent: "#c8102e", bg: "#16181d", backdrop: "#101216" },
        tokens: {
          bg: "#101216",
          surface: "#16181d",
          surface_2: "#1d1f24",
          ink: "#FFFFFF",
          muted: "#9d9ea0",
          faint: "#7f8083",
          line: "#2d2f34",
          line_strong: "#68696c",
          accent_1: "#6d9ccc",
          accent_2: "#8ab0d6",
          accent_text: "#d9586d",
          accent_ink: "#0e0e0f",
          accent_soft: "#6d9ccc26",
          accent_line: "#6d9ccc55",
          hero_1: "#0f2238",
          hero_2: "#0a1624",
          map_open: "#323438",
          map_open_h: "#45464a",
          map_stroke: "#16181d"
        }
      },
      fonts: {
        heading: {
          family: "Roboto Slab",
          stack: `"Roboto Slab",Georgia,'Times New Roman',Times,serif`,
          source: "fontsource",
          files: [
            { weight: 400, url: "https://api.backgold.com/lp-runtime/5d1c0a7e9b3f42c6a8e17d90b2f4c3a65e8d1b7f0a2c9e4d6b3f8a1c7e5d2b90.woff2" },
            { weight: 700, url: "https://api.backgold.com/lp-runtime/a4e2f8c1d7b3096e5f2a8c4d1b7e3f90c6a2d8e4f1b7c3a9e5d2f8b4c1a7e3d6.woff2" }
          ]
        },
        body: {
          family: "Inter",
          stack: '"Inter",ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif',
          source: "builtin",
          files: [
            { weight: 400, url: "https://api.backgold.com/lp-runtime/8909904ab6c872eb994093482a88a28eca2cd95912d7b6fecd72103b0dc07edc.woff2" },
            { weight: 500, url: "https://api.backgold.com/lp-runtime/f3779f1efccc4bdcdf9c0a02ab95bf6bd092ed09c48c08cedc725889edd1d19f.woff2" },
            { weight: 600, url: "https://api.backgold.com/lp-runtime/f9a06e79cd3a2a20951c0f0e28f66dd0e6d3fda73911d640a2125c8fcb78f21a.woff2" },
            { weight: 700, url: "https://api.backgold.com/lp-runtime/6f56409fd3d64bb85f7d070bce20749db2d66b6d63cec586cc22d1c761be2491.woff2" },
            { weight: 800, url: "https://api.backgold.com/lp-runtime/a7d0a50f15d389cad679238466bdb5fc9787aa0715719064ce25abaff042820d.woff2" }
          ]
        }
      },
      css_url: "https://api.backgold.com/api/content/v1/site/theme.css"
    },
    brand: { logo_url: "https://api.backgold.com/api/media-files/med_logo", primary_color: "#1b3a5c", secondary_color: "#f4efe6", accent_color: "#c8102e", palette_id: null },
    social: [{ platform: "facebook", url: "https://facebook.com/pinevalleyliberty" }],
    seo: { title: "Pine Valley for Liberty", description: "Lower taxes, open books, school choice." },
    chrome: {
      header: { layout: "bar", show_name: false },
      footer: {
        layout: "columns",
        blurb: "A party for people who would rather be left alone.",
        address: "PO Box 112\nPine Valley, CA 91962",
        phone: "(619) 555-0142",
        legal_links: [{ label: "Privacy policy", url: "https://pinevalleyliberty.org/privacy" }],
        copyright: null,
        closing: null
      }
    },
    event: null
  },
  areas: [
    { key: "top_banner", name: "Top banner" },
    { key: "sidebar", name: "Sidebar" },
    { key: "above_footer", name: "Above the footer" }
  ],
  legal: legalExample,
  version: 184,
  org_name: "Pine Valley for Liberty",
  // The example is the organization's home site, which never links to itself.
  org_url: null,
  // A site built elsewhere (`mode: 'headless'`) gets no reporting block.
  analytics: null
};
var menuExample = {
  menu: { key: "primary" },
  items: [
    { id: "nav_1", label: "Issues", kind: "page", target: { kind: "page", page_id: "lp_issues", slug: "issues" }, url: "/issues", external: false, header_button: false, shows_on: { rule: "only_pages", pages: [{ id: "lp_issues", url: "/issues" }] }, children: [] },
    {
      id: "nav_2",
      label: "Get involved",
      kind: "group",
      target: { kind: "group" },
      url: null,
      external: false,
      header_button: false,
      shows_on: { rule: "every_page" },
      children: [
        { id: "nav_3", label: "Volunteer", kind: "section", target: { kind: "section", page_id: "lp_home", slug: "home", anchor: "volunteer" }, url: "/#volunteer", external: false, header_button: false, shows_on: { rule: "except_pages", pages: [{ id: "lp_home", url: "/" }] }, children: [] },
        { id: "nav_4", label: "Our chapter", kind: "external", target: { kind: "external", url: "https://chapter.example.org" }, url: "https://chapter.example.org", external: true, header_button: false, shows_on: { rule: "every_page" }, children: [] }
      ]
    },
    { id: "nav_donate", label: "Donate", kind: "donate", target: { kind: "donate" }, url: "https://pine-valley.backgold.com/donate", external: false, header_button: true, shows_on: { rule: "donation_pages" }, children: [] }
  ]
};
var pagesExample = {
  pages: [
    { id: "lp_home", slug: "home", title: "Home", url: "/", is_home: true, published_at: "2026-09-30T14:00:00.000Z", updated_at: "2026-10-01T09:12:00.000Z", takes_donations: true }
  ]
};
var pageExample = {
  page: {
    id: "lp_home",
    slug: "home",
    title: "Home",
    url: "/",
    is_home: true,
    published_at: "2026-09-30T14:00:00.000Z",
    takes_donations: true,
    meta: { title: "Pine Valley for Liberty", description: "Freeze the levy.", image_url: null }
  },
  sections: [
    {
      id: "Hero-1",
      type: "Hero",
      band: "contrast",
      bleed: "full",
      variant: "split",
      copy: {
        headline: "Keep more of what you earn.",
        subheadline: "Freeze the levy and post every check online.",
        ctaText: "Get involved"
      },
      media: { imageUrl: { url: "https://api.backgold.com/api/lp-assets/a1/hero.webp" } },
      links: [{ label: "Get involved", target: { kind: "page", slug: "get-involved" }, url: "/get-involved" }],
      options: { photoTint: "brand" }
    },
    {
      id: "Donate-1",
      type: "Donate",
      band: "panel",
      bleed: "full",
      variant: null,
      copy: { heading: "Fund the fight for lower taxes" },
      media: {},
      links: [],
      options: {},
      embed: { iframe: "https://secure.backgold.com/embed/d/df_general", script: "https://secure.backgold.com/embed.js" }
    },
    {
      id: "Petition-1",
      type: "Petition",
      band: "plain",
      bleed: "full",
      variant: "none",
      copy: { heading: "Freeze the levy" },
      media: {},
      links: [],
      options: {},
      data: {
        source: "petition",
        items: [],
        petition: {
          slug: "freeze-the-levy",
          title: "Freeze the levy",
          text_html: '<p>We, the undersigned residents of Pine Valley, ask the county board to hold the property levy at this year\u2019s rate.</p><p>Read the budget: <a href="https://pinevalley.example.gov/budget" target="_blank" rel="noopener noreferrer">https://pinevalley.example.gov/budget</a></p>',
          addressed_to: "The Pine Valley County Board",
          signature_count: 1284,
          open: true,
          goal: 2e3,
          share_pictures: {
            square: "https://api.backgold.com/api/petition-pages/pine-valley/freeze-the-levy/picture/square.png?count=1284",
            story: "https://api.backgold.com/api/petition-pages/pine-valley/freeze-the-levy/picture/story.png?count=1284"
          }
        }
      },
      embed: {
        iframe: "https://secure.backgold.com/embed/p/pine-valley/freeze-the-levy",
        script: "https://secure.backgold.com/embed.js"
      }
    },
    {
      id: "StatCards-1",
      type: "StatCards",
      band: "plain",
      bleed: "full",
      variant: "row",
      copy: {},
      media: {},
      links: [],
      options: {},
      data: {
        source: "stats",
        items: [
          { label: "Signatures", value: "1,284", note: "Residents of Pine Valley.", accent: true, live: "signatures" },
          { label: "Public votes taken", value: "0", note: null, accent: false }
        ]
      }
    },
    {
      id: "PetitionDistricts-1",
      type: "PetitionDistricts",
      band: "plain",
      bleed: "full",
      variant: null,
      copy: { kicker: "Who has signed", heading: "Every council member has constituents on this list" },
      media: {},
      links: [],
      options: {},
      data: {
        source: "petition_districts",
        items: [
          {
            place: { geoid: "4800001", name: "Pine Valley" },
            label_kind: "district",
            districts: [
              { key: "4800001-1", label: "1", count: 520, few: false },
              { key: "4800001-2", label: "2", count: null, few: true },
              { key: "4800001-3", label: "3", count: 371, few: false }
            ],
            elsewhere: 386,
            total: 1284
          }
        ]
      },
      embed: {
        iframe: "https://api.backgold.com/embed/petition-districts/page_1/PetitionDistricts-1",
        script: "https://secure.backgold.com/embed.js"
      }
    },
    {
      id: "PetitionRecruiters-1",
      type: "PetitionRecruiters",
      band: "plain",
      bleed: "full",
      variant: null,
      copy: { heading: "Top recruiters" },
      media: {},
      links: [],
      options: { max: 5 },
      data: {
        source: "petition_recruiters",
        items: [
          { rank: 1, name: "James T.", count: 34 },
          { rank: 2, name: "Marisol R.", count: 28 },
          { rank: 3, name: "A neighbor", count: 1 }
        ]
      },
      embed: {
        iframe: "https://api.backgold.com/embed/petition-recruiters/page_1/PetitionRecruiters-1",
        script: "https://secure.backgold.com/embed.js"
      }
    },
    {
      id: "PetitionOfficials-1",
      type: "PetitionOfficials",
      band: "plain",
      bleed: "full",
      variant: null,
      copy: { kicker: "Who decides", heading: "Three council members", lede: "Each of them votes on the levy in January.", standHeading: "Where they stand on a public vote" },
      media: {},
      links: [],
      options: { showHearing: true },
      data: {
        source: "petition_officials",
        items: [
          {
            officials: [
              {
                id: "official_1",
                name: "Theo Brandt",
                title: "District 1",
                stance: "supports",
                source_url: "https://example.org/minutes/oct-14",
                source_label: "Oct 14 minutes",
                noted_at: "2026-10-15T15:00:00.000Z"
              },
              { id: "official_2", name: "Renata Holloway", title: "District 2", stance: null, source_url: null, source_label: null, noted_at: null },
              {
                id: "official_3",
                name: "Paul Merrin",
                title: "District 3",
                stance: "opposes",
                source_url: "https://example.org/statement",
                source_label: null,
                noted_at: "2026-10-20T15:00:00.000Z"
              }
            ],
            positions: { org_name: "Pine Valley Liberty" },
            event: {
              name: "Public Safety Committee",
              label: "The hearing",
              starts_at: "2027-01-21T19:00:00.000Z",
              timezone: "America/Chicago",
              venue_name: "City Hall",
              city: "Pine Valley",
              state: "TX",
              is_online: false,
              page_url: "https://app.backgold.com/e/pine-valley/public-safety-committee"
            }
          }
        ]
      },
      embed: {
        iframe: "https://api.backgold.com/embed/petition-officials/page_1/PetitionOfficials-1",
        script: "https://secure.backgold.com/embed.js"
      }
    },
    {
      id: "Map-1",
      type: "Map",
      band: "plain",
      bleed: "full",
      variant: null,
      copy: { heading: "Where we are organized", litLabel: "Chartered", darkLabel: "Not yet" },
      media: { geoUrl: { url: "https://api.backgold.com/lp-runtime/3f9a1c.json" } },
      links: [],
      options: { geoId: "tx-counties", regionTotal: 254, regionNoun: "county" },
      data: {
        source: "regions",
        items: [
          { region: "Travis", status: "lit", url: "https://travis.example.org", is_new: true },
          { region: "Hays", status: "dark", url: null, is_new: false }
        ]
      }
    },
    {
      id: "CandidateRoster-1",
      type: "CandidateRoster",
      band: "plain",
      bleed: "full",
      variant: null,
      copy: { heading: "Our candidates" },
      media: {},
      links: [],
      options: { showFilters: true },
      data: {
        source: "candidates",
        items: [
          {
            name: "Pat Lee",
            office: "State House",
            level: "State",
            region: "District 31, TX",
            issues: ["Property taxes", "School choice"],
            status: "On the ballot",
            donate_url: "https://patlee.example.org/donate",
            web_url: "https://patlee.example.org",
            image_url: "https://api.backgold.com/api/media-files/med_pat"
          }
        ]
      }
    },
    {
      id: "TeamGrid-1",
      type: "TeamGrid",
      band: "plain",
      bleed: "full",
      variant: null,
      copy: { heading: "Leadership", interestButtonText: "Ask about running" },
      media: {},
      links: [{ label: "Ask about running", target: { kind: "page", slug: "run" }, url: "/run" }],
      options: { showOpenRoles: true },
      data: {
        source: "team",
        items: [
          {
            group: "roster",
            body: "Pine Valley Liberty Party",
            body_key: "pb_9f2",
            seat: "Chair",
            name: "Rowan Achterberg",
            since: "2023-04-15",
            term_ends: "2027-04-10",
            is_officer: true,
            photo_url: "https://api.backgold.com/api/media-files/med_rowan",
            bio: "Runs a hardware store in Osgood and has chaired the party since the 2023 convention.",
            link: "https://rowan.example.org",
            url: "https://pinevalleyliberty.org"
          },
          {
            group: "roster",
            body: "Pine Valley Liberty Party",
            body_key: "pb_9f2",
            seat: "At-large",
            name: null,
            since: null,
            term_ends: null,
            is_officer: false,
            photo_url: null,
            bio: null,
            link: null,
            url: "https://pinevalleyliberty.org"
          },
          {
            group: "roster",
            body: "Staff",
            body_key: "staff",
            seat: "Field director",
            name: "Sam Ortiz",
            since: null,
            term_ends: null,
            is_officer: false,
            photo_url: null,
            bio: null,
            link: null,
            url: null
          }
        ]
      }
    }
  ],
  areas: areasExample,
  legal: legalExample
};
var sectionsExample = {
  section: { key: "town-halls", label: "Town halls", kind: "custom", role: null },
  sections: [
    {
      id: "Hero-1",
      type: "Hero",
      band: "contrast",
      bleed: "full",
      variant: "centered",
      copy: { kicker: "Town halls", headline: "Ask us anything.", ctaText: "", secondaryText: "Send a question" },
      media: {},
      links: [{ label: "Send a question", target: { kind: "page", slug: "contact" }, url: "/contact" }],
      options: {},
      section_ref: { key: "town-halls", label: "Town halls" }
    },
    {
      id: "EventsList-1",
      type: "EventsList",
      band: "plain",
      bleed: "full",
      variant: "agenda",
      copy: { kicker: "In person", heading: "Come to a meeting", allLabel: "All events" },
      media: {},
      links: [
        {
          label: "All events",
          target: { kind: "surface", surface: "events", path: "/events" },
          url: "https://pine-valley.backgold.com/events"
        }
      ],
      options: { max: 3, actions: "buttons" },
      data: {
        source: "events",
        items: [
          {
            id: "evt_2k9",
            title: "Town hall",
            starts_at: "2026-10-09T00:00:00.000Z",
            ends_at: null,
            timezone: "America/Chicago",
            location: "Pine Valley Library",
            is_virtual: false,
            type: "blank",
            registration_closed: false,
            url: "https://pine-valley.backgold.com/events/town-hall",
            sells_tickets: false,
            tickets_url: null,
            lat: null,
            lng: null
          }
        ]
      },
      section_ref: { key: "town-halls", label: "Town halls" }
    },
    {
      id: "About-1",
      type: "About",
      band: "plain",
      bleed: "full",
      variant: "left",
      copy: {
        heading: "Your host",
        role: "Pat Lee, candidate for State House",
        signature: "Pat Lee",
        body: "Pat has lived in Pine Valley for twenty years."
      },
      media: { photoUrl: { url: "https://api.backgold.com/api/media-files/med_pat" } },
      links: [],
      options: { photoStyle: "photo" },
      section_ref: { key: "town-halls", label: "Town halls" }
    },
    {
      id: "Cta-1",
      type: "Cta",
      band: "contrast",
      bleed: "contained",
      variant: "banner",
      copy: { eyebrow: "Can\u2019t make it?", heading: "Send us your question", donateButtonText: "", volunteerButtonText: "Ask a question" },
      media: { photoUrl: { url: "https://api.backgold.com/api/lp-assets/a1/town-hall.webp" } },
      links: [{ label: "Ask a question", target: { kind: "page", slug: "contact" }, url: "/contact" }],
      options: {},
      section_ref: { key: "town-halls", label: "Town halls" }
    }
  ]
};
var typesExample = {
  types: [
    {
      key: "endorsement",
      singular_label: "Endorsement",
      plural_label: "Endorsements",
      routable: true,
      url_base: "endorsements",
      built_in: false,
      index: null,
      fields: [
        { key: "quote", label: "Quote", kind: "long_text", required: true },
        { key: "tier", label: "Tier", kind: "choice", required: false, choices: ["Gold", "Silver"] }
      ]
    }
  ]
};
var entry = {
  id: "ci_7d1",
  slug: "levy-explained",
  type: "post",
  title: "The levy, explained",
  summary: "Where the money goes.",
  url: "/blog/levy-explained",
  hero: { url: "https://api.backgold.com/api/content-pages/pine-valley/hero/ci_7d1?v=1" },
  media_url: null,
  publish_at: "2026-09-29T12:00:00.000Z",
  updated_at: "2026-09-29T12:05:00.000Z",
  terms: [{ taxonomy: "tag", slug: "taxes", label: "Taxes" }],
  authors: [{ slug: "dana-k", display_name: "Dana K.", avatar_url: null, link_url: null, role: "Written by" }],
  access: "public",
  locked: false,
  lock: null,
  duration_seconds: null,
  episode_number: null,
  renditions: null,
  body: { markdown: "## Where it goes\n\nEvery dollar\u2026" },
  fields: { endorser: { kind: "entry", label: "Mayor Jones", slug: "mayor-jones" }, give_here: { kind: "form", label: "General fund", url: "https://pine-valley.backgold.com/donate/give" } }
};
var { body: _body, fields: _fields, ...entrySummary } = entry;
var entriesExample = {
  entries: [entrySummary],
  next_cursor: "MjAyNi0wOS0yOVQxMjowMDowMC4wMDBafGNpXzdkMQ",
  areas: areasExample
};
var entryExample = { entry, areas: areasExample };
var areasResponseExample = { areas: areasExample };
var termsExample = {
  taxonomy: { key: "tag", label: "Tags", hierarchical: false },
  terms: [{ id: "term_1", slug: "taxes", label: "Taxes", parent_id: null, position: 0 }]
};
var author = {
  slug: "dana-k",
  display_name: "Dana K.",
  bio: "Treasurer.",
  avatar_url: null,
  link_url: "https://example.org/dana"
};
var authorsExample = { authors: [author] };
var authorExample = { author };
var redirectsExample = {
  redirects: [
    { source: "/old-issues", destination: "/issues", status_code: 301 },
    { source: "/2022-slate", destination: null, status_code: 410 }
  ]
};
var sitemapExample = {
  urls: [
    { url: "https://pinevalleyliberty.org/", kind: "page", updated_at: "2026-10-01T09:12:00.000Z" },
    { url: "https://pinevalleyliberty.org/blog", kind: "type_index", updated_at: "2026-09-29T12:05:00.000Z" },
    { url: "https://pinevalleyliberty.org/blog/levy-explained", kind: "entry", updated_at: "2026-09-29T12:05:00.000Z" },
    { url: "https://pinevalleyliberty.org/store", kind: "store", updated_at: "2026-10-28T15:10:00.000Z" },
    { url: "https://pinevalleyliberty.org/store/departments/apparel", kind: "department", updated_at: "2026-10-28T15:10:00.000Z" },
    { url: "https://pinevalleyliberty.org/store/pine-valley-tee", kind: "product", updated_at: "2026-10-28T15:10:00.000Z" },
    { url: "https://pinevalleyliberty.org/collections/fall-drop", kind: "collection", updated_at: "2026-10-28T15:12:00.000Z" }
  ]
};
var eventsExample = {
  events: [
    {
      id: "evt_2k9",
      title: "Town hall",
      starts_at: "2026-10-09T00:00:00.000Z",
      ends_at: null,
      timezone: "America/Chicago",
      location: "Pine Valley Library",
      is_virtual: false,
      type: "blank",
      registration_closed: false,
      url: "https://pine-valley.backgold.com/events/town-hall",
      sells_tickets: false,
      tickets_url: null,
      lat: null,
      lng: null
    },
    {
      id: "evt_4m1",
      title: "Liberty dinner",
      starts_at: "2026-10-17T23:30:00.000Z",
      ends_at: "2026-10-18T02:00:00.000Z",
      timezone: "America/Chicago",
      location: "Pine Valley Grange",
      is_virtual: false,
      type: "fundraiser",
      registration_closed: false,
      url: "https://pine-valley.backgold.com/events/liberty-dinner",
      sells_tickets: true,
      tickets_url: "https://pine-valley.backgold.com/events/liberty-dinner",
      lat: 32.7767,
      lng: -96.797
    }
  ],
  types: [
    { key: "fundraiser", label: "Fundraiser", upcoming: 1 },
    { key: "blank", label: "Event", upcoming: 3 }
  ],
  next_cursor: "MjAyNi0xMC0xN1QyMzozMDowMC4wMDBafGV2dF80bTE"
};
var eventExample = {
  event: {
    ...eventsExample.events[1],
    slug: "liberty-dinner",
    description: "<p>Dinner with every candidate on the county ballot, and a few short speeches. <strong>Bring a neighbor.</strong></p>",
    venue: "Pine Valley Grange",
    address: "14 Rail Street, Pine Valley, TX 75001",
    image_url: "https://api.backgold.com/lp-assets/org_pv/dinner.jpg",
    directions_url: "https://www.google.com/maps/dir/?api=1&destination=32.7767%2C-96.797",
    embed: { iframe: "https://secure.backgold.com/embed/e/pine-valley/liberty-dinner", script: "https://secure.backgold.com/embed.js" }
  },
  areas: areasExample
};
var dinnerEarly = {
  kind: "early",
  label: "Early",
  price_cents: 7500,
  starts_at: "2026-08-01T05:00:00.000Z",
  ends_at: "2026-10-01T05:00:00.000Z"
};
var dinnerRegular = {
  kind: "regular",
  label: "Regular",
  price_cents: 1e4,
  starts_at: "2026-10-01T05:00:00.000Z",
  ends_at: "2026-10-17T23:30:00.000Z"
};
var eventConventionExample = {
  convention: {
    id: "evt_4m1",
    slug: "liberty-dinner",
    as_of: "2026-09-20T15:00:00.000Z",
    phase: "on_sale",
    sales_open_at: null,
    going: 88,
    seats_left: 12,
    offer: {
      packages: [
        {
          id: "ett_7c2",
          name: "Dinner seat",
          description: "A seat at dinner and the speeches after.",
          state: "on_sale",
          members_only: false,
          price_cents: 7500,
          window: dinnerEarly,
          next_window: dinnerRegular,
          opens_at: null,
          seats_left: 12,
          entitlements: [{ kind: "gala_seat", label: "Gala seat", count: 1 }],
          windows: [dinnerEarly, dinnerRegular]
        },
        {
          id: "ett_7c3",
          name: "Host committee",
          description: "A seat at dinner, the reception before it and a place at a host table.",
          state: "code",
          members_only: false,
          price_cents: null,
          window: null,
          next_window: null,
          opens_at: null,
          seats_left: null,
          entitlements: [
            { kind: "gala_seat", label: "Gala seat", count: 1 },
            { kind: "reception", label: "Receptions", count: 1 },
            { kind: "preferred_seating", label: "Preferred seating", count: 1 }
          ],
          windows: []
        }
      ],
      addons: [
        {
          id: "ead_2p8",
          name: "Reception before dinner",
          description: "An hour with the candidates, from 5:30.",
          price_cents: 5e3,
          sold_with: "either",
          requires: null,
          group: { kind: "reception", label: "Receptions" },
          entitlements: [{ kind: "reception", label: "Receptions", count: 1 }],
          included_in: ["ett_7c3"],
          seats_left: 31,
          sold_out: false
        }
      ],
      windows: [
        { kind: "early", label: "Early", starts_at: dinnerEarly.starts_at, ends_at: dinnerEarly.ends_at, open: true },
        { kind: "regular", label: "Regular", starts_at: dinnerRegular.starts_at, ends_at: dinnerRegular.ends_at, open: false }
      ]
    },
    program: {
      days: [
        {
          date: "2026-10-17",
          label: "Sat, Oct 17",
          sessions: [
            {
              id: "ses_5h1",
              kind: "social",
              title: "Reception with the candidates",
              description: null,
              starts_at: "2026-10-17T22:30:00.000Z",
              ends_at: "2026-10-17T23:30:00.000Z",
              room_id: "erm_1a4",
              track_id: null,
              speaker_ids: [],
              gate: "Reception",
              reservation: "none",
              seats_left: null
            },
            {
              id: "ses_5h2",
              kind: "meal",
              title: "Dinner and the candidates\u2019 speeches",
              description: "Every candidate on the county ballot, five minutes each.",
              starts_at: "2026-10-17T23:30:00.000Z",
              ends_at: "2026-10-18T02:00:00.000Z",
              room_id: "erm_1a5",
              track_id: "etr_3d2",
              speaker_ids: ["esp_9k3"],
              gate: "Gala",
              reservation: "required",
              seats_left: 12
            }
          ]
        }
      ],
      rooms: [
        { id: "erm_1a4", name: "Porch" },
        { id: "erm_1a5", name: "Main hall" }
      ],
      tracks: [{ id: "etr_3d2", name: "Program", color: "gold" }],
      speakers: [
        { id: "esp_9k3", name: "Dana Whitfield", title: "County chair", bio: "Chairs the county party and its rules committee.", photo_url: "https://api.backgold.com/lp-assets/org_pv/whitfield.jpg" }
      ]
    },
    sponsors: {
      tiers: [
        {
          name: "Table sponsors",
          sponsors: [
            { id: "esn_4t7", name: "Rail Street Hardware", logo_url: null, website_url: "https://railstreethardware.example" }
          ]
        }
      ],
      sponsorships: [
        {
          id: "est_6q1",
          name: "Table sponsor",
          description: "Your name on a table of eight and in the printed program.",
          price_cents: 1e5,
          left: 3,
          sold_out: false,
          benefits: [
            { kind: "logo_on_page", label: "Logo on the event page", count: 1 },
            { kind: "seats", label: "Included seats", count: 8 }
          ]
        }
      ],
      sponsorships_open: true,
      purchase_url: "https://app.backgold.com/e/pine-valley/liberty-dinner/sponsor"
    }
  }
};
var eventsLiveExample = {
  events: [
    { id: "evt_2k9", going: 41, seats_left: null },
    { id: "evt_4m1", going: 88, seats_left: 12 }
  ]
};
var teeSummary = {
  id: "prd_7h2",
  slug: "pine-valley-tee",
  name: "Pine Valley tee",
  short_description: "Heavyweight cotton, printed in the county.",
  url: "https://pinevalleyliberty.org/store/pine-valley-tee",
  buy_url: "https://secure.backgold.com/s/pine-valley/pine-valley-tee",
  photos: [{ url: "https://api.backgold.com/api/store-pages/pine-valley/photos/prd_7h2/pho_1" }],
  price_from_cents: 2500,
  price_to_cents: 2500,
  availability: "in_stock",
  department: [
    { taxonomy: "department", slug: "apparel", label: "Apparel", category_page: true },
    { taxonomy: "department", slug: "tees", label: "Tees", category_page: true }
  ],
  tags: [{ taxonomy: "tag", slug: "new", label: "New" }],
  collections: [{ slug: "fall-drop", title: "Fall drop" }],
  offering_kind: null,
  ships: true,
  counts_as_contribution: true,
  updated_at: "2026-10-28T15:10:00.000Z"
};
var yardSignSummary = {
  id: "prd_9c4",
  slug: "yard-sign",
  name: "Yard sign",
  short_description: "Two-sided, with the stake.",
  url: "https://pinevalleyliberty.org/store/yard-sign",
  buy_url: "https://secure.backgold.com/s/pine-valley/yard-sign",
  photos: [{ url: "https://api.backgold.com/api/store-pages/pine-valley/photos/prd_9c4/pho_1" }],
  price_from_cents: 1e3,
  price_to_cents: 1e3,
  availability: "low",
  department: [{ taxonomy: "department", slug: "signs", label: "Signs", category_page: true }],
  tags: [],
  collections: [{ slug: "fall-drop", title: "Fall drop" }],
  offering_kind: null,
  ships: true,
  counts_as_contribution: false,
  updated_at: "2026-10-20T09:00:00.000Z"
};
var fallDrop = {
  id: "col_3f1",
  slug: "fall-drop",
  title: "Fall drop",
  intro: "What the county chapters are wearing this fall.",
  url: "https://pinevalleyliberty.org/collections/fall-drop",
  cover: { url: "https://api.backgold.com/lp-assets/org_pv/fall-drop.jpg" },
  count: 2,
  updated_at: "2026-10-28T15:12:00.000Z"
};
var productsExample = {
  products: [teeSummary],
  departments: [
    { id: "trm_a1", slug: "apparel", label: "Apparel", parent_id: null, position: 0, count: 2 },
    { id: "trm_a2", slug: "tees", label: "Tees", parent_id: "trm_a1", position: 0, count: 2 },
    { id: "trm_s1", slug: "signs", label: "Signs", parent_id: null, position: 1, count: 1 }
  ],
  collections: [fallDrop],
  facets: [
    { key: "fabric", label: "Fabric", kind: "short_text", values: [{ value: "100% cotton", count: 1 }] },
    {
      key: "fit",
      label: "Fit",
      kind: "choice",
      values: [
        { value: "Fitted", count: 1 },
        { value: "Unisex", count: 1 }
      ]
    }
  ],
  next_cursor: null
};
var productExample = {
  product: {
    ...teeSummary,
    description_html: "<p>Printed by a union shop in Pine Valley. Wear it to the county fair.</p>",
    manufacturer: { name: "Valley Union Print Co." },
    ship_to: "buyer",
    items: [
      { id: "itm_1", name: "S", sku: "PV-TEE-S", upc: null, price_cents: 2500, compare_at_cents: null, availability: "in_stock" },
      { id: "itm_2", name: "M", sku: "PV-TEE-M", upc: null, price_cents: 2500, compare_at_cents: null, availability: "in_stock" },
      { id: "itm_3", name: "L", sku: "PV-TEE-L", upc: null, price_cents: 2500, compare_at_cents: null, availability: "low" }
    ],
    attributes: [
      { key: "fabric", label: "Fabric", kind: "short_text", value: "100% cotton" },
      { key: "fit", label: "Fit", kind: "choice", value: "Unisex" }
    ],
    seo: {
      title: "Pine Valley tee",
      description: "Heavyweight cotton, printed in the county.",
      image_url: "https://api.backgold.com/api/store-pages/pine-valley/photos/prd_7h2/pho_1"
    },
    structured_data: {
      "@context": "https://schema.org",
      "@type": "Product",
      name: "Pine Valley tee",
      description: "Heavyweight cotton, printed in the county.",
      image: ["https://api.backgold.com/api/store-pages/pine-valley/photos/prd_7h2/pho_1"],
      sku: "PV-TEE-S",
      offers: [
        { "@type": "Offer", sku: "PV-TEE-S", price: "25.00", priceCurrency: "USD", availability: "https://schema.org/InStock", url: "https://pinevalleyliberty.org/store/pine-valley-tee" },
        { "@type": "Offer", sku: "PV-TEE-M", price: "25.00", priceCurrency: "USD", availability: "https://schema.org/InStock", url: "https://pinevalleyliberty.org/store/pine-valley-tee" },
        { "@type": "Offer", sku: "PV-TEE-L", price: "25.00", priceCurrency: "USD", availability: "https://schema.org/LimitedAvailability", url: "https://pinevalleyliberty.org/store/pine-valley-tee" }
      ]
    },
    related: [yardSignSummary]
  },
  areas: areasExample
};
var productsLiveExample = {
  products: [
    {
      id: "prd_7h2",
      items: [
        { id: "itm_1", price_cents: 2500, compare_at_cents: null, availability: "in_stock" },
        { id: "itm_2", price_cents: 2500, compare_at_cents: null, availability: "in_stock" },
        { id: "itm_3", price_cents: 2500, compare_at_cents: null, availability: "out" }
      ],
      questions: [
        { label: "Chapter name to stitch", type: "text", required: false, options: null, placeholder: "Pine Valley", help: null, body: null, allow_other: false, scope: "unit" }
      ]
    }
  ]
};
var collectionsExample = { collections: [fallDrop], next_cursor: null };
var collectionExample = {
  collection: {
    ...fallDrop,
    body: { markdown: "Two things every chapter asked for, in time for the fair season." },
    products: [teeSummary, yardSignSummary]
  },
  areas: areasExample
};
var shiftsExample = {
  shifts: [
    {
      id: "shf_7q2",
      slug: "town-hall-greeters",
      title: "Town hall greeters",
      starts_at: "2026-10-08T23:00:00.000Z",
      ends_at: "2026-10-09T01:30:00.000Z",
      timezone: "America/Chicago",
      location: "Pine Valley Library",
      notes: "Meet at the front desk. Name tags are on us.",
      capacity: 8,
      signed_up: 5,
      waitlisted: 0,
      state: "open",
      subject: { kind: "event", slug: "town-hall" },
      access: "public",
      lock: null,
      signup_url: "https://pinevalleyliberty.org/volunteer/town-hall-greeters",
      signup_embed: { iframe: "https://api.backgold.com/embed/shift/pine-valley/town-hall-greeters", script: "https://secure.backgold.com/embed.js" }
    },
    {
      id: "shf_9d4",
      slug: "saturday-sign-crew",
      title: "Saturday sign crew",
      starts_at: "2026-10-10T14:00:00.000Z",
      ends_at: "2026-10-10T17:00:00.000Z",
      timezone: "America/Chicago",
      location: "14 Rail Street, Pine Valley",
      notes: null,
      capacity: 6,
      signed_up: 6,
      waitlisted: 0,
      state: "full",
      subject: { kind: "standalone", slug: null },
      access: "members",
      lock: { reason: "members", tag_label: null, org_name: "Pine Valley Liberty" },
      signup_url: "https://pinevalleyliberty.org/volunteer/saturday-sign-crew",
      signup_embed: { iframe: "https://api.backgold.com/embed/shift/pine-valley/saturday-sign-crew", script: "https://secure.backgold.com/embed.js" }
    }
  ],
  next_cursor: null
};
var shiftsLiveExample = {
  shifts: [
    { id: "shf_7q2", signed_up: 6, waitlisted: 0, state: "open" },
    { id: "shf_9d4", signed_up: 6, waitlisted: 2, state: "waitlist" }
  ]
};
var hb41Row = {
  slug: "88-hb-41",
  citation: "HB 41",
  title: "Open county budget hearings",
  chamber: "lower",
  stage: { label: "Committee", detail: "Government Oversight", step: 2 },
  stance: "support",
  latest_action: { text: "Referred to Government Oversight", at: "2026-10-02T00:00:00.000Z" },
  next_hearing: { date: "2026-10-14", committee: "Government Oversight" },
  path: "/bills/88-hb-41"
};
var sb12Row = {
  slug: "88-sb-12",
  citation: "SB 12",
  title: "Rural broadband easements",
  chamber: "upper",
  stage: { label: "Floor", detail: null, step: 3 },
  stance: null,
  latest_action: { text: "Reported out of Energy and Utilities", at: "2026-09-24T00:00:00.000Z" },
  next_hearing: null,
  path: "/bills/88-sb-12"
};
var billsExample = {
  bills: [hb41Row, sb12Row],
  total: 2,
  next_cursor: null,
  legislature: "Lakeland General Assembly",
  session_name: "88th General Assembly"
};
var billExample = {
  bill: {
    ...hb41Row,
    long_title: "To require that county budget hearings be held in public and recorded",
    steps: [
      { key: "introduced", label: "Introduced", state: "done", note: "2026-09-10" },
      { key: "committee", label: "Committee", state: "current", note: "Government Oversight" },
      { key: "floor", label: "Floor", state: "later", note: null },
      { key: "otherChamber", label: "Senate", state: "later", note: null },
      { key: "governor", label: "Governor", state: "later", note: null }
    ],
    summary: "Every county budget hearing would be open to the public, posted a week ahead and recorded.",
    sponsors: [{ name: "Rep. Avery Holm", party: null, chamber: "lower", district: "12" }],
    source_url: "https://legislature.lakeland.example/bills/88/hb41",
    comity_url: "https://comitynews.com/legislation/lk/88/hb/41?utm_source=backgold&utm_medium=integration",
    position: {
      kind: "support",
      heading: "We support HB 41",
      words: "Public money should be spent in public view. This bill opens the hearings where it is decided.",
      alignment: "aligns",
      alignment_label: "Aligns",
      planks: [{ number: 3, title: "Open government", bearing: "supports" }],
      platform: "Pine Valley Platform",
      adopted_at: "2026-10-03T15:00:00.000Z"
    },
    advocacy: { org_slug: "pine-valley", set_slug: "call-about-hb-41" },
    advocacy_embed: {
      iframe: null,
      script: "https://api.backgold.com/api/advocacy-pages/embed.js",
      mount: { "data-bg-advocacy": "", "data-org": "pine-valley", "data-set": "call-about-hb-41" }
    },
    follow: {
      open: true,
      org_id: "6f1c2a9e0b3d4e5f8a7b6c5d4e3f2a1b",
      turnstile: { site_key: "1x00000000000000000000AA", challenge_url: "https://api.backgold.com/embed/challenge" }
    },
    published_at: "2026-10-03T15:05:00.000Z"
  },
  legislature: "Lakeland General Assembly",
  session_name: "88th General Assembly"
};
var billWithoutPositionExample = {
  bill: {
    ...sb12Row,
    long_title: null,
    steps: [
      { key: "introduced", label: "Introduced", state: "done", note: "2026-08-20" },
      { key: "committee", label: "Committee", state: "done", note: "2026-09-01" },
      { key: "floor", label: "Floor", state: "current", note: null },
      { key: "otherChamber", label: "House", state: "later", note: null },
      { key: "governor", label: "Governor", state: "later", note: null }
    ],
    summary: null,
    sponsors: [{ name: "Sen. Rowan Pike", party: null, chamber: "upper", district: "4" }],
    source_url: "https://legislature.lakeland.example/bills/88/sb12",
    comity_url: "https://comitynews.com/legislation/lk/88/sb/12?utm_source=backgold&utm_medium=integration",
    position: null,
    advocacy: null,
    advocacy_embed: null,
    follow: null,
    published_at: "2026-09-25T18:00:00.000Z"
  },
  legislature: "Lakeland General Assembly",
  session_name: "88th General Assembly"
};
var liveExample = {
  live: {
    status: "live",
    video_id: "pV7c4Lh2TmQ",
    url: "https://www.youtube.com/watch?v=pV7c4Lh2TmQ",
    embed_url: "https://www.youtube.com/embed/pV7c4Lh2TmQ",
    title: "Town hall, live from the Grange",
    thumbnail_url: "https://i.ytimg.com/vi/pV7c4Lh2TmQ/maxresdefault_live.jpg",
    scheduled_start_at: null,
    started_at: "2026-10-08T23:02:00.000Z",
    channel_title: "Pine Valley for Liberty"
  }
};
var course = {
  id: "ci_c01",
  slug: "foundations",
  title: "Foundational Leadership",
  summary: "Short lessons on leading a local chapter.",
  url: "/courses/foundations",
  hero: { url: "https://api.backgold.com/api/content-pages/pine-valley/hero/ci_c01?v=1" },
  publish_at: "2026-10-01T12:00:00.000Z",
  updated_at: "2026-10-02T09:00:00.000Z",
  access: "signed_in",
  locked: false,
  lock: null,
  lesson_count: 3,
  total_seconds: 1010,
  progress: { completed: 1, total: 3, openable: 2, seconds_left: 290, next_lesson_slug: "decide-what-you-want" },
  body: { markdown: "Three lessons, about seventeen minutes in all." },
  lessons: [
    {
      id: "ci_l01",
      slug: "start-here",
      title: "Start here",
      summary: null,
      url: "/courses/foundations/start-here",
      hero: null,
      duration_seconds: 240,
      position: 0,
      access: "signed_in",
      locked: false,
      lock: null,
      completed: true,
      completed_at: "2026-10-14T18:20:00.000Z",
      position_seconds: 240
    },
    {
      id: "ci_l02",
      slug: "decide-what-you-want",
      title: "Decide what you want",
      summary: "One thing you want to be true in a year.",
      url: "/courses/foundations/decide-what-you-want",
      hero: null,
      duration_seconds: 290,
      position: 1,
      access: "signed_in",
      locked: false,
      lock: null,
      completed: false,
      completed_at: null,
      position_seconds: 72
    },
    {
      id: "ci_l03",
      slug: "run-the-meeting",
      title: "Run the meeting",
      summary: null,
      url: "/courses/foundations/run-the-meeting",
      hero: null,
      duration_seconds: 480,
      position: 2,
      access: "members",
      locked: true,
      lock: { reason: "members", tag_label: null, org_name: "Pine Valley for Liberty" },
      completed: false,
      completed_at: null,
      position_seconds: null
    }
  ],
  materials: [
    {
      title: "Course workbook",
      url: "https://api.backgold.com/api/media-files/med_4c1",
      file_name: "foundations-workbook.pdf",
      content_type: "application/pdf",
      size_bytes: 842113
    }
  ]
};
var { body: _courseBody, lessons: _courseLessons, materials: _courseMaterials, ...courseSummary } = course;
var coursesExample = { courses: [courseSummary], next_cursor: null, areas: areasExample };
var courseExample = { course, areas: areasExample };
var lessonExample = {
  lesson: {
    id: "ci_l02",
    slug: "decide-what-you-want",
    type: "video",
    title: "Decide what you want",
    summary: "One thing you want to be true in a year.",
    url: "/videos/decide-what-you-want",
    hero: null,
    media_url: "https://api.backgold.com/api/media-files/med_9f2",
    publish_at: "2026-10-01T12:00:00.000Z",
    updated_at: "2026-10-01T12:00:00.000Z",
    terms: [],
    authors: [],
    access: "signed_in",
    locked: false,
    lock: null,
    duration_seconds: 290,
    episode_number: 2,
    renditions: { "720": "https://api.backgold.com/api/media-files/med_9f2?size=720", "1080": "https://api.backgold.com/api/media-files/med_9f2?size=1080" },
    body: { markdown: "Three questions before the next lesson." },
    fields: {}
  },
  materials: [
    {
      title: "The three questions",
      url: "https://api.backgold.com/api/media-files/med_7d8",
      file_name: "three-questions-worksheet.pdf",
      content_type: "application/pdf",
      size_bytes: 96240
    }
  ],
  course,
  previous: { slug: "start-here", title: "Start here", url: "/courses/foundations/start-here" },
  next: { slug: "run-the-meeting", title: "Run the meeting", url: "/courses/foundations/run-the-meeting" },
  areas: areasExample
};
var lessonProgressExample = {
  progress: { completed: true, completed_at: "2026-10-18T15:04:00.000Z", position_seconds: 290 },
  course: { completed: 2, total: 3, openable: 2, seconds_left: 0, next_lesson_slug: null }
};
var visitorExample = { visitor: { first_name: "Dana", email: "dana.m@example.com", member: false } };
var visitorExchangeExample = {
  token: "YWNjdF8xLnNlc3NfMS5zaXRlX3B2LjE3NjA4MDA0MDA.3f9a\u2026",
  expires_at: "2026-10-18T16:00:00.000Z",
  visitor: { first_name: "Dana", email: "dana.m@example.com", member: false }
};
var siteModuleExample = {
  html: '<section class="gg-run" data-gg-island="rundoor" data-org="org_pv">\u2026</section>',
  css: ".bg-module[data-bg-look]{\u2026}",
  runtime: {
    src: "/lp-runtime/9f2c41d07be35a68.js",
    config: { portalOrigin: "https://giving.backgold.com", inline: true }
  }
};
var moduleSectionExample = {
  id: "FormBlock-1",
  type: "FormBlock",
  band: "plain",
  bleed: "full",
  variant: null,
  copy: { heading: "Ask us anything" },
  media: {},
  links: [],
  options: {},
  embed: { iframe: "https://pinevalleyliberty.org/f/pg_contact/FormBlock-1", script: "https://secure.backgold.com/embed.js" },
  module: { ...siteModuleExample, html: '<section id="form"><div class="gg-fb" data-gg-island="form">\u2026</div></section>' }
};
var runSurfaceExample = {
  state: "open",
  title: "Run for office with Pine Valley Liberty",
  module: siteModuleExample,
  notice: null
};
var runApplicationSurfaceExample = {
  state: "submitted",
  title: "Your application",
  module: null,
  notice: {
    heading: "We already have your application",
    body: "Pine Valley Liberty has your application for the 2026 cycle. If something has changed, reply to the email we sent you."
  }
};
var policySurfaceExample = {
  title: "Privacy Policy",
  html: '<h1>Privacy Policy</h1><p class="org">Pine Valley Liberty</p><p>This policy describes how Pine Valley Liberty handles the personal information supporters share through its pages.</p>'
};
var completeInfoSurfaceExample = {
  state: "open",
  title: "Two details for your gift",
  module: { ...siteModuleExample, html: '<section><div class="gg-fb"><h1>Two details for your gift</h1>\u2026</div></section>' },
  notice: null
};
var volunteerCancelSurfaceExample = {
  state: "open",
  title: "Town hall greeters",
  module: { ...siteModuleExample, html: '<section><div class="gg-sh-panel">\u2026</div></section>' },
  notice: null
};
var CONTENT_API_EXAMPLES = {
  SiteResponse: siteExample,
  SitePreviewResponse: { kind: "site", site: siteExample },
  MenuResponse: menuExample,
  PagesResponse: pagesExample,
  PageResponse: pageExample,
  SectionsResponse: sectionsExample,
  TypesResponse: typesExample,
  EntriesResponse: entriesExample,
  EntryResponse: entryExample,
  TermsResponse: termsExample,
  AuthorsResponse: authorsExample,
  AuthorResponse: authorExample,
  RedirectsResponse: redirectsExample,
  SitemapResponse: sitemapExample,
  AreasResponse: areasResponseExample,
  EventsResponse: eventsExample,
  EventResponse: eventExample,
  EventConventionResponse: eventConventionExample,
  EventsLiveResponse: eventsLiveExample,
  ShiftsResponse: shiftsExample,
  ShiftsLiveResponse: shiftsLiveExample,
  PublicBillsResponse: billsExample,
  SiteBillResponse: billExample,
  LiveResponse: liveExample,
  CoursesResponse: coursesExample,
  CourseResponse: courseExample,
  LessonResponse: lessonExample,
  LessonProgressResponse: lessonProgressExample,
  VisitorResponse: visitorExample,
  VisitorExchangeResponse: visitorExchangeExample,
  ProductsResponse: productsExample,
  ProductResponse: productExample,
  ProductsLiveResponse: productsLiveExample,
  CollectionsResponse: collectionsExample,
  CollectionResponse: collectionExample
};

export { CONTENT_API_EXAMPLES, areasExample, areasResponseExample, authorExample, authorsExample, billExample, billWithoutPositionExample, billsExample, collectionExample, collectionsExample, completeInfoSurfaceExample, courseExample, coursesExample, entriesExample, entryExample, eventConventionExample, eventExample, eventsExample, eventsLiveExample, legalExample, lessonExample, lessonProgressExample, liveExample, menuExample, moduleSectionExample, pageExample, pagesExample, policySurfaceExample, productExample, productsExample, productsLiveExample, redirectsExample, runApplicationSurfaceExample, runSurfaceExample, sectionsExample, shiftsExample, shiftsLiveExample, siteExample, siteModuleExample, sitemapExample, termsExample, typesExample, visitorExample, visitorExchangeExample, volunteerCancelSurfaceExample };
