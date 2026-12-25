import type React from 'react'

import type { LinkComponent } from '../../common/link'

export interface LinkItem {
  to: string
  sortName: string
  text: string
}

interface Props {
  items: LinkItem[]
  linkComponent: LinkComponent
}

export function Links(props: Props): React.JSX.Element {
  const Link = props.linkComponent
  return (
    <>
      {[...props.items]
        .sort((a, b) => a.sortName.localeCompare(b.sortName))
        .map((item, index) => (
          <span key={item.to}>
            <Link to={item.to} text={item.text} />
            {index < props.items.length - 1 ? ', ' : ''}
          </span>
        ))}
    </>
  )
}

export default Links
