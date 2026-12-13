import type React from 'react'
import { useEffect, useState } from 'react'

import type {
  GetAnnualContainerStatsIf,
  OneAnnualContainerStats,
} from '../../types/stats/types'

import { useLoadMore } from '../common/use-load-more'
import LoadingFailed from '../common/LoadingFailed'

import AnnualContainerStatsTable from './AnnualContainerStatsTable'

const pageSize = 30

interface Props {
  getAnnualContainerStatsIf: GetAnnualContainerStatsIf
  breweryId: string | undefined
  locationId: string | undefined
  styleId: string | undefined
}

function AnnualContainer(props: Props): React.JSX.Element {
  const { breweryId, locationId, styleId } = props
  const [loadedAnnualContainers, setLoadedAnnualContainers] = useState<
    OneAnnualContainerStats[] | undefined
  >(undefined)

  // Another brewery, location or style is another list, and the component
  // stays mounted for it.
  const resetKey = JSON.stringify([breweryId, locationId, styleId])

  useEffect(() => {
    setLoadedAnnualContainers(undefined)
  }, [resetKey])

  const { query, stats, isLoading } = props.getAnnualContainerStatsIf.useStats()

  const lastPageArray =
    stats?.annualContainer === undefined ? [] : [...stats.annualContainer]
  const hasMore =
    lastPageArray.length > 0 || loadedAnnualContainers === undefined

  const { checkLoad, retry } = useLoadMore({
    hasMore,
    isLoading,
    items: loadedAnnualContainers,
    resetKey,
    loadPage: async (skip: number) =>
      (
        await query({
          breweryId,
          locationId,
          styleId,
          pagination: { skip, size: pageSize },
        })
      ).annualContainer,
    setItems: setLoadedAnnualContainers,
  })

  // Observing the end of the content reports whether it is in view, so
  // subscribing again once a page has arrived is what loads the next one
  // while the list is still shorter than the window.
  useEffect(
    () => props.getAnnualContainerStatsIf.infiniteScroll(checkLoad),
    [checkLoad, loadedAnnualContainers, isLoading, hasMore],
  )

  return (
    <>
      <AnnualContainerStatsTable
        annualContainers={loadedAnnualContainers ?? []}
        isLoading={loadedAnnualContainers === undefined && retry === undefined}
      />
      <LoadingFailed retry={retry} />
    </>
  )
}

export default AnnualContainer
