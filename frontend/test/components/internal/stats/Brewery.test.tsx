import type React from 'react'
import { test } from '../../../test'
import { assertCalledWith, assertDeepEqual, assertEqual } from '../../../assert'
import { mockFunction } from '../../../mock'
import { act, render, waitFor } from '../../../render'
import { fireEvent } from '../../../fire-event'
import { setupUser } from '../../../user-event'
import { testTimes } from '../../filter-time'
import Brewery from '../../../../src/components/internal/stats/Brewery'
import type {
  BreweryStats,
  GetBreweryStatsIf,
  OneBreweryStats,
} from '../../../../src/components/types/stats/types'
import type {
  SearchParameters,
  UseDebounce,
  YearMonth,
} from '../../../../src/components/types/types'
import { testLink } from '../../link'
import { answersInTurn } from '../../answers-in-turn'
import { openFilters } from '../../open-filters'
import { dontCall } from '../../../dont-call'
import { retryText } from '../../../../src/components/internal/common/LoadingFailed'
import type { BreweryStatsQueryParams } from '../../../../src/components/types/stats/types'

const getUseDebounce = function <T>(): UseDebounce<T> {
  return (value: T) => [value, false]
}

const koskipanimo: OneBreweryStats = {
  breweryId: 'ad11fad9-951a-473f-9c2e-88084589c4f7',
  breweryName: 'Koskipanimo',
  breweryCountry: undefined,
  reviewAverage: '9.06',
  reviewCount: '63',
  reviewMedian: '9.00',
  reviewMode: '9',
  reviewStandardDeviation: '0.35',
  reviewedBeerCount: '62',
}

const lehe: OneBreweryStats = {
  breweryId: '1d6505ea-9cbd-4215-bc5c-bd80b2a27af8',
  breweryName: 'Lehe pruulikoda',
  breweryCountry: undefined,
  reviewAverage: '9.71',
  reviewCount: '24',
  reviewMedian: '9.50',
  reviewMode: '10',
  reviewStandardDeviation: '0.67',
  reviewedBeerCount: '24',
}

const minTime: YearMonth = testTimes.min.yearMonth
const maxTime: YearMonth = testTimes.max.yearMonth

const breweryStats = { brewery: [{ ...koskipanimo }, { ...lehe }] }
const emptyStats = { brewery: [] }

const usedStats: GetBreweryStatsIf = {
  useStats: () => ({
    query: async () => breweryStats,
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

test('queries brewery stats', async () => {
  const query = mockFunction<[params: BreweryStatsQueryParams]>()
  let loadCallback: () => void = () => undefined
  render(
    <Brewery
      linkComponent={testLink}
      getBreweryStatsIf={{
        useStats: () => ({
          query: async (params): Promise<BreweryStats> => {
            query(params)
            return {
              brewery: [{ ...koskipanimo }, { ...lehe }],
            }
          },
          stats: {
            brewery: [],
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
          order: 'brewery_name',
        },
        styleId: undefined,
        timeStart: testTimes.min.utcTimestamp,
        timeEnd: testTimes.max.utcTimestamp,
      },
    ],
  ])
})

test('renders brewery stats', async () => {
  const { getByText } = render(
    <Brewery
      linkComponent={testLink}
      breweryId={'5e2f90e7-15f9-499d-baa3-c95f4282c509'}
      locationId={'15881313-7b69-415b-ad1c-3e4ce3a00fae'}
      search={emptySearchParameters}
      setState={noOpSetState}
      styleId={undefined}
      getBreweryStatsIf={usedStats}
    />,
  )
  await waitFor(() => getByText(koskipanimo.breweryName))
  getByText(koskipanimo.reviewAverage)
  getByText(`${koskipanimo.reviewCount} (${koskipanimo.reviewedBeerCount})`)
  getByText(koskipanimo.reviewMedian)
  getByText(koskipanimo.reviewMode)
  getByText(koskipanimo.reviewStandardDeviation)
  getByText(lehe.breweryName)
  getByText(lehe.reviewAverage)
  getByText(lehe.reviewCount)
  getByText(lehe.reviewMedian)
  getByText(lehe.reviewMode)
  getByText(lehe.reviewStandardDeviation)
})

const defaultSearchParams: Record<string, string> = {
  s_filters: '0',
  s_order: 'brewery_name',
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
      <Brewery
        linkComponent={testLink}
        breweryId={undefined}
        locationId={undefined}
        search={toSearchParams(defaultFiltersOpenParams)}
        setState={setState}
        styleId={'dcbc0cd8-337a-4c0c-8ae6-baf97f711680'}
        getBreweryStatsIf={usedStats}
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
    originalOrder: 'brewery_name',
    originalDirection: 'asc',
    buttonText: 'Brewery ▲',
    newOrder: 'brewery_name',
    newDirection: 'desc',
  },
  {
    originalOrder: 'brewery_name',
    originalDirection: 'desc',
    buttonText: 'Brewery ▼',
    newOrder: 'brewery_name',
    newDirection: 'asc',
  },
  {
    originalOrder: 'count',
    originalDirection: 'asc',
    buttonText: 'n ▲',
    newOrder: 'count',
    newDirection: 'desc',
  },
  {
    originalOrder: 'count',
    originalDirection: 'desc',
    buttonText: 'n ▼',
    newOrder: 'count',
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
    buttonText: 'Brewery',
    newOrder: 'brewery_name',
    newDirection: 'asc',
  },
  {
    originalOrder: 'average',
    originalDirection: 'desc',
    buttonText: 'n',
    newOrder: 'count',
    newDirection: 'desc',
  },
  {
    originalOrder: 'brewery_name',
    originalDirection: 'desc',
    buttonText: 'Avg',
    newOrder: 'average',
    newDirection: 'desc',
  },
  {
    originalOrder: 'brewery_name',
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
      <Brewery
        linkComponent={testLink}
        breweryId={undefined}
        locationId={undefined}
        search={toSearchParams(searchRecord)}
        setState={setState}
        styleId={'dcbc0cd8-337a-4c0c-8ae6-baf97f711680'}
        getBreweryStatsIf={usedStats}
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

interface StatsProps {
  getBreweryStatsIf: GetBreweryStatsIf
  search: SearchParameters
  breweryId: string | undefined
}

function statsElement(props: StatsProps): React.JSX.Element {
  return (
    <Brewery
      linkComponent={testLink}
      getBreweryStatsIf={props.getBreweryStatsIf}
      breweryId={props.breweryId}
      locationId={undefined}
      search={props.search}
      setState={noOpSetState}
      styleId={undefined}
    />
  )
}

interface LoadingStats {
  getBreweryStatsIf: GetBreweryStatsIf
  load: () => void
}

// What the end of the content coming into view would do, and a query that
// answers in turn. The last page RTK Query holds is what tells whether there
// is more to load, so it is the test's to choose.
function loadingStats(
  query: (params: BreweryStatsQueryParams) => Promise<BreweryStats>,
  lastPage: OneBreweryStats[],
): LoadingStats {
  let loadCallback: () => void = () => undefined
  return {
    getBreweryStatsIf: {
      useStats: () => ({
        query,
        stats: { brewery: lastPage },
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

test('queries brewery stats of the brewery, location and style', async () => {
  const query = mockFunction<[params: BreweryStatsQueryParams]>()
  const stats = loadingStats(
    answersInTurn<BreweryStatsQueryParams, BreweryStats>(query, [
      { brewery: [koskipanimo] },
    ]),
    [],
  )
  const breweryId = 'ad11fad9-951a-473f-9c2e-88084589c4f7'
  const locationId = '15881313-7b69-415b-ad1c-3e4ce3a00fae'
  const styleId = 'dcbc0cd8-337a-4c0c-8ae6-baf97f711680'
  const { findByText } = render(
    <Brewery
      linkComponent={testLink}
      getBreweryStatsIf={stats.getBreweryStatsIf}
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
  await findByText(koskipanimo.breweryName)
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
  const query = mockFunction<[params: BreweryStatsQueryParams]>()
  const stats = loadingStats(
    answersInTurn<BreweryStatsQueryParams, BreweryStats>(query, [
      { brewery: [koskipanimo] },
      { brewery: [lehe] },
    ]),
    [koskipanimo],
  )
  const { findByText } = render(
    statsElement({
      getBreweryStatsIf: stats.getBreweryStatsIf,
      search: emptySearchParameters,
      breweryId: undefined,
    }),
  )
  await act(async () => {
    stats.load()
  })
  await findByText(koskipanimo.breweryName)
  await act(async () => {
    stats.load()
  })
  await findByText(lehe.breweryName)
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
      getBreweryStatsIf: {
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
  assertEqual(getAllByRole('cell').length, 6 * 3)
})

test('does not try to load more when there is no more', async () => {
  const query = mockFunction<[params: BreweryStatsQueryParams]>()
  const stats = loadingStats(
    answersInTurn<BreweryStatsQueryParams, BreweryStats>(query, [
      { brewery: [koskipanimo] },
    ]),
    [],
  )
  const { findByText } = render(
    statsElement({
      getBreweryStatsIf: stats.getBreweryStatsIf,
      search: emptySearchParameters,
      breweryId: undefined,
    }),
  )
  await act(async () => {
    stats.load()
  })
  await findByText(koskipanimo.breweryName)
  await act(async () => {
    stats.load()
  })
  assertEqual(query.mock.calls.length, 1)
})

test('does not try to load more when loading', () => {
  let loadCallback: () => void = () => undefined
  render(
    statsElement({
      getBreweryStatsIf: {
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
    <Brewery
      linkComponent={testLink}
      getBreweryStatsIf={usedStats}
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
  const query = mockFunction<[params: BreweryStatsQueryParams]>()
  const stats = loadingStats(
    answersInTurn<BreweryStatsQueryParams, BreweryStats>(query, [
      { brewery: [koskipanimo] },
      new Error('page failed'),
      { brewery: [lehe] },
    ]),
    [koskipanimo],
  )
  const { findByRole, findByText, getByRole, queryByRole } = render(
    statsElement({
      getBreweryStatsIf: stats.getBreweryStatsIf,
      search: emptySearchParameters,
      breweryId: undefined,
    }),
  )
  await act(async () => {
    stats.load()
  })
  await findByText(koskipanimo.breweryName)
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
  await findByText(lehe.breweryName)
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
      getBreweryStatsIf: stats.getBreweryStatsIf,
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
    [params: BreweryStatsQueryParams],
    Promise<BreweryStats>
  >(async () => {
    throw new Error('page failed')
  })
  const stats = loadingStats(query, [])
  const { findByRole, queryByRole, rerender } = render(
    statsElement({
      getBreweryStatsIf: stats.getBreweryStatsIf,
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
      getBreweryStatsIf: stats.getBreweryStatsIf,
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
  const query = mockFunction<[params: BreweryStatsQueryParams]>()
  const stats = loadingStats(
    answersInTurn<BreweryStatsQueryParams, BreweryStats>(query, [
      { brewery: [koskipanimo] },
      { brewery: [lehe] },
    ]),
    [],
  )
  const { findByText, queryByText, rerender } = render(
    statsElement({
      getBreweryStatsIf: stats.getBreweryStatsIf,
      search: emptySearchParameters,
      breweryId: koskipanimo.breweryId,
    }),
  )
  await act(async () => {
    stats.load()
  })
  await findByText(koskipanimo.breweryName)
  rerender(
    statsElement({
      getBreweryStatsIf: stats.getBreweryStatsIf,
      search: emptySearchParameters,
      breweryId: lehe.breweryId,
    }),
  )
  await act(async () => {
    stats.load()
  })
  await findByText(lehe.breweryName)
  assertDeepEqual(queryByText(koskipanimo.breweryName), null)
  assertDeepEqual(
    query.mock.calls.map(([params]) => [params.breweryId, params.pagination]),
    [
      [koskipanimo.breweryId, { skip: 0, size: 30 }],
      [lehe.breweryId, { skip: 0, size: 30 }],
    ],
  )
})
