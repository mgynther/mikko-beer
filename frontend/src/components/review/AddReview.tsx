import type { NavigateIf } from '../types/types'
import type React from 'react'
import { useEffect, useState } from 'react'

import type { CreateReviewIf, ReviewRequest } from '../types/review/types'
import type { GetStorageIf, Storage } from '../types/storage/types'

import Button from '../internal/common/Button'
import LoadingIndicator from '../internal/common/LoadingIndicator'
import { formatDateString } from '../util'
import type { UseUrlPathParams } from '../types/types'

import ReviewEditor, { type ReviewDraft } from '../internal/review/ReviewEditor'

import './AddReview.css'
import { createErrorLogger } from '../internal/error-logger'

function emptyDraft(currentDate: Date): ReviewDraft {
  return {
    additionalInfo: '',
    beer: undefined,
    container: undefined,
    location: undefined,
    rating: 7,
    smell: '',
    taste: '',
    time: currentDate,
  }
}

function toDraft(storage: Storage, currentDate: Date): ReviewDraft {
  // TODO add user editable template and save it to localStorage.
  const additionalInfo = `From storage, added on ${formatDateString(
    storage.addedAt,
  )}, BB ${formatDateString(storage.bestBefore)}`
  return {
    additionalInfo,
    beer: { id: storage.beerId, name: storage.beerName },
    container: storage.container,
    location: undefined,
    rating: 7,
    smell: '',
    taste: '',
    time: currentDate,
  }
}

export interface Props {
  createReviewIf: CreateReviewIf
  getStorageIf: GetStorageIf
  navigateIf: NavigateIf
  useUrlPathParams: UseUrlPathParams
}

function AddReview(props: Props): React.JSX.Element {
  const navigate = props.navigateIf.useNavigate()
  const { storageId: paramsStorageId } = props.useUrlPathParams()
  const storageId = paramsStorageId ?? ''
  const [review, setReview] = useState<ReviewRequest | undefined>(undefined)
  const {
    create,
    isLoading,
    isSuccess,
    review: createdReview,
  } = props.createReviewIf.useCreate()
  const [currentDate] = useState<Date>(props.createReviewIf.getCurrentDate())
  const { storage, isLoading: isLoadingStorage } =
    storageId === ''
      ? { storage: undefined, isLoading: false }
      : props.getStorageIf.useGet(storageId)

  useEffect(() => {
    if (isSuccess && createdReview !== undefined) {
      navigate(`/beers/${createdReview.beer}`).catch(
        createErrorLogger('navigate failed', console.error),
      )
    }
  }, [isSuccess, createdReview])

  function doAddReview(review: ReviewRequest): void {
    create({ body: review, storageId }).catch(
      createErrorLogger('create failed', console.error),
    )
  }

  if (storageId !== '' && !isLoadingStorage && storage === undefined) {
    return <div>Error, storage does not exist.</div>
  }

  const clickHandler = review
    ? (): void => {
        doAddReview(review)
      }
    : undefined

  return (
    <div>
      <h3>Add review</h3>
      <LoadingIndicator isLoading={isLoadingStorage} />
      {storageId === '' && (
        <ReviewEditor
          searchLocationIf={props.createReviewIf.searchLocationIf}
          selectBeerIf={props.createReviewIf.selectBeerIf}
          reviewContainerIf={props.createReviewIf.reviewContainerIf}
          initialDraft={emptyDraft(currentDate)}
          isBeerFixed={false}
          onChange={(review) => {
            setReview(review)
          }}
        />
      )}
      {storage !== undefined && (
        <ReviewEditor
          searchLocationIf={props.createReviewIf.searchLocationIf}
          selectBeerIf={props.createReviewIf.selectBeerIf}
          reviewContainerIf={props.createReviewIf.reviewContainerIf}
          initialDraft={toDraft(storage, currentDate)}
          isBeerFixed={true}
          onChange={(review) => {
            setReview(review)
          }}
        />
      )}

      <br />

      <div>
        <Button
          className='AddReview-add-button'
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

export default AddReview
