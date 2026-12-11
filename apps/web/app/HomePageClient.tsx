'use client'

import Link from 'next/link'
import { CheckIcon } from '@heroicons/react/24/outline'
import SiteHeader from '../components/SiteHeader'
import SiteFooter from '../components/SiteFooter'
import { useAuth } from '../lib/clerk-ui'
import { withoutUnavailableFeatures } from './pricing/tiers'
import ProofExhibit from './_home/ProofExhibit'
import JsonLd from '../components/JsonLd'
import { homeJsonLd } from '../lib/structured-data'
import {
  advertised,
  BENEFITS,
  STEPS,
  PRICING_TIERS,
  TOOL_CATEGORY_LINKS,
  CAPABILITIES,
} from './_home/data'

// The home page as a proofing desk (DESIGN.md → Proposal: The Proofing Desk).
// The `proof-desk` wrapper switches the whole document to the desk's tokens:
// cool off-white, black ink, one correction pencil. The hero shows the
// product (a voice sample beside a draft marked up against it); everything
// under it stays quiet so that exhibit is the one loud thing. Nothing
// animates itself in: the first paint is the final paint.

const primaryButton = 'cta-primary h-12 rounded-xs px-7 text-base font-semibold'
const secondaryButton = 'cta-secondary h-12 rounded-xs px-7 text-base'
const textLink =
  'font-medium underline decoration-border decoration-2 underline-offset-4 transition-colors hover:text-mark hover:decoration-mark'
const section = 'mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-20 lg:px-8 lg:py-24'
const sectionTitle = 'text-[clamp(1.75rem,3.4vw,2.6rem)] text-balance'
const lead = 'mt-4 max-w-prose text-lg leading-relaxed text-muted-foreground text-pretty'

interface Cta {
  href: string
  label: string
}

export default function Home(): React.ReactElement {
  const isClerkConfigured = !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
  const { isLoaded, isSignedIn } = useAuth()

  // Render the signed-out CTA until Clerk positively reports a session.
  // Clerk's <SignedIn>/<SignedOut> BOTH render nothing while clerk.browser.js
  // is still loading — and forever if it fails to load — which left the hero
  // with a subhead, an empty gap, and a "No credit card required" line
  // pointing at no button. The primary action must not depend on a
  // third-party script being reachable.
  const showSignedInCta = isClerkConfigured && isLoaded && isSignedIn
  const startFreeHref = isClerkConfigured ? '/sign-up' : '/auth'

  const primaryCta: Cta = showSignedInCta
    ? { href: '/generate', label: 'Start generating' }
    : { href: startFreeHref, label: 'Start free' }
  const secondaryCta: Cta = showSignedInCta
    ? { href: '/brand', label: 'Open brand voice' }
    : { href: '/pricing', label: 'View plans' }

  return (
    <div className="proof-desk">
      {/* Rendered here, not in the server page: a server component's output is
       * sent twice (HTML and the RSC payload), a client component's once, and
       * the home document has a byte budget (scripts/check-lighthouse-score.mjs). */}
      <JsonLd data={homeJsonLd()} />
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="min-h-screen">
        <Hero primary={primaryCta} secondary={secondaryCta} />
        <Rule />
        <Demo />
        <Rule />
        <HowItWorks />
        <Rule />
        <ToolTypes />
        <Rule />
        <Capabilities />
        <Rule />
        <Plans />
        <ClosingCta primary={primaryCta} />
      </main>
      <SiteFooter />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Sections
// ---------------------------------------------------------------------------

/** A hairline between sections, held to the content column's padding. */
function Rule(): React.ReactElement {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <hr className="gallery-rule" />
    </div>
  )
}

function Hero({ primary, secondary }: { primary: Cta; secondary: Cta }): React.ReactElement {
  return (
    <section className="mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-6 md:pb-20 lg:px-8 lg:pt-16">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-end lg:gap-16">
        {/* The h1 is the LCP element and paints in the server HTML. */}
        <h1 className="text-[clamp(2.6rem,6.4vw,5.4rem)] font-extrabold leading-none tracking-[-0.04em]">
          Drafts your editor doesn&rsquo;t have to rewrite.
        </h1>
        <div className="lg:pb-2">
          <p className="max-w-xl text-lg leading-relaxed text-muted-foreground text-pretty">
            Blog AI learns your brand&rsquo;s voice from writing you&rsquo;ve already published,
            drafts SEO posts in it, and scores every draft against it. Review becomes a
            read-through, not a rewrite.
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link href={primary.href} className={primaryButton}>
              {primary.label}
            </Link>
            <Link href={secondary.href} className={secondaryButton}>
              {secondary.label}
            </Link>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            The free plan needs no credit card. Voice training and scoring come with Pro.
          </p>
        </div>
      </div>

      <ProofExhibit className="mt-12 lg:mt-16" />

      <dl className="mt-14 grid gap-x-10 gap-y-7 border-t-2 border-foreground pt-8 sm:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(13rem,1fr))]">
        {advertised(BENEFITS).map((benefit) => (
          <div key={benefit.title}>
            <dt className="font-semibold">{benefit.title}</dt>
            <dd className="mt-1.5 leading-relaxed text-muted-foreground">{benefit.description}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

/** The narrated product demo; the captions are burned into the video. */
function Demo(): React.ReactElement {
  return (
    <section className={section} aria-labelledby="demo-heading">
      <h2 id="demo-heading" className={sectionTitle}>
        See it in 66 seconds
      </h2>
      <p className={lead}>
        A walk through saving your brand voice, picking a workflow and queuing a batch of drafts.
      </p>
      <video
        className="mt-10 aspect-video w-full max-w-4xl border border-border bg-card"
        src="/videos/blog-ai-demo.mp4"
        controls
        playsInline
        preload="metadata"
        aria-label="Blog AI demo video"
      />
    </section>
  )
}

function HowItWorks(): React.ReactElement {
  return (
    <section className={section}>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <div>
          <h2 className={sectionTitle}>From your best writing to a draft you can publish</h2>
          <p className={lead}>
            Save your standards once. Every draft after that starts from them instead of a blank
            prompt.
          </p>
        </div>
        <ol className="divide-y divide-border border-y border-border">
          {STEPS.map((step) => (
            <li key={step.number} className="grid grid-cols-[3rem_1fr] gap-4 py-6 sm:py-7">
              <span aria-hidden="true" className="text-3xl font-extrabold leading-none tabular-nums">
                {step.number}
              </span>
              <div className="min-w-0">
                <h3 className="text-xl">{step.title}</h3>
                <p className="mt-2 max-w-prose leading-relaxed text-muted-foreground">
                  {step.description}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

function ToolTypes(): React.ReactElement {
  return (
    <section className={section}>
      <h2 className={sectionTitle}>A tool for each kind of copy</h2>
      <p className={lead}>
        Eight categories, from blog posts to video scripts, each with its own templates, rather than
        one prompt box for everything.
      </p>
      <nav className="mt-8 max-w-4xl" aria-label="Browse tools by category">
        <ul className="flex flex-wrap gap-x-7 gap-y-3 text-lg">
          {TOOL_CATEGORY_LINKS.map((category) => (
            <li key={category.key}>
              <Link href={`/tools/category/${category.key}`} className={textLink}>
                {category.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <p className="mt-10">
        <Link href="/tool-directory" className={textLink}>
          Browse the full directory
        </Link>
      </p>
    </section>
  )
}

function Capabilities(): React.ReactElement {
  return (
    <section className={section}>
      <h2 className={sectionTitle}>What the paid plans add</h2>
      <p className={lead}>Each upgrade takes a step out of producing content, not just a limit.</p>
      <ul className="mt-10 divide-y divide-border border-y border-border">
        {advertised(CAPABILITIES).map((cap) => (
          <li key={cap.title} className="grid gap-2 py-5 sm:grid-cols-[8rem_1fr] sm:gap-8 sm:py-6">
            <span className="pt-1 text-sm font-semibold text-muted-foreground">{cap.tier}</span>
            <div className="min-w-0">
              <h3 className="text-xl">{cap.title}</h3>
              <p className="mt-1.5 max-w-prose leading-relaxed text-muted-foreground">
                {cap.description}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

/**
 * The pricing teaser as a ledger on a white proof sheet: three columns divided
 * by hairlines, the price set large in tabular figures, features as hairline
 * rows with the check in ink. The hero holds this view's one primary button,
 * so every plan's action here is the secondary shape.
 */
function Plans(): React.ReactElement {
  return (
    <section className={section}>
      <h2 className={sectionTitle}>Plans that grow with you</h2>
      <p className={lead}>
        Start with the core workflow, then move up when you need more volume, brand controls and
        bulk production.
      </p>

      <div className="mt-12 grid divide-y divide-border border border-border bg-card md:grid-cols-3 md:divide-x md:divide-y-0">
        {PRICING_TIERS.map((tier) => (
          <div key={tier.name} className="flex flex-col p-6 sm:p-8">
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="text-2xl">{tier.name}</h3>
              {tier.highlighted ? (
                <span className="font-margin text-lg italic text-mark">Most teams pick this</span>
              ) : null}
            </div>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{tier.description}</p>

            <p className="mt-6 flex items-baseline gap-1.5">
              <span className="text-5xl font-extrabold tracking-tight tabular-nums">{tier.price}</span>
              <span className="text-sm text-muted-foreground">{tier.period}</span>
            </p>

            <ul className="mt-8 grow divide-y divide-border border-y border-border" role="list">
              {withoutUnavailableFeatures(tier.features).map((feature) => (
                <li key={feature} className="flex items-start gap-3 py-3 text-sm">
                  <CheckIcon className="mt-0.5 size-4 shrink-0 text-foreground" aria-hidden="true" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>

            <Link href={tier.href} className={`${secondaryButton} mt-8 w-full`}>
              {tier.cta}
            </Link>
          </div>
        ))}
      </div>

      <p className="mt-8">
        <Link href="/pricing" className={textLink}>
          Compare every feature
        </Link>
      </p>
    </section>
  )
}

function ClosingCta({ primary }: { primary: Cta }): React.ReactElement {
  return (
    <section className="border-t-2 border-foreground">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-16 sm:px-6 md:py-20 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-end lg:gap-16 lg:px-8 lg:py-24">
        <h2 className="text-[clamp(2rem,4.4vw,3.6rem)] font-extrabold leading-none tracking-[-0.04em]">
          Give your editor a lighter week.
        </h2>
        <div>
          <p className="max-w-xl text-lg leading-relaxed text-muted-foreground text-pretty">
            Use Blog AI when prompt-by-prompt writing stops scaling and every draft needs the same
            voice, structure and keywords.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-6">
            <Link href={primary.href} className={primaryButton}>
              {primary.label}
            </Link>
            <Link href="/brand" prefetch={false} className={textLink}>
              See how brand voice works
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
