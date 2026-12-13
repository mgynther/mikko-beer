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
  const selectedClass = props.isSelected ? 'Selected' : ''
  const compactClass = props.isCompact ? 'Compact' : ''
  const upperCaseClass = props.isUpperCase ? 'UpperCase' : ''
  const className =
    `TabButton ${selectedClass} ${compactClass} ${upperCaseClass}`.trim()
  return (
    <Button
      className={className}
      onClick={props.onClick}
      pressed={props.isSelected}
      text={props.title}
    />
  )
}

export default TabButton
