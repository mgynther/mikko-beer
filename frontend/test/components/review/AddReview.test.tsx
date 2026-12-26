import { test } from '../../test'
import { assertEqual } from '../../assert'
import { render } from '../../render'
import AddReview from '../../../src/components/review/AddReview'
import { dontCall } from '../../dont-call'
import { buildCreateReviewIf } from '../types/review/builders'

test('starts a review of any beer at the current time', () => {
  const { getByDisplayValue, getByPlaceholderText, getByRole, queryByRole } =
    render(
      <AddReview
        createReviewIf={buildCreateReviewIf({
          getCurrentDate: () => new Date('2022-04-01T12:00:00.000Z'),
        })}
        navigateIf={{
          useNavigate: () => dontCall,
        }}
      />,
    )
  getByRole('heading', { name: 'Add review' })
  // A selected beer or container would have a button to change it.
  assertEqual(queryByRole('button', { name: 'Change' }), null)
  getByDisplayValue('2022-04-02T02:00')
  assertEqual(getByPlaceholderText('Additional info').getAttribute('value'), '')
})
