import type React from 'react'
import { useState } from 'react'

import type {
  UpdateReviewIf,
  JoinedReview,
  ReviewRequest,
} from '../../types/review/types'

import EditActions from '../common/EditActions'

import ReviewEditor, { type ReviewDraft } from './ReviewEditor'
import { createErrorLogger } from '../error-logger'

interface Props {
  updateReviewIf: UpdateReviewIf
  initialReview: {
    joined: JoinedReview
    review: ReviewRequest
  }
  onCancel: () => void
  onSaved: () => void
}

function toDraft(joined: JoinedReview, review: ReviewRequest): ReviewDraft {
  return {
    additionalInfo: review.additionalInfo,
    beer: { id: joined.beerId, name: joined.beerName },
    container: joined.container,
    location: joined.location,
    rating: review.rating,
    smell: review.smell,
    taste: review.taste,
    time: new Date(review.time),
  }
}

function UpdateReview(props: Props): React.JSX.Element {
  const [newReview, setNewReview] = useState<ReviewRequest | undefined>(
    undefined,
  )
  const { update, isLoading } = props.updateReviewIf.useUpdate()
  async function doUpdate(newReview: ReviewRequest): Promise<void> {
    await update({
      ...newReview,
      id: props.initialReview.joined.id,
    })
    props.onSaved()
  }
  return (
    <>
      <ReviewEditor
        searchLocationIf={props.updateReviewIf.searchLocationIf}
        selectBeerIf={props.updateReviewIf.selectBeerIf}
        reviewContainerIf={props.updateReviewIf.reviewContainerIf}
        initialDraft={toDraft(
          props.initialReview.joined,
          props.initialReview.review,
        )}
        isBeerFixed={false}
        onChange={(review: ReviewRequest | undefined) => {
          setNewReview(review)
        }}
      />
      <EditActions
        isSaveDisabled={newReview === undefined}
        isSaving={isLoading}
        onCancel={() => {
          setNewReview(undefined)
          props.onCancel()
        }}
        onSave={
          newReview
            ? (): void => {
                doUpdate(newReview).catch(
                  createErrorLogger('doUpdate failed', console.error),
                )
              }
            : undefined
        }
      />
    </>
  )
}

export default UpdateReview
