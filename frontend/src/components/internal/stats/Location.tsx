import type React from 'react'
import { useEffect, useState } from 'react'

import type {
  LocationStatsSortingOrder,
  GetLocationStatsIf,
  OneLocationStats,
} from '../../types/stats/types'

import { useLoadMore } from '../common/use-load-more'
import LoadingFailed from '../common/LoadingFailed'

import LocationStatsTable from './LocationStatsTable'
import { searchParams } from './search-params'
import type { StatsFilterState } from './filter-types'
import type { SearchParameters } from '../../types/types'
import type { LinkComponent } from '../../common/link'

const pageSize = 30

interface Props {
  linkComponent: LinkComponent
  getLocationStatsIf: GetLocationStatsIf
  breweryId: string | undefined
  locationId: string | undefined
  search: SearchParameters
  setState: (state: Record<string, string>) => void
  styleId: string | undefined
}

function sortingOrderOrDefault(
  search: SearchParameters | undefined,
): LocationStatsSortingOrder {
  const value = search?.get('s_order')
  return value === 'location_name' ||
    value === 'count' ||
    value === 'average' ||
    value === 'std_dev'
    ? value
    : 'location_name'
}

function Location(props: Props): React.JSX.Element {
  const { breweryId, locationId, search, styleId } = props
  const parsedSearchParams = searchParams({
    nameProperty: 'location_name',
    search,
    minTime: props.getLocationStatsIf.minTime,
    maxTime: props.getLocationStatsIf.maxTime,
    getUseDebounce: props.getLocationStatsIf.getUseDebounce,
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
  const [loadedLocations, setLoadedLocations] = useState<
    OneLocationStats[] | undefined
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
    setLoadedLocations(undefined)
  }, [resetKey])

  const {
    query,
    stats,
    isLoading: isLoadingStats,
  } = props.getLocationStatsIf.useStats()
  const isLoading = parsedSearchParams.isFilterChangePending || isLoadingStats

  const lastPageArray = stats?.location === undefined ? [] : [...stats.location]
  const hasMore = lastPageArray.length > 0 || loadedLocations === undefined

  const { checkLoad, retry } = useLoadMore({
    hasMore,
    isLoading,
    items: loadedLocations,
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
      ).location,
    setItems: setLoadedLocations,
  })

  // Observing the end of the content reports whether it is in view, so
  // subscribing again once a page has arrived is what loads the next one
  // while the list is still shorter than the window.
  useEffect(
    () => props.getLocationStatsIf.infiniteScroll(checkLoad),
    [checkLoad, loadedLocations, isLoading, hasMore],
  )

  const filterState: StatsFilterState = {
    filters: parsedSearchParams.filters,
    isOpen: parsedSearchParams.statsParams.isFiltersOpen,
    setIsOpen: parsedSearchParams.setIsFiltersOpen,
  }

  return (
    <>
      <LocationStatsTable
        linkComponent={props.linkComponent}
        locations={loadedLocations ?? []}
        filterState={filterState}
        isLoading={loadedLocations === undefined && retry === undefined}
        sortingDirection={sortingDirection}
        sortingOrder={sortingOrder}
        setSortingOrder={parsedSearchParams.changeSortingOrder}
      />
      <LoadingFailed retry={retry} />
    </>
  )
}

export default Location
