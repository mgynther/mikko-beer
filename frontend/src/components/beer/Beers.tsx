import type { NavigateIf } from '../types/types'
import type React from 'react'
import { useEffect, useState } from 'react'

import type { Beer, ListBeersIf, SearchBeerIf } from '../types/beer/types'
import type { SearchFieldIf } from '../types/search/types'

import Links from '../internal/common/Links'
import { breweryLinkItems, styleLinkItems } from '../internal/link-items'

import BeerLink from '../internal/beer/BeerLink'
import SearchBeerWithNavi from '../internal/beer/SearchBeerWithNavi'
import { useLoadMore } from '../internal/common/use-load-more'
import LoadingFailed from '../internal/common/LoadingFailed'

import './Beers.css'
import type { LinkComponent } from '../common/link'

const pageSize = 20

interface Props {
  linkComponent: LinkComponent
  listBeersIf: ListBeersIf
  navigateIf: NavigateIf
  searchBeerIf: SearchBeerIf
  searchFieldIf: SearchFieldIf
}

function Beers(props: Props): React.JSX.Element {
  const [loadedBeers, setLoadedBeers] = useState<Beer[] | undefined>(undefined)
  const { beerList, list, isLoading, isUninitialized } =
    props.listBeersIf.useList()

  const beerArray = beerList?.beers === undefined ? [] : [...beerList.beers]
  const hasMore = beerArray.length > 0 || isUninitialized

  const { checkLoad, retry } = useLoadMore({
    hasMore,
    isLoading,
    items: loadedBeers,
    resetKey: undefined,
    loadPage: async (skip: number) =>
      (await list({ skip, size: pageSize })).beers,
    setItems: setLoadedBeers,
  })

  // Observing the end of the content reports whether it is in view, so
  // subscribing again once a page has arrived is what loads the next one
  // while the list is still shorter than the window.
  useEffect(
    () => props.listBeersIf.infiniteScroll(checkLoad),
    [checkLoad, loadedBeers, isLoading, hasMore],
  )

  return (
    <div>
      <h3>Beers</h3>
      <SearchBeerWithNavi
        navigateIf={props.navigateIf}
        searchBeerIf={props.searchBeerIf}
      />
      {isLoading && <div>Loading...</div>}
      <div className='BeerHeading'>
        <div className='BeerName'>Name</div>
        <div className='BeerBreweries'>Breweries</div>
        <div className='BeerStyles'>Styles</div>
      </div>
      <div>
        {(loadedBeers ?? []).map((beer: Beer) => (
          <div className='BeerRow RowLike' key={beer.id}>
            <div className='BeerName'>
              <BeerLink linkComponent={props.linkComponent} beer={beer} />
            </div>
            <div className='BeerBreweries'>
              <Links
                linkComponent={props.linkComponent}
                items={breweryLinkItems(beer.breweries)}
              />
            </div>
            <div className='BeerStyles'>
              <Links
                linkComponent={props.linkComponent}
                items={styleLinkItems(beer.styles)}
              />
            </div>
          </div>
        ))}
      </div>
      <LoadingFailed retry={retry} />
    </div>
  )
}

export default Beers
