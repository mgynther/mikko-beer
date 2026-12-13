import type React from 'react'
import { useEffect, useState } from 'react'

import type {
  BreweryStatsSortingOrder,
  GetBreweryStatsIf,
  OneBreweryStats,
} from '../../types/stats/types'

import { useLoadMore } from '../common/use-load-more'
import LoadingFailed from '../common/LoadingFailed'

import BreweryStatsTable from './BreweryStatsTable'
import { searchParams } from './search-params'
import type { StatsFilterState } from './filter-types'
import type { SearchParameters } from '../../types/types'
import type { LinkComponent } from '../../common/link'

const pageSize = 30

interface Props {
  linkComponent: LinkComponent
  getBreweryStatsIf: GetBreweryStatsIf
  breweryId: string | undefined
  locationId: string | undefined
  search: SearchParameters
  setState: (state: Record<string, string>) => void
  styleId: string | undefined
}

function sortingOrderOrDefault(
  search: SearchParameters | undefined,
): BreweryStatsSortingOrder {
  const value = search?.get('s_order')
  return value === 'brewery_name' ||
    value === 'count' ||
    value === 'average' ||
    value === 'std_dev'
    ? value
    : 'brewery_name'
}

function Brewery(props: Props): React.JSX.Element {
  const { breweryId, locationId, search, styleId } = props
  const parsedSearchParams = searchParams({
    nameProperty: 'brewery_name',
    search,
    minTime: props.getBreweryStatsIf.minTime,
    maxTime: props.getBreweryStatsIf.maxTime,
    getUseDebounce: props.getBreweryStatsIf.getUseDebounce,
    sortingOrderParser: sortingOrderOrDefault,
    setState: (state) => props.setState({ ...state }),
  })
  const {
    minReviewCount,
    maxReviewCount,
    minReviewAverage,
    maxReviewAverage,
    sortingDirection,
    sortingOrder,
    timeStart,
    timeEnd,
  } = parsedSearchParams.statsParams
  const [loadedBreweries, setLoadedBreweries] = useState<
    OneBreweryStats[] | undefined
  >(undefined)

  // Another brewery, location or style is another list as much as another
  // sort or filter is, and the component stays mounted for it.
  const resetKey = JSON.stringify([
    parsedSearchParams.changeDetectionString,
    breweryId,
    locationId,
    styleId,
  ])

  useEffect(() => {
    setLoadedBreweries(undefined)
  }, [resetKey])

  const {
    query,
    stats,
    isLoading: isLoadingStats,
  } = props.getBreweryStatsIf.useStats()
  const isLoading = parsedSearchParams.isFilterChangePending || isLoadingStats

  const lastPageArray = stats?.brewery === undefined ? [] : [...stats.brewery]
  const hasMore = lastPageArray.length > 0 || loadedBreweries === undefined

  const { checkLoad, retry } = useLoadMore({
    hasMore,
    isLoading,
    items: loadedBreweries,
    resetKey,
    loadPage: async (skip: number) =>
      (
        await query({
          breweryId,
          locationId,
          styleId,
          pagination: { skip, size: pageSize },
          sorting: {
            order: sortingOrder,
            direction: sortingDirection,
          },
          minReviewCount,
          maxReviewCount,
          minReviewAverage,
          maxReviewAverage,
          timeStart,
          timeEnd,
        })
      ).brewery,
    setItems: setLoadedBreweries,
  })

  // Observing the end of the content reports whether it is in view, so
  // subscribing again once a page has arrived is what loads the next one
  // while the list is still shorter than the window.
  useEffect(
    () => props.getBreweryStatsIf.infiniteScroll(checkLoad),
    [checkLoad, loadedBreweries, isLoading, hasMore],
  )

  const filterState: StatsFilterState = {
    filters: parsedSearchParams.filters,
    isOpen: parsedSearchParams.statsParams.isFiltersOpen,
    setIsOpen: parsedSearchParams.setIsFiltersOpen,
  }

  return (
    <>
      <BreweryStatsTable
        linkComponent={props.linkComponent}
        breweries={loadedBreweries ?? []}
        filterState={filterState}
        isLoading={loadedBreweries === undefined && retry === undefined}
        sortingDirection={sortingDirection}
        sortingOrder={sortingOrder}
        setSortingOrder={parsedSearchParams.changeSortingOrder}
      />
      <LoadingFailed retry={retry} />
    </>
  )
}

export default Brewery
