const newYorkDate = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

const fullDateFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC',
  year: 'numeric',
  month: 'short',
  day: 'numeric',
})

const compactDateFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC',
  month: 'short',
  day: 'numeric',
})

function sourceDate(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new TypeError('Note date must use YYYY-MM-DD')
  }
  const parsed = new Date(`${date}T12:00:00Z`)
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
    throw new TypeError('Note date must be a real calendar date')
  }
  return parsed
}

/** Return a calendar day in New York, independent of the visitor's timezone. */
export function newYorkCalendarDate(now) {
  if (!(now instanceof Date) || !Number.isFinite(now.getTime())) {
    throw new TypeError('Current time must be a valid Date')
  }
  const parts = Object.fromEntries(
    newYorkDate.formatToParts(now).map(({ type, value }) => [type, value]),
  )
  return `${parts.year}-${parts.month}-${parts.day}`
}

/**
 * With no current time, give only an absolute date suitable for static HTML.
 * Compare calendar days, rather than elapsed hours, so DST never shifts the label.
 */
export function describeNoteFreshness(date, now = null) {
  const parsed = sourceDate(date)
  const fullDate = fullDateFormat.format(parsed)
  const compactDate = compactDateFormat.format(parsed)
  let relation = 'dated'

  if (now !== null) {
    const today = newYorkCalendarDate(now)
    const calendarDay = (value) => Math.floor(Date.parse(`${value}T12:00:00Z`) / 86_400_000)
    const difference = calendarDay(today) - calendarDay(date)
    relation = difference === 0 ? 'today' : difference === 1 ? 'yesterday' : difference < 0 ? 'future' : 'past'
  }

  const relativeLabel = relation === 'today' ? 'Today' : relation === 'yesterday' ? 'Yesterday' : null
  return {
    date,
    relation,
    fullDate,
    compactDate,
    badgeLabel: relativeLabel ? `${relativeLabel} · ${compactDate}` : fullDate,
    shortLabel: relativeLabel ?? fullDate,
    heading: relation === 'today' ? 'On my mind today' : relation === 'yesterday' ? "Yesterday's note" : 'From the notebook',
  }
}
