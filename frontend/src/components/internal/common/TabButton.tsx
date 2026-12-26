import type React from 'react'

import Button from './Button'

import './TabButton.css'

interface TabButtonProps {
  isCompact: boolean
  isUpperCase: boolean
  isSelected: boolean
  onClick: () => void
  title: string
}

function TabButton(props: TabButtonProps): React.JSX.Element {
  return (
    <Button
      className={[
        'TabButton',
        props.isSelected ? 'Selected' : '',
        props.isCompact ? 'Compact' : '',
        props.isUpperCase ? 'UpperCase' : '',
      ]
        .join(' ')
        .trim()}
      onClick={props.onClick}
      pressed={props.isSelected}
      text={props.title}
    />
  )
}

export default TabButton
