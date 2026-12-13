import { test } from '../../../test'
import { assertCalledWith, assertIncludes } from '../../../assert'
import { mockFunction } from '../../../mock'
import { render } from '../../../render'
import { setupUser } from '../../../user-event'
import TabButtonRow from '../../../../src/components/internal/common/TabButtonRow'
import { dontCall } from '../../../dont-call'

type Mode = 'annual' | 'monthly'

const tabs: Array<{ value: Mode; title: string }> = [
  { value: 'annual', title: 'Annual' },
  { value: 'monthly', title: 'Monthly' },
]

test('renders a button for every tab', () => {
  const { getByRole } = render(
    <TabButtonRow tabs={tabs} selected='annual' select={dontCall} />,
  )
  getByRole('button', { name: 'Annual' })
  getByRole('button', { name: 'Monthly' })
})

test('renders the selected tab as selected', () => {
  const { getByRole } = render(
    <TabButtonRow tabs={tabs} selected='monthly' select={dontCall} />,
  )
  // TabButton marks the selected button with a class alone.
  assertIncludes(getByRole('button', { name: 'Monthly' }).className, 'Selected')
})

test('selects the tab clicked', async () => {
  const user = setupUser()
  const select = mockFunction<[value: Mode]>()
  const { getByRole } = render(
    <TabButtonRow tabs={tabs} selected='annual' select={select} />,
  )
  await user.click(getByRole('button', { name: 'Monthly' }))
  assertCalledWith(select, ['monthly'])
})

test('does not select the selected tab again', async () => {
  const user = setupUser()
  const { getByRole } = render(
    <TabButtonRow tabs={tabs} selected='annual' select={dontCall} />,
  )
  await user.click(getByRole('button', { name: 'Annual' }))
})
