import type React from 'react'

import { Links } from '../common/Links'
import type { LinkComponent } from '../../common/link'

import type { Brewery } from '../../types/brewery/types'

interface Props {
  breweries: Brewery[]
  linkComponent: LinkComponent
}

export function breweryLinkFormatter(id: string): string {
  return `/breweries/${id}`
}

export function BreweryLinks(props: Props): React.JSX.Element {
  return (
    <Links
      items={props.breweries}
      linkComponent={props.linkComponent}
      linkFormatter={breweryLinkFormatter}
    />
  )
}

export default BreweryLinks
