import type React from 'react'
import { test } from '../../../test'
import { assertDeepEqual, assertEqual } from '../../../assert'
import { mockFunction } from '../../../mock'
import { render, waitFor } from '../../../render'
import { fireEvent } from '../../../fire-event'
import { setupUser } from '../../../user-event'
import { testTimes } from '../../filter-time'
import BreweryCountryInfiniteScroll from '../../../../src/components/internal/stats/BreweryCountryInfiniteScroll'
import { openFilters } from '../../open-filters'
import type {
  BreweryCountryStats,
  BreweryCountryStatsSortingOrder,
  GetBreweryCountryStatsIf,
  OneBreweryCountryStats,
} from '../../../../src/components/types/stats/types'
import type {
  UseDebounce,
  YearMonth,
} from '../../../../src/components/types/types'
import type { StatsFilters } from '../../../../src/components/internal/stats/filter-types'
import { dontCall } from '../../../dont-call'
import { updatedItems } from './load-more'
import type { FormattedStatsParams } from '../../../../src/components/internal/stats/search-params'
import type { BreweryCountryStatsQueryParams } from '../../../../src/components/types/stats/types'
import { answersInTurn } from '../../answers-in-turn'
import { retryText } from '../../../../src/components/internal/common/LoadingFailed'

const finland: OneBreweryCountryStats = {
  countryCode: 'FI',
  breweryCount: '13',
  reviewAverage: '9.06',
  reviewCount: '63',
  reviewMedian: '9.00',
  reviewMode: '9',
  reviewStandardDeviation: '0.35',
  reviewedBeerCount: '62',
}

const estonia: OneBreweryCountryStats = {
  countryCode: 'EE',
  breweryCount: '4',
  reviewAverage: '9.71',
  reviewCount: '24',
  reviewMedian: '9.50',
  reviewMode: '10',
  reviewStandardDeviation: '0.67',
  reviewedBeerCount: '24',
}

const minTime: YearMonth = testTimes.min.yearMonth
const maxTime: YearMonth = testTimes.max.yearMonth

const unusedFilters: StatsFilters = {
  minReviewCount: {
    value: 1,
    setValue: dontCall,
  },
  maxReviewCount: {
    value: Infinity,
    setValue: dontCall,
  },
  minReviewAverage: {
    value: 4.0,
    setValue: dontCall,
  },
  maxReviewAverage: {
    value: 10.0,
    setValue: dontCall,
  },
  timeStart: {
    min: minTime,
    max: maxTime,
    value: minTime,
    setValue: dontCall,
  },
  timeEnd: {
    min: minTime,
    max: maxTime,
    value: maxTime,
    setValue: dontCall,
  },
}

const statsParams: FormattedStatsParams<BreweryCountryStatsSortingOrder> = {
  sortingOrder: 'country_code',
  sortingDirection: 'asc',
  minReviewCount: 1,
  maxReviewCount: Infinity,
  minReviewAverage: 4.0,
  maxReviewAverage: 10.0,
  timeStart: testTimes.min.utcTimestamp,
  timeEnd: testTimes.max.utcTimestamp,
  isFiltersOpen: false,
}

const getUseDebounce = function <T>(): UseDebounce<T> {
  return (value: T) => [value, false]
}

const unusedStats: GetBreweryCountryStatsIf = {
  useStats: () => ({
    query: async () => ({ breweryCountry: [] }),
    stats: { breweryCountry: [] },
    isLoading: false,
  }),
  infiniteScroll: () => () => undefined,
  minTime,
  maxTime,
  getUseDebounce,
}

// What the parent resets the list on is made of the same parameters.
const resetKey = JSON.stringify(statsParams)

test('queries brewery country stats', async () => {
  const query = mockFunction<[params: BreweryCountryStatsQueryParams]>()
  const setLoadedBreweryCountries =
    mockFunction<
      [
        update: (
          current: OneBreweryCountryStats[] | undefined,
        ) => OneBreweryCountryStats[] | undefined,
      ]
    >()
  let loadCallback: () => void = () => undefined
  const getBreweryCountryStatsIf: GetBreweryCountryStatsIf = {
    useStats: () => ({
      query: async (params): Promise<BreweryCountryStats> => {
        query(params)
        return {
          breweryCountry: [{ ...finland }, { ...estonia }],
        }
      },
      stats: {
        breweryCountry: [],
      },
      isLoading: false,
    }),
    infiniteScroll: (cb) => {
      loadCallback = cb
      return () => undefined
    },
    minTime,
    maxTime,
    getUseDebounce,
  }
  render(
    <BreweryCountryInfiniteScroll
      getBreweryCountryStatsIf={getBreweryCountryStatsIf}
      loadedBreweryCountries={undefined}
      setLoadedBreweryCountries={setLoadedBreweryCountries}
      setSortingOrder={() => undefined}
      filterState={{
        filters: unusedFilters,
        isOpen: false,
        setIsOpen: () => undefined,
      }}
      isFilterChangePending={false}
      resetKey={resetKey}
      statsParams={statsParams}
    />,
  )
  assertDeepEqual(query.mock.calls, [])
  loadCallback()
  assertDeepEqual(query.mock.calls, [
    [
      {
        breweryId: undefined,
        locationId: undefined,
        maxReviewAverage: statsParams.maxReviewAverage,
        maxReviewCount: statsParams.maxReviewCount,
        minReviewAverage: statsParams.minReviewAverage,
        minReviewCount: statsParams.minReviewCount,
        pagination: {
          size: 30,
          skip: 0,
        },
        sorting: {
          direction: 'asc',
          order: 'country_code',
        },
        styleId: undefined,
        timeStart: testTimes.min.utcTimestamp,
        timeEnd: testTimes.max.utcTimestamp,
      },
    ],
  ])
  await waitFor(() => {
    assertDeepEqual(
      updatedItems(setLoadedBreweryCountries.mock.calls, undefined),
      [[finland, estonia]],
    )
  })
})

test('queries the next page after the loaded ones', async () => {
  const query = mockFunction<[params: BreweryCountryStatsQueryParams]>()
  const setLoadedBreweryCountries =
    mockFunction<
      [
        update: (
          current: OneBreweryCountryStats[] | undefined,
        ) => OneBreweryCountryStats[] | undefined,
      ]
    >()
  let loadCallback: () => void = () => undefined
  render(
    <BreweryCountryInfiniteScroll
      getBreweryCountryStatsIf={{
        ...unusedStats,
        useStats: () => ({
          query: async (params): Promise<BreweryCountryStats> => {
            query(params)
            return { breweryCountry: [{ ...estonia }] }
          },
          stats: {
            breweryCountry: [{ ...finland }],
          },
          isLoading: false,
        }),
        infiniteScroll: (cb) => {
          loadCallback = cb
          return (): undefined => undefined
        },
      }}
      loadedBreweryCountries={[finland]}
      setLoadedBreweryCountries={setLoadedBreweryCountries}
      setSortingOrder={() => undefined}
      filterState={{
        filters: unusedFilters,
        isOpen: false,
        setIsOpen: dontCall,
      }}
      isFilterChangePending={false}
      resetKey={resetKey}
      statsParams={statsParams}
    />,
  )
  loadCallback()
  assertDeepEqual(query.mock.calls, [
    [
      {
        breweryId: undefined,
        locationId: undefined,
        maxReviewAverage: statsParams.maxReviewAverage,
        maxReviewCount: statsParams.maxReviewCount,
        minReviewAverage: statsParams.minReviewAverage,
        minReviewCount: statsParams.minReviewCount,
        pagination: {
          size: 30,
          skip: 1,
        },
        sorting: {
          direction: 'asc',
          order: 'country_code',
        },
        styleId: undefined,
        timeStart: testTimes.min.utcTimestamp,
        timeEnd: testTimes.max.utcTimestamp,
      },
    ],
  ])
  await waitFor(() => {
    assertDeepEqual(
      updatedItems(setLoadedBreweryCountries.mock.calls, [finland]),
      [[finland, estonia]],
    )
  })
})

test('renders brewery country stats', () => {
  const { getByText } = render(
    <BreweryCountryInfiniteScroll
      getBreweryCountryStatsIf={unusedStats}
      loadedBreweryCountries={[finland, estonia]}
      setLoadedBreweryCountries={() => undefined}
      setSortingOrder={() => undefined}
      filterState={{
        filters: unusedFilters,
        isOpen: false,
        setIsOpen: dontCall,
      }}
      isFilterChangePending={false}
      resetKey={resetKey}
      statsParams={statsParams}
    />,
  )
  getByText(finland.countryCode)
  getByText(finland.breweryCount)
  getByText(finland.reviewAverage)
  getByText(`${finland.reviewCount} (${finland.reviewedBeerCount})`)
  getByText(finland.reviewMedian)
  getByText(finland.reviewMode)
  getByText(finland.reviewStandardDeviation)
  getByText(estonia.countryCode)
  getByText(estonia.breweryCount)
  getByText(estonia.reviewAverage)
  getByText(estonia.reviewCount)
  getByText(estonia.reviewMedian)
  getByText(estonia.reviewMode)
  getByText(estonia.reviewStandardDeviation)
})

test('renders loading', () => {
  const { getAllByRole } = render(
    <BreweryCountryInfiniteScroll
      getBreweryCountryStatsIf={{
        ...unusedStats,
        useStats: () => ({
          query: dontCall,
          stats: undefined,
          isLoading: true,
        }),
      }}
      loadedBreweryCountries={undefined}
      setLoadedBreweryCountries={() => undefined}
      setSortingOrder={() => undefined}
      filterState={{
        filters: unusedFilters,
        isOpen: false,
        setIsOpen: dontCall,
      }}
      isFilterChangePending={false}
      resetKey={resetKey}
      statsParams={statsParams}
    />,
  )
  const cells = getAllByRole('cell')
  assertEqual(cells.length, 7 * 3)
})

test('does not try to load more when there is no more', () => {
  let loadCallback: () => void = () => undefined
  const query = mockFunction<
    [params: BreweryCountryStatsQueryParams],
    Promise<BreweryCountryStats>
  >(async () => ({ breweryCountry: [] }))
  render(
    <BreweryCountryInfiniteScroll
      getBreweryCountryStatsIf={{
        ...unusedStats,
        useStats: () => ({
          query: query,
          stats: {
            breweryCountry: [],
          },
          isLoading: false,
        }),
        infiniteScroll: (cb) => {
          loadCallback = cb
          return (): undefined => undefined
        },
      }}
      loadedBreweryCountries={[]}
      setLoadedBreweryCountries={() => undefined}
      setSortingOrder={() => undefined}
      filterState={{
        filters: unusedFilters,
        isOpen: false,
        setIsOpen: dontCall,
      }}
      isFilterChangePending={false}
      resetKey={resetKey}
      statsParams={statsParams}
    />,
  )
  loadCallback()
  assertDeepEqual(query.mock.calls, [])
})

test('does not try to load more when loading', () => {
  let loadCallback: () => void = () => undefined
  const query = mockFunction<
    [params: BreweryCountryStatsQueryParams],
    Promise<BreweryCountryStats>
  >(async () => ({ breweryCountry: [] }))
  render(
    <BreweryCountryInfiniteScroll
      getBreweryCountryStatsIf={{
        ...unusedStats,
        useStats: () => ({
          query: query,
          stats: {
            breweryCountry: [],
          },
          isLoading: true,
        }),
        infiniteScroll: (cb) => {
          loadCallback = cb
          return (): undefined => undefined
        },
      }}
      loadedBreweryCountries={undefined}
      setLoadedBreweryCountries={() => undefined}
      setSortingOrder={() => undefined}
      filterState={{
        filters: unusedFilters,
        isOpen: false,
        setIsOpen: dontCall,
      }}
      isFilterChangePending={false}
      resetKey={resetKey}
      statsParams={statsParams}
    />,
  )
  loadCallback()
  assertDeepEqual(query.mock.calls, [])
})

test('sets minimum review count filter', () => {
  const setMinimumReviewAverage = mockFunction<[value: number]>()
  const { getByDisplayValue } = render(
    <BreweryCountryInfiniteScroll
      getBreweryCountryStatsIf={unusedStats}
      loadedBreweryCountries={[finland, estonia]}
      setLoadedBreweryCountries={() => undefined}
      setSortingOrder={() => undefined}
      filterState={{
        filters: {
          ...unusedFilters,
          minReviewAverage: {
            value: 4.0,
            setValue: setMinimumReviewAverage,
          },
        },
        isOpen: true,
        setIsOpen: dontCall,
      }}
      isFilterChangePending={false}
      resetKey={resetKey}
      statsParams={statsParams}
    />,
  )
  const slider = getByDisplayValue('4')
  fireEvent.change(slider, { target: { value: '4.5' } })
  assertDeepEqual(setMinimumReviewAverage.mock.calls, [[4.5]])
})

test('opens filters', async () => {
  const user = setupUser()
  const setIsFiltersOpen = mockFunction<[isOpen: boolean]>()
  const { getByRole } = render(
    <BreweryCountryInfiniteScroll
      getBreweryCountryStatsIf={unusedStats}
      loadedBreweryCountries={[finland, estonia]}
      setLoadedBreweryCountries={() => undefined}
      setSortingOrder={() => undefined}
      filterState={{
        filters: unusedFilters,
        isOpen: false,
        setIsOpen: setIsFiltersOpen,
      }}
      isFilterChangePending={false}
      resetKey={resetKey}
      statsParams={statsParams}
    />,
  )
  await openFilters(getByRole, user)
  assertDeepEqual(setIsFiltersOpen.mock.calls, [[true]])
})

test('stops loading after a failed page until retried', async () => {
  const user = setupUser()
  const query = mockFunction<[params: BreweryCountryStatsQueryParams]>()
  const answers = answersInTurn<
    BreweryCountryStatsQueryParams,
    BreweryCountryStats
  >(query, [new Error('page failed'), { breweryCountry: [estonia] }])
  const setLoaded =
    mockFunction<
      [
        update: (
          current: OneBreweryCountryStats[] | undefined,
        ) => OneBreweryCountryStats[] | undefined,
      ]
    >()
  let loadCallback: () => void = () => undefined
  const { findByRole, getByRole, queryByRole } = render(
    <BreweryCountryInfiniteScroll
      getBreweryCountryStatsIf={{
        ...unusedStats,
        useStats: () => ({
          query: answers,
          stats: { breweryCountry: [finland] },
          isLoading: false,
        }),
        infiniteScroll: (cb) => {
          loadCallback = cb
          return (): void => undefined
        },
      }}
      loadedBreweryCountries={[finland]}
      setLoadedBreweryCountries={setLoaded}
      setSortingOrder={() => undefined}
      filterState={{
        filters: unusedFilters,
        isOpen: false,
        setIsOpen: dontCall,
      }}
      isFilterChangePending={false}
      resetKey={resetKey}
      statsParams={statsParams}
    />,
  )
  loadCallback()
  await findByRole('button', { name: retryText })
  // The end of the content is still in view, and the failed page is not asked
  // for again.
  loadCallback()
  assertDeepEqual(
    query.mock.calls.map(([params]) => params.pagination),
    [{ skip: 1, size: 30 }],
  )
  await user.click(getByRole('button', { name: retryText }))
  assertDeepEqual(
    query.mock.calls.map(([params]) => params.pagination),
    [
      { skip: 1, size: 30 },
      { skip: 1, size: 30 },
    ],
  )
  await waitFor(() => {
    assertDeepEqual(updatedItems(setLoaded.mock.calls, [finland]), [
      [finland, estonia],
    ])
  })
  assertDeepEqual(queryByRole('button', { name: retryText }), null)
})

test('renders no loading rows after the first page failed', async () => {
  let loadCallback: () => void = () => undefined
  const { findByRole, queryAllByRole } = render(
    <BreweryCountryInfiniteScroll
      getBreweryCountryStatsIf={{
        ...unusedStats,
        useStats: () => ({
          query: async (): Promise<never> => {
            throw new Error('page failed')
          },
          stats: undefined,
          isLoading: false,
        }),
        infiniteScroll: (cb) => {
          loadCallback = cb
          return (): void => undefined
        },
      }}
      loadedBreweryCountries={undefined}
      setLoadedBreweryCountries={() => undefined}
      setSortingOrder={() => undefined}
      filterState={{
        filters: unusedFilters,
        isOpen: false,
        setIsOpen: dontCall,
      }}
      isFilterChangePending={false}
      resetKey={resetKey}
      statsParams={statsParams}
    />,
  )
  loadCallback()
  await findByRole('button', { name: retryText })
  assertDeepEqual(queryAllByRole('cell'), [])
})

test('loads again after a reset clears a failed page', async () => {
  const query = mockFunction<
    [params: BreweryCountryStatsQueryParams],
    Promise<BreweryCountryStats>
  >(async () => {
    throw new Error('page failed')
  })
  let loadCallback: () => void = () => undefined
  function withResetKey(key: string): React.JSX.Element {
    return (
      <BreweryCountryInfiniteScroll
        getBreweryCountryStatsIf={{
          ...unusedStats,
          useStats: () => ({
            query,
            stats: undefined,
            isLoading: false,
          }),
          infiniteScroll: (cb) => {
            loadCallback = cb
            return (): void => undefined
          },
        }}
        loadedBreweryCountries={undefined}
        setLoadedBreweryCountries={() => undefined}
        setSortingOrder={() => undefined}
        filterState={{
          filters: unusedFilters,
          isOpen: false,
          setIsOpen: dontCall,
        }}
        isFilterChangePending={false}
        resetKey={key}
        statsParams={statsParams}
      />
    )
  }
  const { findByRole, queryByRole, rerender } = render(withResetKey(resetKey))
  loadCallback()
  await findByRole('button', { name: retryText })
  rerender(
    withResetKey(JSON.stringify({ ...statsParams, sortingDirection: 'desc' })),
  )
  assertDeepEqual(queryByRole('button', { name: retryText }), null)
  loadCallback()
  assertEqual(query.mock.calls.length, 2)
})
