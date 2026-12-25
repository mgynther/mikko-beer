import type React from 'react'
import { useEffect, useState } from 'react'

import type { Beer, BeerWithIds, SearchBeerIf } from '../../types/beer/types'

import SearchBox from '../common/SearchBox'
import { joinBreweryNamesWithFlags } from '../brewery/brewery-names-with-flags'

import './SelectBeer.css'
import { createErrorLogger } from '../error-logger'

export interface Props {
  searchBeerIf: SearchBeerIf
  select: (beer: BeerWithIds) => void
}

function SearchBeer(props: Props): React.JSX.Element {
  const { search, isLoading } = props.searchBeerIf.useSearch()
  const [filter, setFilter] = useState('')
  const [debouncedFilter] = props.searchBeerIf.searchFieldIf.useDebounce(filter)
  const [results, setResults] = useState<Beer[]>([])

  async function doSearch(filter: string): Promise<void> {
    const result = await search(filter)
    setResults(result)
  }

  useEffect(() => {
    if (debouncedFilter === '') {
      setResults([])
      return
    }
    doSearch(debouncedFilter).catch(
      createErrorLogger('doSearch failed', console.error),
    )
  }, [debouncedFilter])

  return (
    <div>
      <SearchBox
        currentFilter={filter}
        currentOptions={results}
        customSort={undefined}
        formatter={(beer: Beer) => {
          return `${beer.name} (${joinBreweryNamesWithFlags(beer.breweries)})`
        }}
        isLoading={isLoading}
        searchFieldIf={props.searchBeerIf.searchFieldIf}
        setFilter={(filter: string) => {
          setFilter(filter)
        }}
        select={(beer: Beer) => {
          props.select({
            id: beer.id,
            name: beer.name,
            breweries: beer.breweries.map((b) => b.id),
            styles: beer.styles.map((s) => s.id),
          })
        }}
        title={'Search beer'}
      />
    </div>
  )
}

export default SearchBeer
