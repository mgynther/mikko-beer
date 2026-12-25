import type React from 'react'
import { useEffect, useState } from 'react'

import type {
  Brewery,
  BreweryWithParents,
  SearchBreweryIf,
  UpdateBreweryHookIf,
} from '../../types/brewery/types'

import EditActions from '../common/EditActions'

import BreweryEditor from './BreweryEditor'
import BreweryParents from './BreweryParents'
import { createErrorLogger } from '../error-logger'

interface Props {
  updateBreweryHookIf: UpdateBreweryHookIf
  searchBreweryIf: SearchBreweryIf
  initialBrewery: BreweryWithParents
  onCancel: () => void
  onSaved: () => void
}

function UpdateBrewery(props: Props): React.JSX.Element {
  // Undefined while the name or the country is not valid.
  const [brewery, setBrewery] = useState<Brewery | undefined>(
    props.initialBrewery,
  )
  const [parents, setParents] = useState<string[]>(
    props.initialBrewery.parents.map((parent) => parent.id),
  )
  const [isChanged, setIsChanged] = useState(false)
  const { update, hasError, isLoading, isSuccess } =
    props.updateBreweryHookIf.useUpdate()
  const onSaved = props.onSaved

  useEffect(() => {
    if (isSuccess) {
      onSaved()
    }
  }, [isSuccess, onSaved])

  async function doUpdate(brewery: Brewery): Promise<void> {
    await update({
      id: brewery.id,
      name: brewery.name,
      country: brewery.country,
      parents,
    })
  }
  return (
    <>
      <BreweryEditor
        brewery={props.initialBrewery}
        placeholder='New name'
        onChange={(brewery: Brewery | undefined) => {
          setBrewery(brewery)
          setIsChanged(true)
        }}
      />
      <BreweryParents
        initialParents={props.initialBrewery.parents}
        searchBreweryIf={props.searchBreweryIf}
        select={(parents: string[]) => {
          setParents(parents)
          setIsChanged(true)
        }}
      />
      {hasError && <div>Error saving. Please check parents and try again</div>}
      <EditActions
        isSaveDisabled={!isChanged || brewery === undefined}
        isSaving={isLoading}
        onCancel={() => {
          props.onCancel()
        }}
        onSave={
          isChanged && brewery !== undefined
            ? (): void => {
                doUpdate(brewery).catch(
                  createErrorLogger('doUpdate failed', console.error),
                )
              }
            : undefined
        }
      />
    </>
  )
}

export default UpdateBrewery
