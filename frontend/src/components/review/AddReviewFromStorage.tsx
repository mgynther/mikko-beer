import type React from 'react'
import { useState } from 'react'

import type { CreateReviewIf } from '../types/review/types'
import type { GetStorageIf, Storage } from '../types/storage/types'
import type { NavigateIf, UseUrlPathParams } from '../types/types'

import LoadingIndicator from '../internal/common/LoadingIndicator'
import CreateReview, {
  type NewReviewDraft,
} from '../internal/review/CreateReview'
import { formatDateString } from '../util'

function toDraft(storage: Storage, currentDate: Date): NewReviewDraft {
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
    storageId: storage.id,
    taste: '',
    time: currentDate,
  }
}

interface Props {
  createReviewIf: CreateReviewIf
  getStorageIf: GetStorageIf
  navigateIf: NavigateIf
  useUrlPathParams: UseUrlPathParams
}

function AddReviewFromStorage(props: Props): React.JSX.Element {
  const { storageId } = props.useUrlPathParams()
  const [currentDate] = useState<Date>(props.createReviewIf.getCurrentDate())
  if (storageId === undefined) {
    throw new Error(
      'AddReviewFromStorage component without storageId. Should not happen.',
    )
  }
  const { storage, isLoading } = props.getStorageIf.useGet(storageId)

  if (!isLoading && storage === undefined) {
    return <div>Error, storage does not exist.</div>
  }

  return (
    <div>
      <h3>Add review</h3>
      <LoadingIndicator isLoading={isLoading} />
      {storage !== undefined && (
        // The id comes from the storage shown rather than from the url, because
        // the two can differ while the storage of a new url is being fetched.
        // The key starts the form over when the storage changes, because the
        // form reads its initial draft only once.
        <CreateReview
          key={storage.id}
          createReviewIf={props.createReviewIf}
          initialDraft={toDraft(storage, currentDate)}
          navigateIf={props.navigateIf}
        />
      )}
    </div>
  )
}

export default AddReviewFromStorage
