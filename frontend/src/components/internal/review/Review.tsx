import type React from 'react'
import { useState } from 'react'

import type {
  JoinedReview,
  Review as ReviewType,
  ReviewIf,
} from '../../types/review/types'

import BeerLink from '../beer/BeerLink'
import Links from '../common/Links'
import { breweryLinkItems, styleLinkItems } from '../link-items'
import { EditableMode } from '../common/EditableMode'
import EditButton from '../common/EditButton'
import LocationLink from '../location/LocationLink'

import UpdateReview from './UpdateReview'

import '../../review/Review.css'
import ContainerInfo from '../container/ContainerInfo'
import type { LinkComponent } from '../../common/link'
import { createErrorLogger } from '../error-logger'

interface Props {
  linkComponent: LinkComponent
  reviewIf: ReviewIf
  review: JoinedReview
  onChanged: (() => void) | undefined
}

function Review(props: Props): React.JSX.Element {
  const [mode, setMode] = useState(EditableMode.View)
  const { get } = props.reviewIf.get.useGet()
  const review = props.review

  const [isOpen, setIsOpen] = useState(false)

  const [fullReview, setFullReview] = useState<ReviewType | undefined>(
    undefined,
  )

  async function fetchReview(id: string): Promise<void> {
    setIsOpen(true)
    const review = await get(id)
    setFullReview(review)
  }

  function formatDate(date: Date): string {
    return date.toISOString().substring(0, 10)
  }

  return (
    <>
      {mode === EditableMode.View && (
        <div
          className='Review RowLike'
          key={review.id}
          onClick={() => {
            if (fullReview === undefined) {
              fetchReview(review.id).catch(
                createErrorLogger('fetchReview failed', console.error),
              )
              return
            }
            setIsOpen(!isOpen)
          }}
        >
          <div className='Review-primary-info-row'>
            <div>
              <Links
                linkComponent={props.linkComponent}
                items={breweryLinkItems(review.breweries)}
              />
            </div>
            <div>
              <BeerLink
                linkComponent={props.linkComponent}
                beer={{
                  id: review.beerId,
                  name: review.beerName,
                }}
              />
            </div>
            <div>
              <Links
                linkComponent={props.linkComponent}
                items={styleLinkItems(review.styles)}
              />
            </div>
            <div className={`Review-rating Review-rating-${review.rating}`}>
              <div>{review.rating}</div>
            </div>
            <div className='Review-time'>
              {formatDate(new Date(review.time))}
            </div>
          </div>
          <div className='Review-secondary-info-row'>
            <ContainerInfo container={review.container} />
            <div>
              {review.location !== undefined && (
                <LocationLink
                  linkComponent={props.linkComponent}
                  location={review.location}
                />
              )}
            </div>
          </div>
          {review.additionalInfo !== '' && (
            <div className='Review-additional-row'>
              <div className='Review-additional'>{review.additionalInfo}</div>
            </div>
          )}
          {isOpen && fullReview !== undefined && (
            <>
              <div className='Review-sensory-row'>
                <div>{fullReview.smell}</div>
                <div>{fullReview.taste}</div>
              </div>
              <div className='Review-additional-row'>
                <div>
                  <EditButton
                    disabled={false}
                    getLogin={props.reviewIf.getLogin}
                    onClick={() => {
                      setMode(EditableMode.Edit)
                    }}
                  />
                </div>
              </div>
            </>
          )}
        </div>
      )}
      {mode === EditableMode.Edit && fullReview !== undefined && (
        <>
          <UpdateReview
            updateReviewIf={props.reviewIf.update}
            initialReview={{
              joined: review,
              review: fullReview,
            }}
            onCancel={() => {
              setMode(EditableMode.View)
            }}
            onSaved={() => {
              setMode(EditableMode.View)
              fetchReview(review.id).catch(
                createErrorLogger('fetchReview failed', console.error),
              )
              if (props.onChanged !== undefined) {
                props.onChanged()
              }
            }}
          />
        </>
      )}
    </>
  )
}

export default Review
