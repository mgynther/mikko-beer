import type React from 'react'
import { test } from '../../../test'
import { assertDeepEqual, assertEqual } from '../../../assert'
import { mockFunction } from '../../../mock'
import { act, render, waitFor } from '../../../render'
import AnnualContainer from '../../../../src/components/internal/stats/AnnualContainer'
import type {
  AnnualContainerStats,
  GetAnnualContainerStatsIf,
  OneAnnualContainerStats,
} from '../../../../src/components/types/stats/types'
import type { AnnualContainerStatsQueryParams } from '../../../../src/components/types/stats/types'
import { answersInTurn } from '../../answers-in-turn'
import { dontCall } from '../../../dont-call'
import { setupUser } from '../../../user-event'
import { retryText } from '../../../../src/components/internal/common/LoadingFailed'

const stats2023: OneAnnualContainerStats = {
  containerId: '08d61e11-7669-44b1-9252-a45fc99d53a7',
  containerSize: '0.33',
  containerType: 'bottle',
  reviewAverage: '9.06',
  reviewCount: '63',
  reviewMedian: '9.00',
  reviewMode: '9',
  reviewStandardDeviation: '0.38',
  year: '2023',
}

const stats2022: OneAnnualContainerStats = {
  containerId: 'dd447b18-7f7e-4341-95e0-b37643bf8ca9',
  containerSize: '0.44',
  containerType: 'can',
  reviewAverage: '9.12',
  reviewCount: '67',
  reviewMedian: '8.00',
  reviewMode: '8',
  reviewStandardDeviation: '0.89',
  year: '2022',
}

const annualContainerStats = {
  annualContainer: [{ ...stats2023 }, { ...stats2022 }],
}
const emptyStats = { annualContainer: [] }

const usedStats: GetAnnualContainerStatsIf = {
  useStats: () => ({
    query: async () => annualContainerStats,
    stats: emptyStats,
    isLoading: false,
  }),
  infiniteScroll: (cb: () => void) => {
    cb()
    return () => undefined
  },
}

test('queries annualContainer stats', async () => {
  const query = mockFunction<[params: AnnualContainerStatsQueryParams]>()
  let loadCallback: () => void = () => undefined
  render(
    <AnnualContainer
      getAnnualContainerStatsIf={{
        useStats: () => ({
          query: async (params): Promise<AnnualContainerStats> => {
            query(params)
            return {
              annualContainer: [{ ...stats2023 }, { ...stats2022 }],
            }
          },
          stats: {
            annualContainer: [],
          },
          isLoading: false,
        }),
        infiniteScroll: (cb) => {
          loadCallback = cb
          return (): undefined => undefined
        },
      }}
      breweryId={undefined}
      locationId={undefined}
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
        pagination: {
          size: 30,
          skip: 0,
        },
        styleId: undefined,
      },
    ],
  ])
})

test('queries filtered annual container stats', async () => {
  const query = mockFunction<[params: AnnualContainerStatsQueryParams]>()
  const breweryId = 'c876a4bb-8899-41de-a413-afbb5faea82c'
  const locationId = '305f744e-7e5d-4bde-b528-4e74150b8db5'
  const styleId = '84a0e394-d051-4001-852a-df997190f836'
  let loadCallback: () => void = () => undefined
  render(
    <AnnualContainer
      getAnnualContainerStatsIf={{
        useStats: () => ({
          query: async (params): Promise<AnnualContainerStats> => {
            query(params)
            return {
              annualContainer: [{ ...stats2023 }, { ...stats2022 }],
            }
          },
          stats: {
            annualContainer: [],
          },
          isLoading: false,
        }),
        infiniteScroll: (cb) => {
          loadCallback = cb
          return (): undefined => undefined
        },
      }}
      breweryId={breweryId}
      locationId={locationId}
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
        pagination: {
          size: 30,
          skip: 0,
        },
        styleId,
      },
    ],
  ])
})

test('renders annual container stats', async () => {
  const { getByText } = render(
    <AnnualContainer
      breweryId={'6db973a1-5378-4e0c-856e-1ae8b94613c7'}
      locationId={'0f8419fe-75c8-4153-99a9-eee4f8ae5a77'}
      styleId={undefined}
      getAnnualContainerStatsIf={usedStats}
    />,
  )
  await waitFor(() => getByText(stats2023.year))
  getByText(stats2023.reviewAverage)
  getByText(stats2023.reviewCount)
  getByText(stats2023.reviewMedian)
  getByText(stats2023.reviewMode)
  getByText(stats2023.reviewStandardDeviation)
  getByText(stats2022.year)
  getByText(stats2022.reviewAverage)
  getByText(stats2022.reviewCount)
  getByText(stats2022.reviewMedian)
  getByText(stats2022.reviewMode)
  getByText(stats2022.reviewStandardDeviation)
})

interface StatsProps {
  getAnnualContainerStatsIf: GetAnnualContainerStatsIf
  breweryId: string | undefined
}

function statsElement(props: StatsProps): React.JSX.Element {
  return (
    <AnnualContainer
      getAnnualContainerStatsIf={props.getAnnualContainerStatsIf}
      breweryId={props.breweryId}
      locationId={undefined}
      styleId={undefined}
    />
  )
}

interface LoadingStats {
  getAnnualContainerStatsIf: GetAnnualContainerStatsIf
  load: () => void
}

// What the end of the content coming into view would do, and a query that
// answers in turn. The last page RTK Query holds is what tells whether there
// is more to load, so it is the test's to choose.
function loadingStats(
  query: (
    params: AnnualContainerStatsQueryParams,
  ) => Promise<AnnualContainerStats>,
  lastPage: OneAnnualContainerStats[],
): LoadingStats {
  let loadCallback: () => void = () => undefined
  return {
    getAnnualContainerStatsIf: {
      useStats: () => ({
        query,
        stats: { annualContainer: lastPage },
        isLoading: false,
      }),
      infiniteScroll: (cb) => {
        loadCallback = cb
        return (): undefined => undefined
      },
    },
    load: (): void => {
      loadCallback()
    },
  }
}

test('renders loading', () => {
  const { getAllByRole } = render(
    statsElement({
      getAnnualContainerStatsIf: {
        useStats: () => ({
          query: dontCall,
          stats: undefined,
          isLoading: true,
        }),
        infiniteScroll: () => (): undefined => undefined,
      },
      breweryId: undefined,
    }),
  )
  assertEqual(getAllByRole('cell').length, 7 * 3)
})

test('does not try to load more when there is no more', async () => {
  const query = mockFunction<[params: AnnualContainerStatsQueryParams]>()
  const stats = loadingStats(
    answersInTurn<AnnualContainerStatsQueryParams, AnnualContainerStats>(
      query,
      [{ annualContainer: [stats2023] }],
    ),
    [],
  )
  const { findByText } = render(
    statsElement({
      getAnnualContainerStatsIf: stats.getAnnualContainerStatsIf,
      breweryId: undefined,
    }),
  )
  await act(async () => {
    stats.load()
  })
  await findByText(stats2023.year)
  await act(async () => {
    stats.load()
  })
  assertDeepEqual(query.mock.calls.length, 1)
})

test('does not try to load more when loading', () => {
  let loadCallback: () => void = () => undefined
  render(
    statsElement({
      getAnnualContainerStatsIf: {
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
      breweryId: undefined,
    }),
  )
  loadCallback()
})

test('stops loading after a failed page until retried', async () => {
  const user = setupUser()
  const query = mockFunction<[params: AnnualContainerStatsQueryParams]>()
  const stats = loadingStats(
    answersInTurn<AnnualContainerStatsQueryParams, AnnualContainerStats>(
      query,
      [
        { annualContainer: [stats2023] },
        new Error('page failed'),
        { annualContainer: [stats2022] },
      ],
    ),
    [stats2023],
  )
  const { findByRole, findByText, getByRole, queryByRole } = render(
    statsElement({
      getAnnualContainerStatsIf: stats.getAnnualContainerStatsIf,
      breweryId: undefined,
    }),
  )
  await act(async () => {
    stats.load()
  })
  await findByText(stats2023.year)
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
  await findByText(stats2022.year)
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
      getAnnualContainerStatsIf: stats.getAnnualContainerStatsIf,
      breweryId: undefined,
    }),
  )
  await act(async () => {
    stats.load()
  })
  await findByRole('button', { name: retryText })
  assertDeepEqual(queryAllByRole('cell'), [])
})

test('starts over for another brewery', async () => {
  // The page of one brewery shows the stats of another after a search from
  // the navigation menu, and the component stays mounted for it.
  const koskipanimoId = 'ad11fad9-951a-473f-9c2e-88084589c4f7'
  const leheId = '1d6505ea-9cbd-4215-bc5c-bd80b2a27af8'
  const query = mockFunction<[params: AnnualContainerStatsQueryParams]>()
  const stats = loadingStats(
    answersInTurn<AnnualContainerStatsQueryParams, AnnualContainerStats>(
      query,
      [{ annualContainer: [stats2023] }, { annualContainer: [stats2022] }],
    ),
    [],
  )
  const { findByText, queryByText, rerender } = render(
    statsElement({
      getAnnualContainerStatsIf: stats.getAnnualContainerStatsIf,
      breweryId: koskipanimoId,
    }),
  )
  await act(async () => {
    stats.load()
  })
  await findByText(stats2023.year)
  rerender(
    statsElement({
      getAnnualContainerStatsIf: stats.getAnnualContainerStatsIf,
      breweryId: leheId,
    }),
  )
  await act(async () => {
    stats.load()
  })
  await findByText(stats2022.year)
  assertDeepEqual(queryByText(stats2023.year), null)
  assertDeepEqual(
    query.mock.calls.map(([params]) => [params.breweryId, params.pagination]),
    [
      [koskipanimoId, { skip: 0, size: 30 }],
      [leheId, { skip: 0, size: 30 }],
    ],
  )
})
