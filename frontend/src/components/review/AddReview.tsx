import type React from 'react'
import { useState } from 'react'

import type { CreateReviewIf } from '../types/review/types'
import type { NavigateIf } from '../types/types'

import CreateReview, {
  type NewReviewDraft,
} from '../internal/review/CreateReview'

function emptyDraft(currentDate: Date): NewReviewDraft {
  return {
    additionalInfo: '',
    beer: undefined,
    container: undefined,
    location: undefined,
    rating: 7,
    smell: '',
    storageId: undefined,
    taste: '',
    time: currentDate,
  }
}

interface Props {
  createReviewIf: CreateReviewIf
  navigateIf: NavigateIf
}

function AddReview(props: Props): React.JSX.Element {
  const [currentDate] = useState<Date>(props.createReviewIf.getCurrentDate())
  return (
    <div>
      <h3>Add review</h3>
      <CreateReview
        createReviewIf={props.createReviewIf}
        initialDraft={emptyDraft(currentDate)}
        navigateIf={props.navigateIf}
      />
    </div>
  )
}

export default AddReview
