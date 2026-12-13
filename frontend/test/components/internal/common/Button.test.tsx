import { test } from '../../../test'
import { assertCallCount, assertCalled, assertEqual } from '../../../assert'
import { mockFunction } from '../../../mock'
import { render } from '../../../render'
import { setupUser } from '../../../user-event'

import Button from '../../../../src/components/internal/common/Button'

test('handles click', async () => {
  const user = setupUser()
  const clickCb = mockFunction<[]>()
  const { getByRole } = render(
    <Button disabled={false} onClick={clickCb} text='Click me' />,
  )
  const button = getByRole('button', { name: 'Click me' })
  await user.click(button)
  assertCalled(clickCb)
})

test('does not handle click when disabled', async () => {
  const user = setupUser()
  const clickCb = mockFunction<[]>()
  const { getByRole } = render(
    <Button disabled={true} onClick={clickCb} text='Click me' />,
  )
  const button = getByRole('button', { name: 'Click me' })
  await user.click(button)
  assertCallCount(clickCb, 0)
  assertEqual(button.hasAttribute('disabled'), true)
})

test('does not enable button when onClick is missing', async () => {
  const { getByRole } = render(
    <Button disabled={false} onClick={undefined} text='Click me' />,
  )
  const button = getByRole('button', { name: 'Click me' })
  assertEqual(button.hasAttribute('disabled'), true)
})

test('renders a pressed toggle', () => {
  const { getByRole } = render(
    <Button onClick={mockFunction<[]>()} pressed={true} text='Click me' />,
  )
  getByRole('button', { name: 'Click me', pressed: true })
})

test('renders a toggle that is not pressed', () => {
  const { getByRole } = render(
    <Button onClick={mockFunction<[]>()} pressed={false} text='Click me' />,
  )
  getByRole('button', { name: 'Click me', pressed: false })
})

test('renders no toggle without a pressed state', () => {
  const { getByRole, queryByRole } = render(
    <Button onClick={mockFunction<[]>()} text='Click me' />,
  )
  getByRole('button', { name: 'Click me' })
  assertEqual(queryByRole('button', { name: 'Click me', pressed: false }), null)
})
