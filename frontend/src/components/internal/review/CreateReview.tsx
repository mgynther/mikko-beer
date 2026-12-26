import type React from 'react'
import { useEffect, useState } from 'react'

import type { Container } from '../../types/container/types'
import type { Location } from '../../types/location/types'
import type { CreateReviewIf, ReviewRequest } from '../../types/review/types'
import type { NavigateIf } from '../../types/types'

import Button from '../common/Button'
import LoadingIndicator from '../common/LoadingIndicator'
import { createErrorLogger } from '../error-logger'

import ReviewEditor from './ReviewEditor'

import './CreateReview.css'

// What the editor edits is declared here again rather than taken from it, so
// that a change to what it edits has to be answered here first, and reaches
// the callers only when they are the ones to decide the value.
interface DraftBeer {
  id: string
  name: string
}

interface DraftDetails {
  additionalInfo: string
  location: Location | undefined
  rating: number
  smell: string
  taste: string
  time: Date
}

interface AnyBeerDraft extends DraftDetails {
  storageId: undefined
  beer: DraftBeer | undefined
  container: Container | undefined
}

// Creating a review from storage removes the stored beer, so the beer and the
// container are required with the id: without them the user could review some
// other beer and lose the stored one.
interface StoredBeerDraft extends DraftDetails {
  storageId: string
  beer: DraftBeer
  container: Container
}

export type NewReviewDraft = AnyBeerDraft | StoredBeerDraft

interface Props {
  createReviewIf: CreateReviewIf
  initialDraft: NewReviewDraft
  navigateIf: NavigateIf
}

function CreateReview(props: Props): React.JSX.Element {
  const { initialDraft } = props
  const navigate = props.navigateIf.useNavigate()
  const [review, setReview] = useState<ReviewRequest | undefined>(undefined)
  const {
    create,
    isLoading,
    isSuccess,
    review: createdReview,
  } = props.createReviewIf.useCreate()

  useEffect(() => {
    if (isSuccess && createdReview !== undefined) {
      navigate(`/beers/${createdReview.beer}`).catch(
        createErrorLogger('navigate failed', console.error),
      )
    }
  }, [isSuccess, createdReview])

  function doCreate(review: ReviewRequest): void {
    create({
      body: review,
      storageId: initialDraft.storageId ?? '',
    }).catch(createErrorLogger('create failed', console.error))
  }

  const clickHandler = review
    ? (): void => {
        doCreate(review)
      }
    : undefined

  return (
    <div>
      <ReviewEditor
        searchLocationIf={props.createReviewIf.searchLocationIf}
        selectBeerIf={props.createReviewIf.selectBeerIf}
        reviewContainerIf={props.createReviewIf.reviewContainerIf}
        initialDraft={{
          additionalInfo: initialDraft.additionalInfo,
          beer: initialDraft.beer,
          container: initialDraft.container,
          location: initialDraft.location,
          rating: initialDraft.rating,
          smell: initialDraft.smell,
          taste: initialDraft.taste,
          time: initialDraft.time,
        }}
        isBeerFixed={initialDraft.storageId !== undefined}
        onChange={(review) => {
          setReview(review)
        }}
      />

      <br />

      <div>
        <Button
          className='CreateReviewAddButton'
          disabled={
            review === undefined || isLoading || createdReview !== undefined
          }
          onClick={clickHandler}
          text='Add'
        />
        <LoadingIndicator isLoading={isLoading} />
      </div>
    </div>
  )
}

export default CreateReview
