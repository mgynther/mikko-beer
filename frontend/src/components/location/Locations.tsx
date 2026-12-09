import type { NavigateIf } from '../types/types'
import type React from 'react'
import { useEffect, useState } from 'react'

import type {
  Location,
  ListLocationsIf,
  SearchLocationIf,
} from '../types/location/types'

import LoadingIndicator from '../internal/common/LoadingIndicator'

import { useLoadMore } from '../internal/common/use-load-more'
import LoadingFailed from '../internal/common/LoadingFailed'
import LocationLink from '../internal/location/LocationLink'
import SearchLocationWithNavi from '../internal/location/SearchLocationWithNavi'
import type { LinkComponent } from '../common/link'

const pageSize = 20

export interface Props {
  linkComponent: LinkComponent
  listLocationsIf: ListLocationsIf
  navigateIf: NavigateIf
  searchLocationIf: SearchLocationIf
}

function Locations(props: Props): React.JSX.Element {
  const [loadedLocations, setLoadedLocations] = useState<
    Location[] | undefined
  >(undefined)
  const { locationList, list, isLoading, isUninitialized } =
    props.listLocationsIf.useList()

  const locationArray =
    locationList?.locations === undefined ? [] : [...locationList.locations]

  const hasMore = locationArray.length > 0 || isUninitialized

  const { checkLoad, retry } = useLoadMore({
    hasMore,
    isLoading,
    items: loadedLocations,
    resetKey: undefined,
    loadPage: async (skip: number) =>
      (await list({ skip, size: pageSize })).locations,
    setItems: setLoadedLocations,
  })

  // Observing the end of the content reports whether it is in view, so
  // subscribing again once a page has arrived is what loads the next one
  // while the list is still shorter than the window.
  useEffect(
    () => props.listLocationsIf.infiniteScroll(checkLoad),
    [checkLoad, loadedLocations, isLoading, hasMore],
  )

  return (
    <div>
      <h3>Locations</h3>
      <SearchLocationWithNavi
        navigateIf={props.navigateIf}
        searchLocationIf={props.searchLocationIf}
      />
      <ul>
        {(loadedLocations ?? []).map((location: Location) => (
          <li key={location.id}>
            <LocationLink
              linkComponent={props.linkComponent}
              location={location}
            />
          </li>
        ))}
      </ul>
      <LoadingFailed retry={retry} />
      <LoadingIndicator isLoading={isLoading} />
    </div>
  )
}

export default Locations
