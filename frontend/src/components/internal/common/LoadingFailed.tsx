import type React from 'react'

import Button from './Button'

interface Props {
  retry: (() => void) | undefined
}

const loadingFailedText = 'Loading failed'
export const retryText = 'Retry'

function LoadingFailed(props: Props): React.JSX.Element | null {
  if (props.retry === undefined) return null
  return (
    <div>
      <div>{loadingFailedText}</div>
      <Button onClick={props.retry} text={retryText} />
    </div>
  )
}

export default LoadingFailed
