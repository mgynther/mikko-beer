import type React from 'react'
import { test } from '../../../test'
import { assertCalledWith, assertDeepEqual, assertEqual } from '../../../assert'
import { mockFunction } from '../../../mock'
import { act, render, waitFor } from '../../../render'
import { fireEvent } from '../../../fire-event'
import { setupUser } from '../../../user-event'
import { testTimes } from '../../filter-time'
import BreweryCountry from '../../../../src/components/internal/stats/BreweryCountry'
import type {
  BreweryCountryStats,
  GetBreweryCountryStatsIf,
  OneBreweryCountryStats,
} from '../../../../src/components/types/stats/types'
import type {
  SearchParameters,
  UseDebounce,
  YearMonth,
} from '../../../../src/components/types/types'
import type { BreweryCountryStatsQueryParams } from '../../../../src/components/types/stats/types'
import { answersInTurn } from '../../answers-in-turn'
import { openFilters } from '../../open-filters'
import { dontCall } from '../../../dont-call'
import { retryText } from '../../../../src/components/internal/common/LoadingFailed'

const getUseDebounce = function <T>(): UseDebounce<T> {
  return (value: T) => [value, false]
}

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

const breweryCountryStats = {
  breweryCountry: [{ ...finland }, { ...estonia }],
}
const emptyStats = { breweryCountry: [] }

const usedStats: GetBreweryCountryStatsIf = {
  useStats: () => ({
    query: async () => breweryCountryStats,
    stats: emptyStats,
    isLoading: false,
  }),
  infiniteScroll: (cb: () => void) => {
    cb()
    return () => undefined
  },
  minTime,
  maxTime,
  getUseDebounce,
}

const emptySearchParameters: SearchParameters = {
  get: () => undefined,
}

const noOpSetState = (): undefined => undefined

test('queries brewery country stats', async () => {
  const query = mockFunction<[params: BreweryCountryStatsQueryParams]>()
  let loadCallback: () => void = () => undefined
  render(
    <BreweryCountry
      getBreweryCountryStatsIf={{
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
          return (): undefined => undefined
        },
        minTime,
        maxTime,
        getUseDebounce,
      }}
      breweryId={undefined}
      locationId={undefined}
      search={emptySearchParameters}
      setState={noOpSetState}
      styleId={undefined}
    />,
  )
  assertDeepEqual(query.mock.calls, [])
  await act(async () => {
    loadCallback()
  })
  assertDeepEqual(query.mock.calls, [
    [
      {
        breweryId: undefined,
        locationId: undefined,
        // The defaults, as no search parameter sets a filter.
        maxReviewAverage: 10,
        maxReviewCount: Infinity,
        minReviewAverage: 4,
        minReviewCount: 1,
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
})

test('renders brewery country stats', async () => {
  const { getByText } = render(
    <BreweryCountry
      breweryId={'5e2f90e7-15f9-499d-baa3-c95f4282c509'}
      locationId={'15881313-7b69-415b-ad1c-3e4ce3a00fae'}
      search={emptySearchParameters}
      setState={noOpSetState}
      styleId={undefined}
      getBreweryCountryStatsIf={usedStats}
    />,
  )
  await waitFor(() => getByText(finland.countryCode))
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

const defaultSearchParams: Record<string, string> = {
  s_filters: '0',
  s_order: 'country_code',
  s_direction: 'asc',
  s_min_count: '1',
  s_max_count: 'Infinity',
  s_min_avg: '4.00',
  s_max_avg: '10.00',
  s_time_start: testTimes.min.text,
  s_time_end: testTimes.max.text,
}

const defaultFiltersOpenParams: Record<string, string> = {
  ...defaultSearchParams,
  s_filters: '1',
}

function toSearchParams(record: Record<string, string>): SearchParameters {
  return {
    get: (name: string) => record[name],
  }
}

function changeSlider(
  getByLabelText: (str: string) => HTMLElement,
  from: string,
  to: string,
): void {
  const slider = getByLabelText(from)
  fireEvent.change(slider, { target: { value: to } })
}

interface SliderChangeTest {
  label: string
  toDisplayValue: string
  property: string
  stateValue: string
}

const sliderChangeTests: SliderChangeTest[] = [
  {
    label: 'Minimum review average: 4',
    toDisplayValue: '8.1',
    property: 's_min_avg',
    stateValue: '8.10',
  },
  {
    label: 'Maximum review average: 10',
    toDisplayValue: '8.0',
    property: 's_max_avg',
    stateValue: '8.00',
  },
  {
    label: 'Minimum review count: 1',
    toDisplayValue: '5',
    property: 's_min_count',
    stateValue: '13',
  },
  {
    label: 'Maximum review count: ∞',
    toDisplayValue: '5',
    property: 's_max_count',
    stateValue: '13',
  },
  {
    label: 'Minimum time: 2017-12',
    toDisplayValue: '5',
    property: 's_time_start',
    stateValue: '2018-05',
  },
  {
    label: 'Maximum time: 2024-12',
    toDisplayValue: '8',
    property: 's_time_end',
    stateValue: '2018-08',
  },
]

sliderChangeTests.forEach((testCase) => {
  test(`change ${testCase.property}`, async () => {
    const setState = mockFunction<[state: Record<string, string>]>()
    const { getByLabelText } = render(
      <BreweryCountry
        breweryId={undefined}
        locationId={undefined}
        search={toSearchParams(defaultFiltersOpenParams)}
        setState={setState}
        styleId={'dcbc0cd8-337a-4c0c-8ae6-baf97f711680'}
        getBreweryCountryStatsIf={usedStats}
      />,
    )
    await act(async () => {
      changeSlider(getByLabelText, testCase.label, testCase.toDisplayValue)
    })
    const expected = {
      ...defaultFiltersOpenParams,
    }
    expected[testCase.property] = testCase.stateValue
    assertDeepEqual(setState.mock.calls, [
      [defaultFiltersOpenParams],
      [expected],
    ])
  })
})

interface OrderChangeTest {
  originalOrder: string
  originalDirection: string
  buttonText: string
  newOrder: string
  newDirection: string
}

const orderChangeTests: OrderChangeTest[] = [
  {
    originalOrder: 'country_code',
    originalDirection: 'asc',
    buttonText: 'Country ▲',
    newOrder: 'country_code',
    newDirection: 'desc',
  },
  {
    originalOrder: 'country_code',
    originalDirection: 'desc',
    buttonText: 'Country ▼',
    newOrder: 'country_code',
    newDirection: 'asc',
  },
  {
    originalOrder: 'count',
    originalDirection: 'asc',
    buttonText: 'Rvw n ▲',
    newOrder: 'count',
    newDirection: 'desc',
  },
  {
    originalOrder: 'count',
    originalDirection: 'desc',
    buttonText: 'Rvw n ▼',
    newOrder: 'count',
    newDirection: 'asc',
  },
  {
    originalOrder: 'brewery_count',
    originalDirection: 'asc',
    buttonText: 'Brwr n ▲',
    newOrder: 'brewery_count',
    newDirection: 'desc',
  },
  {
    originalOrder: 'brewery_count',
    originalDirection: 'desc',
    buttonText: 'Brwr n ▼',
    newOrder: 'brewery_count',
    newDirection: 'asc',
  },
  {
    originalOrder: 'average',
    originalDirection: 'asc',
    buttonText: 'Avg ▲',
    newOrder: 'average',
    newDirection: 'desc',
  },
  {
    originalOrder: 'average',
    originalDirection: 'desc',
    buttonText: 'Avg ▼',
    newOrder: 'average',
    newDirection: 'asc',
  },
  {
    originalOrder: 'std_dev',
    originalDirection: 'asc',
    buttonText: 'σ ▲',
    newOrder: 'std_dev',
    newDirection: 'desc',
  },
  {
    originalOrder: 'std_dev',
    originalDirection: 'desc',
    buttonText: 'σ ▼',
    newOrder: 'std_dev',
    newDirection: 'asc',
  },
  {
    originalOrder: 'average',
    originalDirection: 'desc',
    buttonText: 'Country',
    newOrder: 'country_code',
    newDirection: 'asc',
  },
  {
    originalOrder: 'average',
    originalDirection: 'desc',
    buttonText: 'Rvw n',
    newOrder: 'count',
    newDirection: 'desc',
  },
  {
    originalOrder: 'average',
    originalDirection: 'desc',
    buttonText: 'Brwr n',
    newOrder: 'brewery_count',
    newDirection: 'desc',
  },
  {
    originalOrder: 'country_code',
    originalDirection: 'desc',
    buttonText: 'Avg',
    newOrder: 'average',
    newDirection: 'desc',
  },
  {
    originalOrder: 'country_code',
    originalDirection: 'desc',
    buttonText: 'σ',
    newOrder: 'std_dev',
    newDirection: 'desc',
  },
]

orderChangeTests.forEach((testCase) => {
  test(`change ${testCase.originalOrder} ${testCase.originalDirection} to ${
    testCase.newOrder
  } ${testCase.newDirection}`, async () => {
    const user = setupUser()
    const setState = mockFunction<[state: Record<string, string>]>()
    const searchRecord: Record<string, string> = {
      ...defaultSearchParams,
      s_order: testCase.originalOrder,
      s_direction: testCase.originalDirection,
    }
    const { getByRole } = render(
      <BreweryCountry
        breweryId={undefined}
        locationId={undefined}
        search={toSearchParams(searchRecord)}
        setState={setState}
        styleId={'dcbc0cd8-337a-4c0c-8ae6-baf97f711680'}
        getBreweryCountryStatsIf={usedStats}
      />,
    )
    const button = getByRole('button', { name: testCase.buttonText })
    await user.click(button)
    const expected = {
      ...defaultSearchParams,
      s_order: testCase.newOrder,
      s_direction: testCase.newDirection,
    }
    assertDeepEqual(setState.mock.calls, [[searchRecord], [expected]])
  })
})

test('falls back to the default sorting order', async () => {
  const setState = mockFunction<[state: Record<string, string>]>()
  render(
    <BreweryCountry
      breweryId={undefined}
      locationId={undefined}
      search={toSearchParams({
        ...defaultSearchParams,
        s_order: 'unknown',
      })}
      setState={setState}
      styleId={'dcbc0cd8-337a-4c0c-8ae6-baf97f711680'}
      getBreweryCountryStatsIf={usedStats}
    />,
  )
  await waitFor(() => {
    assertDeepEqual(setState.mock.calls, [[defaultSearchParams]])
  })
})

interface StatsProps {
  getBreweryCountryStatsIf: GetBreweryCountryStatsIf
  search: SearchParameters
  breweryId: string | undefined
}

function statsElement(props: StatsProps): React.JSX.Element {
  return (
    <BreweryCountry
      getBreweryCountryStatsIf={props.getBreweryCountryStatsIf}
      breweryId={props.breweryId}
      locationId={undefined}
      search={props.search}
      setState={noOpSetState}
      styleId={undefined}
    />
  )
}

interface LoadingStats {
  getBreweryCountryStatsIf: GetBreweryCountryStatsIf
  load: () => void
}

// What the end of the content coming into view would do, and a query that
// answers in turn. The last page RTK Query holds is what tells whether there
// is more to load, so it is the test's to choose.
function loadingStats(
  query: (
    params: BreweryCountryStatsQueryParams,
  ) => Promise<BreweryCountryStats>,
  lastPage: OneBreweryCountryStats[],
): LoadingStats {
  let loadCallback: () => void = () => undefined
  return {
    getBreweryCountryStatsIf: {
      useStats: () => ({
        query,
        stats: { breweryCountry: lastPage },
        isLoading: false,
      }),
      infiniteScroll: (cb) => {
        loadCallback = cb
        return (): undefined => undefined
      },
      minTime,
      maxTime,
      getUseDebounce,
    },
    load: (): void => {
      loadCallback()
    },
  }
}

test('queries stats of the brewery, location and style', async () => {
  const query = mockFunction<[params: BreweryCountryStatsQueryParams]>()
  const stats = loadingStats(
    answersInTurn<BreweryCountryStatsQueryParams, BreweryCountryStats>(query, [
      { breweryCountry: [finland] },
    ]),
    [],
  )
  const breweryId = 'ad11fad9-951a-473f-9c2e-88084589c4f7'
  const locationId = '15881313-7b69-415b-ad1c-3e4ce3a00fae'
  const styleId = 'dcbc0cd8-337a-4c0c-8ae6-baf97f711680'
  const { findByText } = render(
    <BreweryCountry
      getBreweryCountryStatsIf={stats.getBreweryCountryStatsIf}
      breweryId={breweryId}
      locationId={locationId}
      search={emptySearchParameters}
      setState={noOpSetState}
      styleId={styleId}
    />,
  )
  await act(async () => {
    stats.load()
  })
  await findByText(finland.countryCode)
  assertDeepEqual(
    query.mock.calls.map(([params]) => [
      params.breweryId,
      params.locationId,
      params.styleId,
    ]),
    [[breweryId, locationId, styleId]],
  )
})

test('queries the next page after the loaded ones', async () => {
  const query = mockFunction<[params: BreweryCountryStatsQueryParams]>()
  const stats = loadingStats(
    answersInTurn<BreweryCountryStatsQueryParams, BreweryCountryStats>(query, [
      { breweryCountry: [finland] },
      { breweryCountry: [estonia] },
    ]),
    [finland],
  )
  const { findByText } = render(
    statsElement({
      getBreweryCountryStatsIf: stats.getBreweryCountryStatsIf,
      search: emptySearchParameters,
      breweryId: undefined,
    }),
  )
  await act(async () => {
    stats.load()
  })
  await findByText(finland.countryCode)
  await act(async () => {
    stats.load()
  })
  await findByText(estonia.countryCode)
  assertDeepEqual(
    query.mock.calls.map(([params]) => params.pagination),
    [
      { skip: 0, size: 30 },
      { skip: 1, size: 30 },
    ],
  )
})

test('renders loading', () => {
  const { getAllByRole } = render(
    statsElement({
      getBreweryCountryStatsIf: {
        ...usedStats,
        useStats: () => ({
          query: dontCall,
          stats: undefined,
          isLoading: true,
        }),
        infiniteScroll: () => (): undefined => undefined,
      },
      search: emptySearchParameters,
      breweryId: undefined,
    }),
  )
  assertEqual(getAllByRole('cell').length, 7 * 3)
})

test('does not try to load more when there is no more', async () => {
  const query = mockFunction<[params: BreweryCountryStatsQueryParams]>()
  const stats = loadingStats(
    answersInTurn<BreweryCountryStatsQueryParams, BreweryCountryStats>(query, [
      { breweryCountry: [finland] },
    ]),
    [],
  )
  const { findByText } = render(
    statsElement({
      getBreweryCountryStatsIf: stats.getBreweryCountryStatsIf,
      search: emptySearchParameters,
      breweryId: undefined,
    }),
  )
  await act(async () => {
    stats.load()
  })
  await findByText(finland.countryCode)
  await act(async () => {
    stats.load()
  })
  assertEqual(query.mock.calls.length, 1)
})

test('does not try to load more when loading', () => {
  let loadCallback: () => void = () => undefined
  render(
    statsElement({
      getBreweryCountryStatsIf: {
        ...usedStats,
        useStats: () => ({
          query: dontCall,
          stats: undefined,
          isLoading: true,
        }),
        infiniteScroll: (cb) => {
          loadCallback = cb
          return (): undefined => undefined
        },
      },
      search: emptySearchParameters,
      breweryId: undefined,
    }),
  )
  loadCallback()
})

test('opens filters', async () => {
  const user = setupUser()
  const setState = mockFunction<[state: Record<string, string>]>()
  const { getByRole } = render(
    <BreweryCountry
      getBreweryCountryStatsIf={usedStats}
      breweryId={undefined}
      locationId={undefined}
      search={toSearchParams(defaultSearchParams)}
      setState={setState}
      styleId={undefined}
    />,
  )
  await openFilters(getByRole, user)
  assertCalledWith(setState, [defaultFiltersOpenParams])
})

test('stops loading after a failed page until retried', async () => {
  const user = setupUser()
  const query = mockFunction<[params: BreweryCountryStatsQueryParams]>()
  const stats = loadingStats(
    answersInTurn<BreweryCountryStatsQueryParams, BreweryCountryStats>(query, [
      { breweryCountry: [finland] },
      new Error('page failed'),
      { breweryCountry: [estonia] },
    ]),
    [finland],
  )
  const { findByRole, findByText, getByRole, queryByRole } = render(
    statsElement({
      getBreweryCountryStatsIf: stats.getBreweryCountryStatsIf,
      search: emptySearchParameters,
      breweryId: undefined,
    }),
  )
  await act(async () => {
    stats.load()
  })
  await findByText(finland.countryCode)
  await act(async () => {
    stats.load()
  })
  await findByRole('button', { name: retryText })
  // The end of the content is still in view, and the failed page is not asked
  // for again.
  await act(async () => {
    stats.load()
  })
  assertDeepEqual(
    query.mock.calls.map(([params]) => params.pagination),
    [
      { skip: 0, size: 30 },
      { skip: 1, size: 30 },
    ],
  )
  await user.click(getByRole('button', { name: retryText }))
  await findByText(estonia.countryCode)
  assertDeepEqual(
    query.mock.calls.map(([params]) => params.pagination),
    [
      { skip: 0, size: 30 },
      { skip: 1, size: 30 },
      { skip: 1, size: 30 },
    ],
  )
  assertDeepEqual(queryByRole('button', { name: retryText }), null)
})

test('renders no loading rows after the first page failed', async () => {
  const stats = loadingStats(async (): Promise<never> => {
    throw new Error('page failed')
  }, [])
  const { findByRole, queryAllByRole } = render(
    statsElement({
      getBreweryCountryStatsIf: stats.getBreweryCountryStatsIf,
      search: emptySearchParameters,
      breweryId: undefined,
    }),
  )
  await act(async () => {
    stats.load()
  })
  await findByRole('button', { name: retryText })
  assertDeepEqual(queryAllByRole('cell'), [])
})

test('loads again after another sort clears a failed page', async () => {
  const query = mockFunction<
    [params: BreweryCountryStatsQueryParams],
    Promise<BreweryCountryStats>
  >(async () => {
    throw new Error('page failed')
  })
  const stats = loadingStats(query, [])
  const { findByRole, queryByRole, rerender } = render(
    statsElement({
      getBreweryCountryStatsIf: stats.getBreweryCountryStatsIf,
      search: toSearchParams(defaultSearchParams),
      breweryId: undefined,
    }),
  )
  await act(async () => {
    stats.load()
  })
  await findByRole('button', { name: retryText })
  rerender(
    statsElement({
      getBreweryCountryStatsIf: stats.getBreweryCountryStatsIf,
      search: toSearchParams({ ...defaultSearchParams, s_direction: 'desc' }),
      breweryId: undefined,
    }),
  )
  await waitFor(() => {
    assertDeepEqual(queryByRole('button', { name: retryText }), null)
  })
  await act(async () => {
    stats.load()
  })
  assertEqual(query.mock.calls.length, 2)
})

test('starts over for another brewery', async () => {
  // The page of one brewery shows the stats of another after a search from
  // the navigation menu, and the component stays mounted for it.
  const koskipanimoId = 'ad11fad9-951a-473f-9c2e-88084589c4f7'
  const leheId = '1d6505ea-9cbd-4215-bc5c-bd80b2a27af8'
  const query = mockFunction<[params: BreweryCountryStatsQueryParams]>()
  const stats = loadingStats(
    answersInTurn<BreweryCountryStatsQueryParams, BreweryCountryStats>(query, [
      { breweryCountry: [finland] },
      { breweryCountry: [estonia] },
    ]),
    [],
  )
  const { findByText, queryByText, rerender } = render(
    statsElement({
      getBreweryCountryStatsIf: stats.getBreweryCountryStatsIf,
      search: emptySearchParameters,
      breweryId: koskipanimoId,
    }),
  )
  await act(async () => {
    stats.load()
  })
  await findByText(finland.countryCode)
  rerender(
    statsElement({
      getBreweryCountryStatsIf: stats.getBreweryCountryStatsIf,
      search: emptySearchParameters,
      breweryId: leheId,
    }),
  )
  await act(async () => {
    stats.load()
  })
  await findByText(estonia.countryCode)
  assertDeepEqual(queryByText(finland.countryCode), null)
  assertDeepEqual(
    query.mock.calls.map(([params]) => [params.breweryId, params.pagination]),
    [
      [koskipanimoId, { skip: 0, size: 30 }],
      [leheId, { skip: 0, size: 30 }],
    ],
  )
})
