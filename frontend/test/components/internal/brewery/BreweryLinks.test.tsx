import { test } from '../../../test'
import { render } from '../../../render'

import BreweryLinks from '../../../../src/components/internal/brewery/BreweryLinks'
import { testLink } from '../../link'

test('renders brewery links', () => {
  const { getByRole } = render(
    <BreweryLinks
      linkComponent={testLink}
      breweries={[
        {
          id: 'b2caed2c-4751-4475-9bdd-a1b75ca9a021',
          name: '1',
          country: undefined,
        },
        {
          id: '17d61d07-3cb8-404d-a3a1-1f4f947dc158',
          name: '2',
          country: undefined,
        },
      ]}
    />,
  )
  getByRole('link', { name: '1' })
  getByRole('link', { name: '2' })
})
