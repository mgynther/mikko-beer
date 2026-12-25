import type React from 'react'
import { useState } from 'react'

import type { Brewery, SearchBreweryIf } from '../../types/brewery/types'

import Button from '../common/Button'
import { nameWithFlag } from '../common/name-with-flag'

import SearchBrewery from './SearchBrewery'

import '../common/SelectedItem.css'

export interface Props {
  searchBreweryIf: SearchBreweryIf
  initialParents: Brewery[]
  select: (parents: string[]) => void
}

function BreweryParents(props: Props): React.JSX.Element {
  const [parents, doSetParents] = useState<Brewery[]>(props.initialParents)

  function setParents(parents: Brewery[]): void {
    props.select(parents.map((parent) => parent.id))
    doSetParents(parents)
  }

  return (
    <div>
      <h6>Parents</h6>
      <SearchBrewery
        searchBreweryIf={props.searchBreweryIf}
        select={(brewery: Brewery) => {
          setParents([...parents, brewery])
        }}
      />
      <div>
        {parents.map((parent, index) => (
          <div key={parent.id} className='SelectedItem'>
            <div>{nameWithFlag(parent.name, parent.country)}</div>
            <Button
              onClick={() => {
                const newParents = [...parents]
                newParents.splice(index, 1)
                setParents(newParents)
              }}
              text='Remove'
            />
          </div>
        ))}
      </div>
    </div>
  )
}

export default BreweryParents
