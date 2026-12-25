import { test } from '../../../test'
import { assertDeepEqual, assertEqual } from '../../../assert'
import { render } from '../../../render'

import Links from '../../../../src/components/internal/common/Links'
import type { LinkItem } from '../../../../src/components/internal/common/Links'
import { testLink } from '../../link'

const cantillon: LinkItem = {
  to: '/breweries/95b4f459-ea6c-49f3-829a-f5ed6688def6',
  sortName: 'Cantillon',
  text: 'Cantillon',
}

// Shown by its full name, which sorts before Cantillon although the name it
// sorts by does not.
const lindemans: LinkItem = {
  to: '/breweries/1138ddd1-bb90-4fa9-984b-40266c33a626',
  sortName: 'Lindemans',
  text: 'Brouwerij Lindemans',
}

function linksOf(container: HTMLElement): Array<[string, string | null]> {
  return [...container.querySelectorAll('a')].map((link) => [
    link.textContent,
    link.getAttribute('href'),
  ])
}

test('links each item to its target with its text', () => {
  const { container } = render(
    <Links linkComponent={testLink} items={[cantillon]} />,
  )
  assertDeepEqual(linksOf(container), [[cantillon.text, cantillon.to]])
})

test('sorts the links by sort name rather than by text', () => {
  const { container } = render(
    <Links linkComponent={testLink} items={[lindemans, cantillon]} />,
  )
  assertDeepEqual(linksOf(container), [
    [cantillon.text, cantillon.to],
    [lindemans.text, lindemans.to],
  ])
})

test('separates the links with commas', () => {
  const { container } = render(
    <Links linkComponent={testLink} items={[lindemans, cantillon]} />,
  )
  assertEqual(container.textContent, 'Cantillon, Brouwerij Lindemans')
})

test('renders nothing for no items', () => {
  const { container } = render(<Links linkComponent={testLink} items={[]} />)
  assertEqual(container.textContent, '')
})
