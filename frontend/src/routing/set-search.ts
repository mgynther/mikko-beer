import React, { useEffect } from 'react'
import type { NavigateIf } from './navigate'
import type { UseUrlSearchParams } from './url-params'
import { createErrorLogger } from './error-logger'

type ReviewList = (state: Record<string, string>) => void
type Stats = (mode: string, state: Record<string, string>) => void
type Tab = (tab: string) => void

interface Result {
  reviewList: ReviewList
  stats: Stats
  tab: Tab
}

function formatRecord(record: Record<string, string>): string[] {
  return Object.keys(record).map((key) => `${key}=${record[key]}`)
}

export function createSetSearch(
  pathname: string,
  navigateIf: NavigateIf,
  useUrlSearchParams: UseUrlSearchParams,
): Result {
  const navigate = navigateIf.useNavigate()
  const urlTab = useUrlSearchParams().get('tab') ?? ''
  const [storedTab, setStoredTab] = React.useState('')
  const [storedStatsMode, setStoredStatsMode] = React.useState('')
  const [storedStatsState, setStoredStatsState] = React.useState<
    Record<string, string>
  >({})
  const [storedReviewListState, setStoredReviewListState] = React.useState<
    Record<string, string>
  >({})

  function getStatsSearch(): string[] {
    if (storedStatsMode === '') {
      return []
    }
    const stateParts = formatRecord(storedStatsState)
    const baseSearch = `stats=${storedStatsMode}`
    return [baseSearch, ...stateParts]
  }

  // The tab is the one part of the search that a page keeps beside another
  // part: a stats mode changed after a reload has to keep the tab the url
  // already shows, although nothing has stored it since the page loaded.
  function getTabSearch(): string[] {
    const tab = storedTab === '' ? urlTab : storedTab
    if (tab === '') {
      return []
    }
    return [`tab=${tab}`]
  }

  async function doNavigate(): Promise<void> {
    const statsSearch = getStatsSearch()
    const reviewListSearch = formatRecord(storedReviewListState)
    const storedParts = [...statsSearch, ...reviewListSearch]
    // Nothing stored since the page changed: the url already says it all.
    if (storedTab === '' && storedParts.length === 0) {
      return
    }
    const search = [...getTabSearch(), ...storedParts].join('&')
    await navigate(`?${search}`, { replace: true })
  }

  useEffect(() => {
    setStoredTab('')
    setStoredReviewListState({})
    setStoredStatsMode('')
    setStoredStatsState({})
  }, [pathname])

  useEffect(() => {
    doNavigate().catch(createErrorLogger('doNavigate failed', console.error))
  }, [
    JSON.stringify(storedReviewListState),
    storedStatsMode,
    JSON.stringify(storedStatsState),
    storedTab,
  ])

  return {
    reviewList: (state: Record<string, string>): void => {
      setStoredReviewListState(state)
    },
    stats: (mode: string, state: Record<string, string>): void => {
      setStoredStatsMode(mode)
      setStoredStatsState(state)
    },
    tab: (tab: string): void => {
      setStoredTab(tab)
    },
  }
}
