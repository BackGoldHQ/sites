// Which component renders each section type, by the type's name in BackGold.
// `<Section components={sections}>` (from @backgold/astro) looks a section up
// here as '<Type>:<variant>' first, where the variant is the section's stored
// layout (the Layout chosen in BackGold), then as '<Type>'; a type that is
// not listed renders through the package's DefaultSection, so a block
// BackGold adds later still shows. The areas (src/layouts/Site.astro and the
// Sidebar in src/pages/[...path].astro) draw their sections through this map
// too, TakeoverBanner among them.
//
// Money and consent modules (`frames`, below) are deliberately not listed in
// `sections`: they render as BackGold's own embed, which keeps contribution
// limits, receipts and consent on BackGold's side. Do not add them there.
//
// The Convention sections draw the one event a convention site is bound to, and
// nothing on any other site (src/lib/convention.ts).
//
// To give one layout a component of its own, add it as '<Type>:<layout>'
// (for example 'Hero:split'); every other layout of the type keeps '<Type>'.

import About from './About.astro'
import Blog from './Blog.astro'
import Booking from './Booking.astro'
import CandidateRoster from './CandidateRoster.astro'
import CaseStudies from './CaseStudies.astro'
import Classroom from './Classroom.astro'
import Collection from './Collection.astro'
import Comparison from './Comparison.astro'
import ContentPost from './ContentPost.astro'
import ConventionFacts from './ConventionFacts.astro'
import ConventionHero from './ConventionHero.astro'
import ConventionPackages from './ConventionPackages.astro'
import ConventionPages from './ConventionPages.astro'
import ConventionProgram from './ConventionProgram.astro'
import ConventionRegister from './ConventionRegister.astro'
import ConventionSpeakers from './ConventionSpeakers.astro'
import ConventionSponsors from './ConventionSponsors.astro'
import Countdown from './Countdown.astro'
import Course from './Course.astro'
import Cta from './Cta.astro'
import EventsList from './EventsList.astro'
import Faq from './Faq.astro'
import Financials from './Financials.astro'
import Hero from './Hero.astro'
import Issues from './Issues.astro'
import Leaderboard from './Leaderboard.astro'
import Lesson from './Lesson.astro'
import Locations from './Locations.astro'
import MapSection from './Map.astro'
import MediaKit from './MediaKit.astro'
import Membership from './Membership.astro'
import MovementMap from './MovementMap.astro'
import MovementTicker from './MovementTicker.astro'
import Pathways from './Pathways.astro'
import PdfEmbed from './PdfEmbed.astro'
import PetitionDistricts from './PetitionDistricts.astro'
import PetitionOfficials from './PetitionOfficials.astro'
import PetitionRecruiters from './PetitionRecruiters.astro'
import PlatformPlanks from './PlatformPlanks.astro'
import Portfolio from './Portfolio.astro'
import Progress from './Progress.astro'
import QuickDonate from './QuickDonate.astro'
import QuoteStrip from './QuoteStrip.astro'
import Resources from './Resources.astro'
import SampleBallot from './SampleBallot.astro'
import Scorecard from './Scorecard.astro'
import Services from './Services.astro'
import ShareKit from './ShareKit.astro'
import SocialFeed from './SocialFeed.astro'
import StatCards from './StatCards.astro'
import Stories from './Stories.astro'
import TakeoverBanner from './TakeoverBanner.astro'
import TeamGrid from './TeamGrid.astro'
import VideoEmbed from './VideoEmbed.astro'
import VoterTools from './VoterTools.astro'

export const sections = {
  Hero,
  About,
  Issues,
  StatCards,
  Cta,
  QuoteStrip,
  VideoEmbed,
  PdfEmbed,
  Progress,
  Countdown,
  Map: MapSection,
  MovementMap,
  Blog,
  Collection,
  ContentPost,
  EventsList,
  PlatformPlanks,
  CandidateRoster,
  TeamGrid,
  Leaderboard,
  SocialFeed,
  MovementTicker,
  PetitionDistricts,
  PetitionRecruiters,
  PetitionOfficials,
  TakeoverBanner,
  Services,
  Booking,
  Faq,
  Portfolio,
  CaseStudies,
  Stories,
  Resources,
  Pathways,
  Comparison,
  Membership,
  MediaKit,
  Locations,
  Classroom,
  Course,
  Lesson,
  Financials,
  ShareKit,
  QuickDonate,
  Scorecard,
  VoterTools,
  SampleBallot,
  ConventionHero,
  ConventionFacts,
  ConventionPackages,
  ConventionProgram,
  ConventionSpeakers,
  ConventionSponsors,
  ConventionRegister,
  ConventionPages,
}

/** The types that are BackGold's own frame, drawn by the package's DefaultSection. */
const frames = ['Donate', 'FormBlock', 'PollBlock', 'Petition', 'Store', 'Event', 'Calendar', 'SignupCapture', 'SocialFrame', 'Advocacy']

/** Whether this project draws the type: a component above, or BackGold's frame. */
export function hasComponent(type: string): boolean {
  return Object.hasOwn(sections, type) || frames.includes(type)
}
