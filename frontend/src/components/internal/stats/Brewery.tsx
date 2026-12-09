import type React from 'react'
import { useEffect, useState } from 'react'

import type {
  BreweryStatsSortingOrder,
  GetBreweryStatsIf,
  OneBreweryStats,
} from '../../types/stats/types'

import BreweryAllAtOnce from './BreweryAllAtOnce'
import BreweryInfiniteScroll from './BreweryInfiniteScroll'
import { searchParams } from './search-params'
import type { StatsFilterState } from './filter-types'
import type { SearchParameters } from '../../types/types'
import type { LinkComponent } from '../../common/link'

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
  const isAllAtOnce =
    props.breweryId !== undefined ||
    props.locationId !== undefined ||
    props.styleId !== undefined

  const { search } = props
  const parsedSearchParams = searchParams({
    nameProperty: 'brewery_name',
    search,
    minTime: props.getBreweryStatsIf.minTime,
    maxTime: props.getBreweryStatsIf.maxTime,
    getUseDebounce: props.getBreweryStatsIf.getUseDebounce,
    sortingOrderParser: sortingOrderOrDefault,
    setState: (state) => props.setState({ ...state }),
  })
  const [loadedBreweries, setLoadedBreweries] = useState<
    OneBreweryStats[] | undefined
  >(undefined)

  useEffect(() => {
    setLoadedBreweries(undefined)
  }, [parsedSearchParams.changeDetectionString])

  const filterState: StatsFilterState = {
    filters: parsedSearchParams.filters,
    isOpen: parsedSearchParams.statsParams.isFiltersOpen,
    setIsOpen: parsedSearchParams.setIsFiltersOpen,
  }

  return (
    <>
      {isAllAtOnce && (
        <BreweryAllAtOnce
          linkComponent={props.linkComponent}
          getBreweryStatsIf={props.getBreweryStatsIf}
          filterState={filterState}
          isFilterChangePending={parsedSearchParams.isFilterChangePending}
          loadedBreweries={loadedBreweries}
          setLoadedBreweries={setLoadedBreweries}
          setSortingOrder={parsedSearchParams.changeSortingOrder}
          statsParams={parsedSearchParams.statsParams}
          breweryId={props.breweryId}
          locationId={props.locationId}
          styleId={props.styleId}
        />
      )}
      {!isAllAtOnce && (
        <BreweryInfiniteScroll
          linkComponent={props.linkComponent}
          getBreweryStatsIf={props.getBreweryStatsIf}
          filterState={filterState}
          isFilterChangePending={parsedSearchParams.isFilterChangePending}
          resetKey={parsedSearchParams.changeDetectionString}
          loadedBreweries={loadedBreweries}
          setLoadedBreweries={setLoadedBreweries}
          setSortingOrder={parsedSearchParams.changeSortingOrder}
          statsParams={parsedSearchParams.statsParams}
        />
      )}
    </>
  )
}

export default Brewery
