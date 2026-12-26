import type { YearMonth } from '../../src/components/types/types'

export interface Times {
  min: {
    yearMonth: YearMonth
    text: string
    utcTimestamp: number
  }
  max: {
    yearMonth: YearMonth
    text: string
    utcTimestamp: number
  }
}

const minTime: YearMonth = {
  year: 2017,
  month: 12,
}

const maxTime: YearMonth = {
  year: 2024,
  month: 12,
}

// The first and the last second of the months in the tests' timezone.
export const testTimes: Times = {
  min: {
    yearMonth: minTime,
    text: `${minTime.year}-${minTime.month}`,
    utcTimestamp: Date.parse('2017-11-30T10:00:00.000Z'),
  },
  max: {
    yearMonth: maxTime,
    text: `${maxTime.year}-${maxTime.month}`,
    utcTimestamp: Date.parse('2024-12-31T09:59:59.000Z'),
  },
}
