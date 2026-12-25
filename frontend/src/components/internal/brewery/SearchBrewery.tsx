import type React from 'react'
import { useEffect, useState } from 'react'

import type { Brewery, SearchBreweryIf } from '../../types/brewery/types'

import SearchBox from '../common/SearchBox'
import { nameWithFlag } from '../common/name-with-flag'
import { createErrorLogger } from '../error-logger'

export interface Props {
  searchBreweryIf: SearchBreweryIf
  select: (brewery: Brewery) => void
}

function SearchBrewery(props: Props): React.JSX.Element {
  const { search, isLoading } = props.searchBreweryIf.useSearch()
  const [filter, setFilter] = useState('')
  const [debouncedFilter] =
    props.searchBreweryIf.searchFieldIf.useDebounce(filter)
  const [results, setResults] = useState<Brewery[]>([])

  async function doSearch(filter: string): Promise<void> {
    const results = await search(filter)
    setResults(results)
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
    <>
      <SearchBox
        currentFilter={filter}
        currentOptions={results}
        customSort={undefined}
        formatter={(brewery: Brewery) =>
          nameWithFlag(brewery.name, brewery.country)
        }
        isLoading={isLoading}
        searchFieldIf={props.searchBreweryIf.searchFieldIf}
        setFilter={(filter: string) => {
          setFilter(filter)
        }}
        select={(brewery: Brewery) => {
          props.select(brewery)
        }}
        title={'Search brewery'}
      />
    </>
  )
}

export default SearchBrewery
