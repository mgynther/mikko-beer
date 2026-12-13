import type React from 'react'
import { test } from '../../../test'
import { assertCallCount, assertDeepEqual, assertEqual } from '../../../assert'
import { mockFunction } from '../../../mock'
import { act, render, waitFor } from '../../../render'
import { fireEvent } from '../../../fire-event'
import { setupUser } from '../../../user-event'
import { testTimes } from '../../filter-time'
import Location from '../../../../src/components/internal/stats/Location'
import type {
  GetLocationStatsIf,
  LocationStats,
  OneLocationStats,
} from '../../../../src/components/types/stats/types'
import type {
  SearchParameters,
  UseDebounce,
  YearMonth,
} from '../../../../src/components/types/types'
import { openFilters } from '../../open-filters'
import { testLink } from '../../link'
import type { LocationStatsQueryParams } from '../../../../src/components/types/stats/types'
import { answersInTurn } from '../../answers-in-turn'
import { dontCall } from '../../../dont-call'
import { retryText } from '../../../../src/components/internal/common/LoadingFailed'

const getUseDebounce = function <T>(): UseDebounce<T> {
  return (value: T) => [value, false]
}

const plevna: OneLocationStats = {
  locationId: '18d3ffce-1b24-47c5-9174-8a8b002822de',
  locationName: 'Plevna',
  reviewAverage: '9.06',
  reviewCount: '63',
  reviewMedian: '9.50',
  reviewMode: '10',
  reviewStandardDeviation: '0.78',
}

const oluthuone: OneLocationStats = {
  locationId: 'bdf26fa0-6af4-44f0-b9fa-4f39d5ed8a46',
  locationName: 'Oluthuone Panimomestari',
  reviewAverage: '9.71',
  reviewCount: '24',
  reviewMedian: '9.00',
  reviewMode: '9',
  reviewStandardDeviation: '0.44',
}

const minTime: YearMonth = testTimes.min.yearMonth
const maxTime: YearMonth = testTimes.max.yearMonth

const locationStats = { location: [{ ...plevna }, { ...oluthuone }] }
const emptyStats = { location: [] }

const usedStats: GetLocationStatsIf = {
  useStats: () => ({
    query: async () => locationStats,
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

test('queries location stats', async () => {
  const query = mockFunction<[params: LocationStatsQueryParams]>()
  let loadCallback: () => void = () => undefined
  const getLocationStatsIf: GetLocationStatsIf = {
    useStats: () => ({
      query: async (params): Promise<LocationStats> => {
        query(params)
        return {
          location: [{ ...plevna }, { ...oluthuone }],
        }
      },
      stats: {
        location: [],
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
    <Location
      linkComponent={testLink}
      getLocationStatsIf={getLocationStatsIf}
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
          order: 'location_name',
        },
        styleId: undefined,
        timeStart: testTimes.min.utcTimestamp,
        timeEnd: testTimes.max.utcTimestamp,
      },
    ],
  ])
})

test('queries filtered location stats', async () => {
  const query = mockFunction<[params: LocationStatsQueryParams]>()
  const breweryId = '4737b7ed-6c81-4320-9922-a2e32614f903'
  const locationId = '434a13d1-63d4-47e2-bb22-ee1cb4bd37df'
  const styleId = 'e2e4f56d-f433-4c1d-bdbb-c980bc8b3f42'
  let loadCallback: () => void = () => undefined
  const getLocationStatsIf: GetLocationStatsIf = {
    useStats: () => ({
      query: async (params): Promise<LocationStats> => {
        query(params)
        return {
          location: [{ ...plevna }, { ...oluthuone }],
        }
      },
      stats: {
        location: [],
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
    <Location
      linkComponent={testLink}
      getLocationStatsIf={getLocationStatsIf}
      breweryId={breweryId}
      locationId={locationId}
      search={emptySearchParameters}
      setState={noOpSetState}
      styleId={styleId}
    />,
  )
  await act(async () => {
    loadCallback()
  })
  assertDeepEqual(query.mock.calls, [
    [
      {
        breweryId,
        locationId,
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
          order: 'location_name',
        },
        styleId,
        timeStart: testTimes.min.utcTimestamp,
        timeEnd: testTimes.max.utcTimestamp,
      },
    ],
  ])
})

test('renders location stats', async () => {
  const { getByText } = render(
    <Location
      linkComponent={testLink}
      breweryId={'b32ac679-982d-41a1-b39a-8cf50c4d768e'}
      locationId={'6707586e-f94e-4f35-a8f1-1d8586d9c2f3'}
      search={emptySearchParameters}
      setState={noOpSetState}
      styleId={undefined}
      getLocationStatsIf={usedStats}
    />,
  )
  await waitFor(() => getByText(plevna.locationName))
  getByText(plevna.reviewAverage)
  getByText(plevna.reviewCount)
  getByText(plevna.reviewMedian)
  getByText(plevna.reviewMode)
  getByText(plevna.reviewStandardDeviation)
  getByText(oluthuone.locationName)
  getByText(oluthuone.reviewAverage)
  getByText(oluthuone.reviewCount)
  getByText(oluthuone.reviewMedian)
  getByText(oluthuone.reviewMode)
  getByText(oluthuone.reviewStandardDeviation)
})

const defaultSearchParams: Record<string, string> = {
  s_filters: '0',
  s_order: 'location_name',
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
      <Location
        linkComponent={testLink}
        breweryId={undefined}
        locationId={undefined}
        search={toSearchParams(defaultFiltersOpenParams)}
        setState={setState}
        styleId={'dcbc0cd8-337a-4c0c-8ae6-baf97f711680'}
        getLocationStatsIf={usedStats}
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
    originalOrder: 'location_name',
    originalDirection: 'asc',
    buttonText: 'Location ▲',
    newOrder: 'location_name',
    newDirection: 'desc',
  },
  {
    originalOrder: 'location_name',
    originalDirection: 'desc',
    buttonText: 'Location ▼',
    newOrder: 'location_name',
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
    buttonText: 'Location',
    newOrder: 'location_name',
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
    originalOrder: 'location_name',
    originalDirection: 'desc',
    buttonText: 'Avg',
    newOrder: 'average',
    newDirection: 'desc',
  },
  {
    originalOrder: 'location_name',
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
      <Location
        linkComponent={testLink}
        breweryId={undefined}
        locationId={undefined}
        search={toSearchParams(searchRecord)}
        setState={setState}
        styleId={'dcbc0cd8-337a-4c0c-8ae6-baf97f711680'}
        getLocationStatsIf={usedStats}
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

test('opens filters', async () => {
  const user = setupUser()
  const setState = mockFunction<[state: Record<string, string>]>()
  const { getByRole } = render(
    <Location
      linkComponent={testLink}
      breweryId={undefined}
      locationId={undefined}
      search={emptySearchParameters}
      setState={setState}
      styleId={'55942ddd-e942-4359-bf34-26cb70a8929c'}
      getLocationStatsIf={usedStats}
    />,
  )
  await openFilters(getByRole, user)
  assertCallCount(setState, 2)
  const filtersOpen = setState.mock.calls.map((args) => args[0].s_filters)
  assertDeepEqual(filtersOpen, ['0', '1'])
})

interface StatsProps {
  getLocationStatsIf: GetLocationStatsIf
  search: SearchParameters
  breweryId: string | undefined
}

function statsElement(props: StatsProps): React.JSX.Element {
  return (
    <Location
      linkComponent={testLink}
      getLocationStatsIf={props.getLocationStatsIf}
      breweryId={props.breweryId}
      locationId={undefined}
      search={props.search}
      setState={noOpSetState}
      styleId={undefined}
    />
  )
}

interface LoadingStats {
  getLocationStatsIf: GetLocationStatsIf
  load: () => void
}

// What the end of the content coming into view would do, and a query that
// answers in turn. The last page RTK Query holds is what tells whether there
// is more to load, so it is the test's to choose.
function loadingStats(
  query: (params: LocationStatsQueryParams) => Promise<LocationStats>,
  lastPage: OneLocationStats[],
): LoadingStats {
  let loadCallback: () => void = () => undefined
  return {
    getLocationStatsIf: {
      useStats: () => ({
        query,
        stats: { location: lastPage },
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

test('queries the next page after the loaded ones', async () => {
  const query = mockFunction<[params: LocationStatsQueryParams]>()
  const stats = loadingStats(
    answersInTurn<LocationStatsQueryParams, LocationStats>(query, [
      { location: [plevna] },
      { location: [oluthuone] },
    ]),
    [plevna],
  )
  const { findByText } = render(
    statsElement({
      getLocationStatsIf: stats.getLocationStatsIf,
      search: emptySearchParameters,
      breweryId: undefined,
    }),
  )
  await act(async () => {
    stats.load()
  })
  await findByText(plevna.locationName)
  await act(async () => {
    stats.load()
  })
  await findByText(oluthuone.locationName)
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
      getLocationStatsIf: {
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
  assertEqual(getAllByRole('cell').length, 9)
})

test('does not try to load more when there is no more', async () => {
  const query = mockFunction<[params: LocationStatsQueryParams]>()
  const stats = loadingStats(
    answersInTurn<LocationStatsQueryParams, LocationStats>(query, [
      { location: [plevna] },
    ]),
    [],
  )
  const { findByText } = render(
    statsElement({
      getLocationStatsIf: stats.getLocationStatsIf,
      search: emptySearchParameters,
      breweryId: undefined,
    }),
  )
  await act(async () => {
    stats.load()
  })
  await findByText(plevna.locationName)
  await act(async () => {
    stats.load()
  })
  assertEqual(query.mock.calls.length, 1)
})

test('does not try to load more when loading', () => {
  let loadCallback: () => void = () => undefined
  render(
    statsElement({
      getLocationStatsIf: {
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

test('stops loading after a failed page until retried', async () => {
  const user = setupUser()
  const query = mockFunction<[params: LocationStatsQueryParams]>()
  const stats = loadingStats(
    answersInTurn<LocationStatsQueryParams, LocationStats>(query, [
      { location: [plevna] },
      new Error('page failed'),
      { location: [oluthuone] },
    ]),
    [plevna],
  )
  const { findByRole, findByText, getByRole, queryByRole } = render(
    statsElement({
      getLocationStatsIf: stats.getLocationStatsIf,
      search: emptySearchParameters,
      breweryId: undefined,
    }),
  )
  await act(async () => {
    stats.load()
  })
  await findByText(plevna.locationName)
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
  await findByText(oluthuone.locationName)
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
      getLocationStatsIf: stats.getLocationStatsIf,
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
    [params: LocationStatsQueryParams],
    Promise<LocationStats>
  >(async () => {
    throw new Error('page failed')
  })
  const stats = loadingStats(query, [])
  const { findByRole, queryByRole, rerender } = render(
    statsElement({
      getLocationStatsIf: stats.getLocationStatsIf,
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
      getLocationStatsIf: stats.getLocationStatsIf,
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
  const query = mockFunction<[params: LocationStatsQueryParams]>()
  const stats = loadingStats(
    answersInTurn<LocationStatsQueryParams, LocationStats>(query, [
      { location: [plevna] },
      { location: [oluthuone] },
    ]),
    [],
  )
  const { findByText, queryByText, rerender } = render(
    statsElement({
      getLocationStatsIf: stats.getLocationStatsIf,
      search: emptySearchParameters,
      breweryId: koskipanimoId,
    }),
  )
  await act(async () => {
    stats.load()
  })
  await findByText(plevna.locationName)
  rerender(
    statsElement({
      getLocationStatsIf: stats.getLocationStatsIf,
      search: emptySearchParameters,
      breweryId: leheId,
    }),
  )
  await act(async () => {
    stats.load()
  })
  await findByText(oluthuone.locationName)
  assertDeepEqual(queryByText(plevna.locationName), null)
  assertDeepEqual(
    query.mock.calls.map(([params]) => [params.breweryId, params.pagination]),
    [
      [koskipanimoId, { skip: 0, size: 30 }],
      [leheId, { skip: 0, size: 30 }],
    ],
  )
})
