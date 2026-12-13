import type React from 'react'
import { useEffect, useState } from 'react'

import type {
  BreweryCountryStatsSortingOrder,
  GetBreweryCountryStatsIf,
  OneBreweryCountryStats,
} from '../../types/stats/types'

import { useLoadMore } from '../common/use-load-more'
import LoadingFailed from '../common/LoadingFailed'

import BreweryCountryStatsTable from './BreweryCountryStatsTable'
import { searchParams } from './search-params'
import type { StatsFilterState } from './filter-types'
import type { SearchParameters } from '../../types/types'

const pageSize = 30

interface Props {
  getBreweryCountryStatsIf: GetBreweryCountryStatsIf
  breweryId: string | undefined
  locationId: string | undefined
  search: SearchParameters
  setState: (state: Record<string, string>) => void
  styleId: string | undefined
}

function sortingOrderOrDefault(
  search: SearchParameters | undefined,
): BreweryCountryStatsSortingOrder {
  const value = search?.get('s_order')
  return value === 'country_code' ||
    value === 'brewery_count' ||
    value === 'count' ||
    value === 'average' ||
    value === 'std_dev'
    ? value
    : 'country_code'
}

function BreweryCountry(props: Props): React.JSX.Element {
  const { breweryId, locationId, search, styleId } = props
  const parsedSearchParams = searchParams({
    nameProperty: 'country_code',
    search,
    minTime: props.getBreweryCountryStatsIf.minTime,
    maxTime: props.getBreweryCountryStatsIf.maxTime,
    getUseDebounce: props.getBreweryCountryStatsIf.getUseDebounce,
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
  const [loadedBreweryCountries, setLoadedBreweryCountries] = useState<
    OneBreweryCountryStats[] | undefined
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
    setLoadedBreweryCountries(undefined)
  }, [resetKey])

  const {
    query,
    stats,
    isLoading: isLoadingStats,
  } = props.getBreweryCountryStatsIf.useStats()
  const isLoading = parsedSearchParams.isFilterChangePending || isLoadingStats

  const lastPageArray =
    stats?.breweryCountry === undefined ? [] : [...stats.breweryCountry]
  const hasMore =
    lastPageArray.length > 0 || loadedBreweryCountries === undefined

  const { checkLoad, retry } = useLoadMore({
    hasMore,
    isLoading,
    items: loadedBreweryCountries,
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
      ).breweryCountry,
    setItems: setLoadedBreweryCountries,
  })

  // Observing the end of the content reports whether it is in view, so
  // subscribing again once a page has arrived is what loads the next one
  // while the list is still shorter than the window.
  useEffect(
    () => props.getBreweryCountryStatsIf.infiniteScroll(checkLoad),
    [checkLoad, loadedBreweryCountries, isLoading, hasMore],
  )

  const filterState: StatsFilterState = {
    filters: parsedSearchParams.filters,
    isOpen: parsedSearchParams.statsParams.isFiltersOpen,
    setIsOpen: parsedSearchParams.setIsFiltersOpen,
  }

  return (
    <>
      <BreweryCountryStatsTable
        breweryCountries={loadedBreweryCountries ?? []}
        filterState={filterState}
        isLoading={loadedBreweryCountries === undefined && retry === undefined}
        sortingDirection={sortingDirection}
        sortingOrder={sortingOrder}
        setSortingOrder={parsedSearchParams.changeSortingOrder}
      />
      <LoadingFailed retry={retry} />
    </>
  )
}

export default BreweryCountry
