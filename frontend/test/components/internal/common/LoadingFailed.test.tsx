import { test } from '../../../test'
import { assertCalled, assertDeepEqual } from '../../../assert'
import { mockFunction } from '../../../mock'
import { render } from '../../../render'
import { setupUser } from '../../../user-event'
import LoadingFailed from '../../../../src/components/internal/common/LoadingFailed'

test('retries when the button is clicked', async () => {
  const user = setupUser()
  const retry = mockFunction<[]>()
  const { getByRole, getByText } = render(<LoadingFailed retry={retry} />)
  getByText('Loading failed')
  await user.click(getByRole('button', { name: 'Retry' }))
  assertCalled(retry)
})

test('renders nothing when there is nothing to retry', () => {
  const { container } = render(<LoadingFailed retry={undefined} />)
  assertDeepEqual(container.innerHTML, '')
})
