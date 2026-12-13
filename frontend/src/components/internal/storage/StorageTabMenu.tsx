import type React from 'react'

import TabButton from '../common/TabButton'
import type { StorageTab } from './storage-tab'

import './StorageTabMenu.css'

interface Props {
  tabs: StorageTab[]
  selected: StorageTab
  select: (tab: StorageTab) => void
}

const titles: Record<StorageTab, string> = {
  beers: 'Storage beers',
  stats: 'Stats',
  create: 'Create',
}

function StorageTabMenu(props: Props): React.JSX.Element {
  return (
    <div className='StorageTabMenu'>
      {props.tabs.map((tab) => (
        <TabButton
          key={tab}
          isCompact={false}
          isSelected={props.selected === tab}
          isUpperCase={true}
          onClick={() => {
            props.select(tab)
          }}
          title={titles[tab]}
        />
      ))}
    </div>
  )
}

export default StorageTabMenu
