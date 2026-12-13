import { test } from '../test'
import { assertCallCount, assertCalledWith } from '../assert'
import { mockFunction } from '../mock'
import { render } from '../render'

import { createSetSearch } from '../../src/routing/set-search'
import type { NavigationFunc } from '../../src/routing/navigate'
import type { UseUrlSearchParams } from '../../src/routing/url-params'
import { setupUser } from '../user-event'

interface HelperProps {
  navigate: NavigationFunc
  pathname: string
  urlTab?: string | undefined
}

function Helper(props: HelperProps): React.JSX.Element {
  const useUrlSearchParams: UseUrlSearchParams = () => ({
    get: (name: string): string | undefined =>
      name === 'tab' ? props.urlTab : undefined,
  })
  const setSearch = createSetSearch(
    props.pathname,
    {
      useNavigate: () => props.navigate,
    },
    useUrlSearchParams,
  )
  function reviewListClickHandler(): void {
    void setSearch.reviewList({
      'review-list-property': 'value',
      'another-review-list-property': 'another-value',
    })
  }
  function statsClickHandler(): void {
    void setSearch.stats('annual', {
      'stats-property': 'value',
      'another-stats-property': 'another-value',
    })
  }
  function tabClickHandler(): void {
    setSearch.tab('stats')
  }
  return (
    <div>
      <button type='button' onClick={tabClickHandler}>
        Test tab
      </button>
      <button type='button' onClick={reviewListClickHandler}>
        Test review list
      </button>
      <button type='button' onClick={statsClickHandler}>
        Test stats
      </button>
    </div>
  )
}

const reviewListSearch =
  'review-list-property=value&another-review-list-property=another-value'
const statsSearch =
  'stats=annual&stats-property=value&another-stats-property=another-value'

test('set review list search', async () => {
  const user = setupUser()
  const navigate = mockFunction<
    [url: string, options?: { replace: boolean } | undefined],
    Promise<void>
  >(async () => undefined)
  const { getByRole } = render(<Helper navigate={navigate} pathname='/' />)
  const button = getByRole('button', { name: 'Test review list' })
  await user.click(button)
  assertCalledWith(navigate, [
    `?${reviewListSearch}`,
    {
      replace: true,
    },
  ])
})

test('set stats search', async () => {
  const user = setupUser()
  const navigate = mockFunction<
    [url: string, options?: { replace: boolean } | undefined],
    Promise<void>
  >(async () => undefined)
  const { getByRole } = render(<Helper navigate={navigate} pathname='/' />)
  const button = getByRole('button', { name: 'Test stats' })
  await user.click(button)
  assertCalledWith(navigate, [`?${statsSearch}`, { replace: true }])
})

test('set review list and stats search', async () => {
  const user = setupUser()
  const navigate = mockFunction<
    [url: string, options?: { replace: boolean } | undefined],
    Promise<void>
  >(async () => undefined)
  const { getByRole } = render(<Helper navigate={navigate} pathname='/' />)

  const reviewListButton = getByRole('button', { name: 'Test review list' })
  await user.click(reviewListButton)

  const statsButton = getByRole('button', { name: 'Test stats' })
  await user.click(statsButton)
  assertCalledWith(navigate, [
    `?${statsSearch}&${reviewListSearch}`,
    {
      replace: true,
    },
  ])
})

test('clear stored search on pathname change', async () => {
  const user = setupUser()
  const navigate = mockFunction<
    [url: string, options?: { replace: boolean } | undefined],
    Promise<void>
  >(async () => undefined)
  const { getByRole, rerender } = render(
    <Helper navigate={navigate} pathname='/' />,
  )

  const reviewListButton = getByRole('button', { name: 'Test review list' })
  await user.click(reviewListButton)

  rerender(<Helper navigate={navigate} pathname='/reviews' />)

  const statsButton = getByRole('button', { name: 'Test stats' })
  await user.click(statsButton)
  assertCalledWith(navigate, [`?${statsSearch}`, { replace: true }])
})

test('set tab search', async () => {
  const user = setupUser()
  const navigate = mockFunction<
    [url: string, options?: { replace: boolean } | undefined],
    Promise<void>
  >(async () => undefined)
  const { getByRole } = render(<Helper navigate={navigate} pathname='/' />)
  await user.click(getByRole('button', { name: 'Test tab' }))
  assertCalledWith(navigate, ['?tab=stats', { replace: true }])
})

test('set tab and stats search', async () => {
  const user = setupUser()
  const navigate = mockFunction<
    [url: string, options?: { replace: boolean } | undefined],
    Promise<void>
  >(async () => undefined)
  const { getByRole } = render(<Helper navigate={navigate} pathname='/' />)
  await user.click(getByRole('button', { name: 'Test tab' }))
  await user.click(getByRole('button', { name: 'Test stats' }))
  assertCalledWith(navigate, [`?tab=stats&${statsSearch}`, { replace: true }])
})

test('keep the tab in the url when setting stats search', async () => {
  // A reload: the url shows a tab that nothing has stored since.
  const user = setupUser()
  const navigate = mockFunction<
    [url: string, options?: { replace: boolean } | undefined],
    Promise<void>
  >(async () => undefined)
  const { getByRole } = render(
    <Helper navigate={navigate} pathname='/' urlTab='create' />,
  )
  await user.click(getByRole('button', { name: 'Test stats' }))
  assertCalledWith(navigate, [`?tab=create&${statsSearch}`, { replace: true }])
})

test('replace the tab in the url with the tab set', async () => {
  const user = setupUser()
  const navigate = mockFunction<
    [url: string, options?: { replace: boolean } | undefined],
    Promise<void>
  >(async () => undefined)
  const { getByRole } = render(
    <Helper navigate={navigate} pathname='/' urlTab='create' />,
  )
  await user.click(getByRole('button', { name: 'Test tab' }))
  assertCalledWith(navigate, ['?tab=stats', { replace: true }])
})

test('do not navigate for the tab in the url alone', async () => {
  const user = setupUser()
  const navigate = mockFunction<
    [url: string, options?: { replace: boolean } | undefined],
    Promise<void>
  >(async () => undefined)
  const { getByRole, rerender } = render(
    <Helper navigate={navigate} pathname='/' urlTab='create' />,
  )
  rerender(<Helper navigate={navigate} pathname='/storage' urlTab='create' />)
  await user.click(getByRole('button', { name: 'Test stats' }))
  // The one navigation is the stats search.
  assertCallCount(navigate, 1)
})

test('clear stored tab on pathname change', async () => {
  const user = setupUser()
  const navigate = mockFunction<
    [url: string, options?: { replace: boolean } | undefined],
    Promise<void>
  >(async () => undefined)
  const { getByRole, rerender } = render(
    <Helper navigate={navigate} pathname='/storage' />,
  )
  await user.click(getByRole('button', { name: 'Test tab' }))

  rerender(<Helper navigate={navigate} pathname='/stats' />)

  await user.click(getByRole('button', { name: 'Test stats' }))
  assertCalledWith(navigate, [`?${statsSearch}`, { replace: true }])
})
