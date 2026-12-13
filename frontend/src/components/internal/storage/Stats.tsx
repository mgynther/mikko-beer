import type React from 'react'
import type { StorageStatsIf } from '../../types/storage/types'
import TabButtonRow from '../common/TabButtonRow'
import AnnualStats from './AnnualStats'
import MonthlyStats from './MonthlyStats'

type Mode = 'annual' | 'monthly'

interface Props {
  statsIf: StorageStatsIf
}

interface ModeButton {
  value: Mode
  title: string
}

const buttons: ModeButton[] = [
  {
    value: 'annual',
    title: 'Annual',
  },
  {
    value: 'monthly',
    title: 'Monthly',
  },
]

function getStatsMode(stats: string | undefined): Mode {
  const defaultValue: Mode = 'annual'
  if (stats === undefined) {
    return defaultValue
  }
  switch (stats) {
    case 'annual':
      return 'annual'
    case 'monthly':
      return 'monthly'
  }
  return defaultValue
}

function Stats(props: Props): React.JSX.Element | null {
  const search = props.statsIf.useUrlSearchParams()
  const stats = search.get('stats') ?? undefined
  const mode = getStatsMode(stats)

  function setMode(newMode: Mode): void {
    props.statsIf.setSearch(newMode, {})
  }

  return (
    <div>
      <h4>Statistics</h4>
      <TabButtonRow tabs={buttons} selected={mode} select={setMode} />
      {mode === 'annual' && (
        <AnnualStats annualStatsIf={props.statsIf.annual} />
      )}
      {mode === 'monthly' && (
        <MonthlyStats monthlyStatsIf={props.statsIf.monthly} />
      )}
    </div>
  )
}

export default Stats
