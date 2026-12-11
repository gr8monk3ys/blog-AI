// The proofing desk's hero exhibit: a voice sample on one side, a generated
// draft marked up against it on the other, and the voice-match score the
// app really reports (tone, vocabulary, style). Built in HTML so it stays
// crisp, selectable and readable by a screen reader. It is an illustration,
// and it says so twice: on the sheet and in the caption.

const SCORES = [
  { label: 'Tone', value: 94 },
  { label: 'Vocabulary', value: 86 },
  { label: 'Style', value: 92 },
]

// Weighted as apps/api/src/brand/scorer.py weighs them (tone 0.40,
// vocabulary 0.25, style 0.35), so the example adds up the way the app does.
const OVERALL = Math.round(94 * 0.4 + 86 * 0.25 + 92 * 0.35)

const TRAITS = ['Short sentences', 'Contractions', 'Plain words, no jargon', 'A dry last line']

const NOTES = [
  'Plainer. Your samples say “the next morning.”',
  'Cut “leveraging.” It isn’t in your vocabulary.',
  'Too long and too formal. Break it up.',
]

function Cut({ children }: { children: React.ReactNode }): React.ReactElement {
  return (
    <del className="proof-del">
      <span className="sr-only">Cut: </span>
      {children}
    </del>
  )
}

function Insert({ children }: { children: React.ReactNode }): React.ReactElement {
  return (
    <ins className="proof-ins">
      <span className="sr-only">Insert: </span>
      {children}
    </ins>
  )
}

function NoteRef({ n }: { n: number }): React.ReactElement {
  return <sup className="ml-0.5 font-semibold text-mark">{n}</sup>
}

function VoiceSample(): React.ReactElement {
  return (
    <div className="border-b border-border px-5 py-6 sm:px-6 md:row-span-2 md:border-r md:border-b-0 lg:row-span-1">
      <p className="text-sm font-semibold">Your voice sample</p>
      <p className="mt-0.5 text-sm text-muted-foreground">From the Fernwood Coffee newsletter</p>
      <blockquote className="mt-4 border-l-2 border-foreground pl-4 text-[1.0625rem] leading-relaxed">
        We roast on Tuesdays and ship on Wednesdays. That&rsquo;s the whole schedule. If a bag
        sits for more than a week, we don&rsquo;t sell it. We drink it.
      </blockquote>
      <p className="mt-6 text-sm font-semibold">What the profile kept</p>
      <ul className="mt-2 divide-y divide-border border-y border-border text-sm">
        {TRAITS.map((trait) => (
          <li key={trait} className="py-2">
            {trait}
          </li>
        ))}
      </ul>
    </div>
  )
}

function VoiceScore(): React.ReactElement {
  return (
    <div className="w-full sm:w-52">
      <p className="flex items-baseline gap-2">
        <span className="text-4xl font-extrabold tracking-tight tabular-nums">{OVERALL}%</span>
        <span className="text-sm text-muted-foreground">voice match</span>
      </p>
      <dl className="mt-3 space-y-1.5 text-sm">
        {SCORES.map((score) => (
          <div key={score.label} className="grid grid-cols-[5.5rem_1fr_2.5rem] items-center gap-2">
            <dt className="text-muted-foreground">{score.label}</dt>
            <dd aria-hidden="true" className="h-1 bg-muted">
              <span className="block h-full bg-foreground" style={{ width: `${score.value}%` }} />
            </dd>
            <dd className="text-right tabular-nums">{score.value}%</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

function MarkedDraft(): React.ReactElement {
  return (
    <div className="min-w-0 border-b border-border lg:border-b-0">
      <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-5 border-b border-border px-5 py-5 sm:px-6">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">Generated draft, blog post</p>
          <p className="mt-1 text-xl font-bold leading-snug tracking-tight">
            How fresh is your coffee, really?
          </p>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Keyword: fresh roasted coffee delivery
          </p>
        </div>
        <VoiceScore />
      </div>
      <div className="max-w-[62ch] space-y-4 px-5 py-6 text-[1.0625rem] leading-[1.75] sm:px-6">
        <p>
          We roast every Tuesday and ship <Cut>within the shortest possible timeframe</Cut>{' '}
          <Insert>the next morning</Insert>
          <NoteRef n={1} />. Fresh roasted coffee delivery shouldn&rsquo;t need a calendar.
        </p>
        <p>
          <Cut>Leveraging our state-of-the-art process, we</Cut> <Insert>We</Insert>
          <NoteRef n={2} /> date every bag, so you always know how old your beans are.{' '}
          <Cut>It is our commitment that beans exceeding seven days will not be shipped.</Cut>{' '}
          <Insert>If a bag sits for more than a week, it doesn&rsquo;t ship.</Insert>
          <NoteRef n={3} />
        </p>
      </div>
    </div>
  )
}

function MarginNotes(): React.ReactElement {
  return (
    <div className="px-5 py-6 sm:px-6 md:col-start-2 lg:col-start-3 lg:border-l lg:border-border">
      <p className="text-sm font-semibold">Margin notes</p>
      <ol className="mt-3 space-y-4">
        {NOTES.map((note, index) => (
          <li key={note} className="grid grid-cols-[1.25rem_1fr] gap-1 text-mark">
            <span aria-hidden="true" className="pt-0.5 text-sm font-semibold">
              {index + 1}
            </span>
            <span className="font-margin text-[1.0625rem] italic leading-snug">{note}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}

export default function ProofExhibit({ className }: { className?: string }): React.ReactElement {
  return (
    <figure className={className}>
      <div className="border border-border bg-card">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-border px-5 py-2.5 sm:px-6">
          <span className="font-margin text-lg italic text-mark">Example proof</span>
          <span className="text-sm text-muted-foreground">
            Fernwood Coffee is a made-up brand.
          </span>
        </div>
        <div className="grid md:grid-cols-[14rem_minmax(0,1fr)] lg:grid-cols-[15rem_minmax(0,1fr)_14rem]">
          <VoiceSample />
          <MarkedDraft />
          <MarginNotes />
        </div>
      </div>
      <figcaption className="mt-3 max-w-[70ch] text-sm leading-relaxed text-muted-foreground">
        An illustration written for this page, not a customer&rsquo;s draft. Blog AI scores each
        draft for tone, vocabulary and style and lists what to change; here those suggestions
        are drawn as proof marks.
      </figcaption>
    </figure>
  )
}
