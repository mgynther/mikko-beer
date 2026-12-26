import { test } from '../test'
import { assertEqual, assertGreaterThan } from '../assert'
import { getDate, getNextMonthDate } from '../../src/wiring/date-getter'

test('getDate', () => {
  const date = getDate()
  assertGreaterThan(date.getFullYear(), 2000)
})

test('getNextMonthDate - the next month is counted from the local date', () => {
  const now = new Date('2019-12-31T23:00:00.000Z')
  const nextMonthDate = getNextMonthDate(now)
  assertEqual(nextMonthDate.toISOString(), '2020-01-31T10:00:00.000Z')
})

test('getNextMonthDate - the month after Dec is Jan of the next year', () => {
  const now = new Date('2019-12-31T09:00:00.000Z')
  assertEqual(getNextMonthDate(now).toISOString(), '2019-12-31T10:00:00.000Z')
})
