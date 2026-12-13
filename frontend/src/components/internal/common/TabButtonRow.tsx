import type React from 'react'

import TabButton from './TabButton'

import './TabButtonRow.css'

interface Props<T extends string> {
  tabs: Array<{ value: T; title: string }>
  selected: T
  select: (value: T) => void
}

function TabButtonRow<T extends string>(props: Props<T>): React.JSX.Element {
  return (
    <div className='TabButtonRow'>
      {props.tabs.map((tab) => (
        <TabButton
          key={tab.value}
          isCompact={false}
          isSelected={props.selected === tab.value}
          isUpperCase={true}
          onClick={() => {
            if (props.selected !== tab.value) {
              props.select(tab.value)
            }
          }}
          title={tab.title}
        />
      ))}
    </div>
  )
}

export default TabButtonRow
