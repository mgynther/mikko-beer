import type React from 'react'
import { useState } from 'react'

import type { Brewery, CreateBreweryIf } from '../../types/brewery/types'

import Button from '../common/Button'
import LoadingIndicator from '../common/LoadingIndicator'

import BreweryEditor from './BreweryEditor'

import '../../common/FlexRow.css'
import { createErrorLogger } from '../error-logger'

export interface Props {
  createBreweryIf: CreateBreweryIf
  select: (brewery: Brewery) => void
}

function CreateBrewery(props: Props): React.JSX.Element {
  const [initialBrewery] = useState<Brewery>({
    id: 'newbrewery',
    name: '',
    country: undefined,
  })
  const [newBrewery, setNewBrewery] = useState<Brewery | undefined>(undefined)
  const { create, isLoading } = props.createBreweryIf.useCreate()

  async function doCreate(newBrewery: Brewery): Promise<void> {
    const result = await create({
      name: newBrewery.name,
      country: newBrewery.country,
      parents: [],
    })
    props.select(result)
  }

  return (
    <>
      <div className='FlexRow'>
        <BreweryEditor
          brewery={initialBrewery}
          placeholder='Create brewery'
          onChange={(brewery: Brewery | undefined) => {
            setNewBrewery(brewery)
          }}
        />
        <div>
          <Button
            disabled={newBrewery === undefined}
            onClick={
              newBrewery
                ? (): void => {
                    doCreate(newBrewery).catch(
                      createErrorLogger('doCreate failed', console.error),
                    )
                  }
                : undefined
            }
            text='Create'
          />
        </div>
      </div>
      {isLoading && <LoadingIndicator isLoading={isLoading} />}
    </>
  )
}

export default CreateBrewery
