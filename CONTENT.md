# How this site is put together

A static Next.js personal studio, built to the current `DESIGN.md`.
Public words and records live in `content/`; layout lives in `components/` and `app/`.

## The homepage is the studio

`/` introduces Ahamed and leads with the latest meaningful dated highlight.
`/notes` is the growing notebook, and `/experience` holds the professional background.
The workbench links to MEDPASS, the quantization study, NSOC, and YouTube.
Its entries are selected work, rather than a promise of live activity in every category.

Daily entries live in `content/daily.json`.
They are separate from the monthly career-route history in `content/log.ts`.
See `DAILY_FEED.md` for private drafting, exact-wording approval, public imports, and the planned capture connection.

## /journey is a journey, not a document

Six full-height screens: an opening, one per place Ahamed lived and worked, and a closing
screen at the end of the line. The route pins to the top as a rail; scrolling travels it.

It used to be eight stacked sections rendering 2,104 words. It now renders about 415. The
cut was structural: a screen that holds a city, a date range, one sentence, the employers
and a list of one-line rows has nowhere to put a paragraph. Entry prose moved into a
readout slot that fills on hover or focus.

**The rail is plain anchor links.** `<a href="#san-francisco">`. That is the whole
navigation, which is why keyboard, browser history, middle-click and the no-JavaScript
case all work with no code for them. An IntersectionObserver only moves a highlight;
nothing about reading or navigating depends on it running.

## The one thing you edit

`content/log.ts`. Append an entry, push, and the route gains a mark, the NOW edge moves,
and the list below the diagram grows a row.

```ts
{
  id: 'short-stable-slug',
  date: '2026-11',
  line: 'industry',          // or 'research'
  station: 'new-york-2',     // a station id from content/route.ts
  status: 'demo',            // shipped | demo | research | held
  title: 'One line, sentence case',
  readout: 'Two sentences at most. This is what shows when someone points at it.',
  href: '/work/slug',        // optional, if it has a page
  lenses: ['verification'],  // optional, puts it under a route filter
}
```

Nothing else needs changing. The diagram derives its layout, its filters, its readout,
and its ordering from that array.

## Where things are

```
content/
  log.ts          the append-only entries. THIS IS THE FILE YOU EDIT
  route.ts        stations, lines, and the geometry the diagram is drawn on
  profile.ts      name, links, headline, skills, education
  cases.ts        the four featured case studies
  secondary.ts    shorter client work
  research.ts     the quantization study, other research, earlier experiments
  roles.ts        employment and research positions
  lenses.ts       capabilities, which become the filters on /work
  recognition.ts  testimonials behind an approval gate, plus the award

components/
  journey/
    Rail          the sticky route. anchor links plus a tracked highlight
    Station       one place, one screen
    Opening       the first screen. a thesis and nothing else
    Closing       end of the line. four destinations
    marks.ts      what a mark looks like, in one place
  WorkIndex       the filterable list behind /work
  CaseCard, StatusTag, Disclosure, Testimonial, Nav, Footer
  diagrams/       Figure wrapper plus three inline SVG illustrations

app/
  page.tsx                personal studio and daily highlight
  notes/page.tsx          dated notebook
  experience/page.tsx     professional background
  work/page.tsx           every entry, filterable
  work/[id]/page.tsx      one page per case study, generated from content/cases.ts
  research/page.tsx
  journey/page.tsx        interactive career route
```

## Where things live now

| Route | What it is |
|---|---|
| `/` | personal studio and latest daily highlight |
| `/notes` | dated notebook |
| `/experience` | roles, education, credentials, praise |
| `/journey` | opening, four places, closing |
| `/work` | all entries, newest first, filterable by capability |
| `/work/[id]` | the four case studies |
| `/research` | research index, with one page per area |

## Praise

`content/praise.ts`. Read the header comment before adding anything.

The rule in one line: **internal messages get published when their author says yes, with
their name on them, or not at all.** They do not get published as redacted screenshots.
Redacting the name, the avatar, the client and the channel removes the only reason an
image was more persuasive than a quote, and leaves something nobody can verify.

A LinkedIn recommendation is a different thing: the author published it, their name is on
it, and the card links back so a reader can confirm. Those are live.

Quotes are verbatim, including punctuation this project otherwise bans. Changing someone
else's words to match a house style is falsifying a quote.

## Rules this content follows

These are not style preferences. They are why the copy can be trusted.

1. **No client names.** Clients are a sector. No colleague or client-contact names anywhere.
2. **Contribution and outcome are separate fields.** `contribution` is what Ahamed did.
   `outcome` says who the result belongs to. A team result is attributed to the team, in
   the copy, not in a footnote.
3. **Every case publishes its `limits`.** What the work does *not* establish is a visible
   section. A bounded claim is a usable one.
4. **`held` is used honestly.** It is the status for stopped work and for claims there is
   not evidence for. Two entries carry it right now, and they are the reason the rest of
   the route is believable.
5. **Status is a shape, not a colour.** Solid, ring, dotted ring, broken ring. The diagram
   stays readable in grayscale and under colour-vision deficiency.
6. **Diagrams say they are diagrams.** Every figure carries an "Illustration" label and a
   caption stating what it is not. Invented values are called synthetic.
7. **No private material, ever.** No evidence ids, source hashes, local paths, meeting
   titles, recordings, screenshots, or credentials. Not in the repo, not in the build.
8. **No em dashes.**

## Design decisions worth not undoing

**The palette is validated, not chosen by eye.** The two line hues were snapped into the
dark-mode OKLCH lightness band and run through a palette validator for lightness, chroma
floor, protan/deutan separation, normal-vision floor, and contrast against the field. The
ratios are recorded beside each token in `tailwind.config.ts`. If you need a third line,
re-run the validator rather than picking a hue that looks nice.

**The rail spaces its stops evenly.** It is a diagram of the sequence, not of elapsed
time, so the gaps carry no meaning and must not pretend to. Each screen states its own
dates.

**Filter labels are one or two plain words.** They were "Where a person stays in the loop"
and "Model behaviour under constraints", which read as jargon to anyone who does not
already work on this. The `summary` under each filter carries the meaning; the label only
has to be clickable.

**Three values in Linear's palette fail WCAG against its own surfaces.** They were
measured, not assumed. Lavender as text is 4.05:1, so links use `primary-hover` instead;
the CTA fill does not lighten on hover because white on `#828fff` drops to 2.87:1; and
`ink-tertiary` is never used for text, only as an interactive border. All three are
recorded in `DESIGN.md`.

**Hover and focus drive the same readout.** A tooltip is content that only exists while a
pointer is held still, which means it does not exist for a keyboard or a touchscreen. The
readout is always present and never empties.

**Reduced motion zeroes delays, not just durations.** Anything using
`animation-fill-mode: both` holds its start state for the whole delay, so zeroing only the
duration leaves someone who opted out of motion looking at an empty screen that then pops.
`animation-delay: 0ms` in the reduced-motion block is load-bearing. This was a real bug,
caught by testing it rather than assuming it.

**`scroll-padding-top` is load-bearing too.** The nav is 56px and the rail sits under it.
Without the padding, every rail anchor lands its city name behind the bars.

## Adding a case study

Append one object to `cases` in `content/cases.ts`: `id`, `title`, `shortTitle`, `blurb`,
`status`, `client` (sector, never a name), `problem`, `contribution`, `system`, `check`,
`outcome`, `limits`, `stack`, `lenses`, `diagram`, `featured`.

You get a card on the home page, a static page at `/work/<id>`, and a working deep link.
Add a matching entry in `content/log.ts` with the same `id` to put it on the route.

For a diagram: add a component under `components/diagrams/`, wrap it in `Figure`, register
it in the `diagrams` map in `app/work/[id]/page.tsx`, and set `diagram` on the case.

## Adding a testimonial

In `content/recognition.ts`:

1. Get permission for **the exact wording and the exact attribution**. Both.
2. Add it with `caseId` pointing at the case it corroborates.
3. Set `kind` honestly: `individual`, `team`, `relayed`, or `fixture`.
4. Set `approved: true`.

The component renders the kind as a visible label, so relayed feedback can never read as a
direct message from someone who did not write it. Nothing with `approved: false` renders.

`SHOW_FIXTURES` controls the one development placeholder. **Set it to `false` before
publishing.**

## Build and deploy

```bash
npm install
npm run dev     # http://localhost:3000/portfolio
npm run build   # static export into ./out
```

Do not run `npm run build` while `npm run dev` is running. The build clears `.next` out
from under the dev server and every route starts throwing `Cannot find module './NNN.js'`
until you restart it.

To preview the real production output:

```bash
mkdir -p /tmp/site && ln -sfn "$PWD/out" /tmp/site/portfolio
cd /tmp/site && python3 -m http.server 4100
# http://localhost:4100/portfolio/
```

Deployment facts that must stay in agreement:

- **Output directory:** `out`. The workflow in `.github/workflows/deploy.yml` uploads it.
- **Base path:** `/portfolio`, set in `next.config.js` as both `basePath` and
  `assetPrefix`, and mirrored in `lib/paths.ts` as `BASE_PATH`. Change all three together.
- **Asset paths:** `next/link` prefixes internal hrefs automatically. A plain `<img src>`,
  `<link>`, or fetch from `public/` does **not**. Route raw assets through `asset()`.
- **Direct links:** `output: 'export'` writes one HTML file per route, including one per
  case id, so `/portfolio/work/<id>` resolves without client-side routing.
- **Publishing:** a push to `main` deploys. There is no staging step.

## Checks to run before publishing

```bash
npm run build

# No client or colleague names in the built HTML
find out -name "*.html" -exec grep -oiE "\b(CBRE|DoorDash|APS|Caesars|PERA)\b" {} \;

# No evidence ids, hashes, or local paths
grep -rl "sha256\|/Users/\|Notes/Recordings" out --include="*.html"

# No credentials or insecure script tags
grep -rn "azurewebsites\|functions-key\|src=\"http://" out --include="*.html"

# No em dashes (U+2014)
grep -rlP "\x{2014}" content components app lib
```

All four should print nothing.

Then check by hand: set `SHOW_FIXTURES = false`, tab through a station and confirm the
readout follows focus, turn JavaScript off and confirm the rail anchors still navigate and
every screen still reads, and load it at 390px.

The home page should render under about 450 words. If it creeps past that, something has
been put back that belongs on `/work` or `/about`.

## Current-day presentation and photos

The homepage and notebook compare source dates with the current New York date after hydration.
Today and Yesterday labels update at minute boundaries and when a visitor returns to the tab.
The static export retains the actual source date for readers without JavaScript.

The sidebar wheel selects one representative note per real calendar day, preferring the featured note.
It does not synthesize archive entries or invent daily activity.
The portrait-derived desk companion is decorative and is not a chat session or online-status indicator.

Optional `image` metadata on an entry points to a reviewed derivative under `public/daily/`.
The image, caption, alternative text, and date travel with the same note through the homepage and random-day view.
See `DAILY_FEED.md` for the private approval and byte-integrity checks.
Instinct photo understanding and delivery to the publisher still require a real account-level test.
