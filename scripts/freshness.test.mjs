import test from 'node:test'
import assert from 'node:assert/strict'
import { describeNoteFreshness, newYorkCalendarDate } from '../lib/freshness.mjs'

test('static HTML uses the exact source date without pretending to know today', () => {
  const result = describeNoteFreshness('2026-12-03')
  assert.equal(result.relation, 'dated')
  assert.equal(result.badgeLabel, 'Dec 3, 2026')
  assert.equal(result.shortLabel, 'Dec 3, 2026')
  assert.equal(result.heading, 'From the notebook')
})

test('today is the New York calendar day rather than the UTC or visitor day', () => {
  const now = new Date('2026-12-04T03:00:00Z')
  assert.equal(newYorkCalendarDate(now), '2026-12-03')
  const result = describeNoteFreshness('2026-12-03', now)
  assert.equal(result.relation, 'today')
  assert.equal(result.heading, 'On my mind today')
  assert.equal(result.badgeLabel, 'Today · Dec 3')
  assert.equal(result.shortLabel, 'Today')
})

test('a tab crossing winter midnight changes the note from today to yesterday', () => {
  assert.equal(describeNoteFreshness('2026-12-03', new Date('2026-12-04T04:59:59.999Z')).relation, 'today')
  const afterMidnight = describeNoteFreshness('2026-12-03', new Date('2026-12-04T05:00:00Z'))
  assert.equal(afterMidnight.relation, 'yesterday')
  assert.equal(afterMidnight.heading, "Yesterday's note")
  assert.equal(afterMidnight.badgeLabel, 'Yesterday · Dec 3')
})

test('summer midnight uses the daylight-saving offset', () => {
  assert.equal(describeNoteFreshness('2026-07-01', new Date('2026-07-02T03:59:59Z')).relation, 'today')
  assert.equal(describeNoteFreshness('2026-07-01', new Date('2026-07-02T04:00:00Z')).relation, 'yesterday')
})

test('spring-forward day is yesterday after 23 hours, without elapsed-hour guesses', () => {
  assert.equal(describeNoteFreshness('2026-03-08', new Date('2026-03-09T04:00:00Z')).relation, 'yesterday')
})

test('fall-back repeated hours stay on the same calendar day and the next day is yesterday', () => {
  for (const instant of ['2026-11-01T05:30:00Z', '2026-11-01T06:30:00Z']) {
    assert.equal(describeNoteFreshness('2026-11-01', new Date(instant)).relation, 'today')
  }
  assert.equal(describeNoteFreshness('2026-11-01', new Date('2026-11-02T05:00:00Z')).relation, 'yesterday')
})

test('yesterday works across month, leap-year, and year boundaries', () => {
  assert.equal(describeNoteFreshness('2026-11-30', new Date('2026-12-01T12:00:00Z')).relation, 'yesterday')
  assert.equal(describeNoteFreshness('2024-02-29', new Date('2024-03-01T12:00:00Z')).relation, 'yesterday')
  assert.equal(describeNoteFreshness('2026-12-31', new Date('2027-01-01T12:00:00Z')).relation, 'yesterday')
})

test('older content retains its absolute date and does not look live', () => {
  const result = describeNoteFreshness('2026-11-30', new Date('2026-12-03T17:00:00Z'))
  assert.equal(result.relation, 'past')
  assert.equal(result.heading, 'From the notebook')
  assert.equal(result.badgeLabel, 'Nov 30, 2026')
})

test('future notes never acquire today or yesterday labels', () => {
  const result = describeNoteFreshness('2026-12-04', new Date('2026-12-03T17:00:00Z'))
  assert.equal(result.relation, 'future')
  assert.equal(result.heading, 'From the notebook')
  assert.equal(result.shortLabel, 'Dec 4, 2026')
  assert.equal(result.badgeLabel, 'Dec 4, 2026')
})

test('rejects impossible or ambiguous source dates and invalid clocks', () => {
  for (const source of ['2026-02-29', '2026-02-30', '2026-13-01', '2026-1-01', '12/03/2026', '2026-12-03T00:00:00Z', undefined]) {
    assert.throws(() => describeNoteFreshness(source), TypeError)
  }
  assert.throws(() => describeNoteFreshness('2026-12-03', new Date('invalid')), TypeError)
  assert.throws(() => newYorkCalendarDate('2026-12-03'), TypeError)
})
