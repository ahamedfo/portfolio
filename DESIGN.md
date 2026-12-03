# Ahamed's personal studio

The December 2026 direction is a personal studio with professional evidence one click away.
It draws inspiration from the quiet, lived-in feel of [imsway.dev](https://imsway.dev), without reusing its artwork or unlicensed site code.

## Visual language

Use warm charcoal, pale paper, and a restrained sage accent.
A light theme uses warm white and deep green.
Theme tokens live in `app/studio.css`; Tailwind references the same CSS variables so the older work, research, and journey pages stay coherent.
Inter carries the identity and body text.
Georgia appears on the notebook and a few italic annotations.
JetBrains Mono is reserved for small dates, source labels, and indexes.

The landing page has a 1040px outer frame, generous margins, a large two-line name, and short paragraphs.
The daily highlight is a pale paper note with a visible date and native expandable detail.
Original SVG diagrams make the workbench legible without stock imagery or external tracking embeds.
Small interactions should help someone explore the actual work.
Avoid automatic carousels, fake activity, typing animations, particle backgrounds, and autoplay media.

## Content hierarchy

1. Name, what Ahamed does, and a short invitation.
2. One meaningful dated highlight, with the longer explanation available by choice.
3. A workbench of selected projects, research, security work, and teaching.
4. A little context, followed by ways to get in touch.

`/experience` holds the longer professional background.
`/work` and `/research` hold supporting evidence and technical depth.
`/journey` preserves the interactive career route.
`/notes` collects the short dated entries.

The workbench contains selected work, not four claims about what is happening live today.
A daily highlight is an editorial choice rather than a productivity score.
When there is no new entry, keep the real date and the last useful note.
Do not simulate freshness.

## Accessibility and quality

Keep text contrast readable in both themes.
Native details should work without JavaScript.
Workbench selectors use actual buttons with pressed states.
Illustrations have descriptive labels, and decorative marks are hidden from assistive technology.
Keep visible keyboard focus, a working skip link, reduced-motion support, and no horizontal overflow at 320px.
Avoid hiding core information behind hover.

## Publishing

All client content must be anonymous beyond the removal of a name.
Keep private evidence, raw notes, chat history, draft approvals, and credentials outside the public repository and static output.
See `DAILY_FEED.md` for the candidate and approval contract.
The website must not imply that Muse or Instinct is connected before a real end-to-end submission has been tested.

## The studio should feel current

Use a prominent calendar-aware Today label, not only a small absolute date.
Compare against the New York calendar day and let old notes become Yesterday or an absolute date automatically.
Keep the absolute source date available in static HTML.
Avoid badges that imply the owner or an integration is online.

The desk companion is an original portrait-based pixel character, with a short greeting and a link into the notebook.
The wheel picks a real notebook day and reveals its actual thought.
Show the real archive size, and do not fabricate older entries to make the interaction feel fuller.
Gentle orbiting, a small idle movement, paper response, and project transitions are the motion budget.
Provide a working pause control and honor reduced-motion settings.

A daily image belongs to its note, rather than serving as unrelated decoration.
Public photo derivatives must be reviewed together with the wording and alternative text.
Raw private photos never enter the public repository automatically.
