import { test } from '../../test'
import {
  assertDeepEqual,
  assertEqual,
  assertThrowsWithMessage,
} from '../../assert'
import { mockFunction } from '../../mock'
import { render } from '../../render'
import type { RenderResult } from '../../render'
import { setupUser } from '../../user-event'
import type { UserEvent } from '../../user-event'
import AddReviewFromStorage from '../../../src/components/review/AddReviewFromStorage'
import { loadingIndicatorText } from '../../../src/components/internal/common/LoadingIndicator'
import type { ReviewRequestWrapper } from '../../../src/components/types/review/types'
import type {
  GetStorageIf,
  Storage,
} from '../../../src/components/types/storage/types'
import type { NavigateIf } from '../../../src/components/types/types'
import { dontCall } from '../../dont-call'
import { buildCreateReviewIf } from '../types/review/builders'
import { buildStorage } from '../types/storage/builders'

const dateStr = '2022-04-01T12:00:00.000Z'
const smellText = 'Very nice, caramel, hops'
const tasteText = 'Very good, caramel, malt, bitter'

const severin: Storage = buildStorage({
  id: 'be233d3f-b0cc-4d30-8b52-4e1e7fa4fdf9',
  addedAt: '2023-02-08T12:00:00.000Z',
  beerId: '0372fdc8-faa5-443c-bacc-4b68b9e4ebf8',
  beerName: 'Severin',
  bestBefore: '2024-07-31T12:00:00.000Z',
  container: {
    id: '50d565d4-49b5-4900-a747-2512e83afe76',
    type: 'bottle',
    size: '0.33',
  },
})

const pilsnerUrquell: Storage = buildStorage({
  id: '7d0c3a52-0c1e-4b77-9f0e-6f3b8f1d2c45',
  beerName: 'Pilsner Urquell',
})

const navigateIf: NavigateIf = {
  useNavigate: () => dontCall,
}

function getStorageIf(
  storage: Storage | undefined,
  isLoading: boolean,
): GetStorageIf {
  return { useGet: () => ({ storage, isLoading }) }
}

async function writeSmellAndTaste(
  user: UserEvent,
  getByPlaceholderText: RenderResult['getByPlaceholderText'],
): Promise<void> {
  await user.click(getByPlaceholderText('Smell'))
  await user.paste(smellText)
  await user.click(getByPlaceholderText('Taste'))
  await user.paste(tasteText)
}

test('shows that the storage is loading', () => {
  const { getByText } = render(
    <AddReviewFromStorage
      createReviewIf={buildCreateReviewIf()}
      getStorageIf={getStorageIf(undefined, true)}
      navigateIf={navigateIf}
      useUrlPathParams={() => ({ storageId: severin.id })}
    />,
  )
  getByText(loadingIndicatorText)
})

test('shows an error when the storage does not exist', () => {
  const { getByText } = render(
    <AddReviewFromStorage
      createReviewIf={buildCreateReviewIf()}
      getStorageIf={getStorageIf(undefined, false)}
      navigateIf={navigateIf}
      useUrlPathParams={() => ({ storageId: severin.id })}
    />,
  )
  getByText('Error, storage does not exist.')
})

test('throws when the url has no storage id', () => {
  assertThrowsWithMessage(
    () =>
      render(
        <AddReviewFromStorage
          createReviewIf={buildCreateReviewIf()}
          getStorageIf={{ useGet: dontCall }}
          navigateIf={navigateIf}
          useUrlPathParams={() => ({})}
        />,
      ),
    'AddReviewFromStorage component without storageId. Should not happen.',
  )
})

test('gets the storage of the url', () => {
  const useGet = mockFunction<
    [storageId: string],
    ReturnType<GetStorageIf['useGet']>
  >(() => ({ storage: severin, isLoading: false }))
  render(
    <AddReviewFromStorage
      createReviewIf={buildCreateReviewIf()}
      getStorageIf={{ useGet }}
      navigateIf={navigateIf}
      useUrlPathParams={() => ({ storageId: severin.id })}
    />,
  )
  assertDeepEqual(useGet.mock.calls[0], [severin.id])
})

test('adds a review of the stored beer', async () => {
  const user = setupUser()
  const create = mockFunction<[request: ReviewRequestWrapper], Promise<void>>(
    async () => undefined,
  )
  const { getByPlaceholderText, getByRole } = render(
    <AddReviewFromStorage
      createReviewIf={buildCreateReviewIf({
        getCurrentDate: () => new Date(dateStr),
        useCreate: () => ({
          create,
          isLoading: false,
          isSuccess: false,
          review: undefined,
        }),
      })}
      getStorageIf={getStorageIf(severin, false)}
      navigateIf={navigateIf}
      useUrlPathParams={() => ({ storageId: severin.id })}
    />,
  )
  await writeSmellAndTaste(user, getByPlaceholderText)
  await user.click(getByRole('button', { name: 'Add' }))
  assertDeepEqual(create.mock.calls, [
    [
      {
        body: {
          additionalInfo: 'From storage, added on 2023-02-09, BB 2024-08-01',
          beer: severin.beerId,
          container: severin.container.id,
          location: '',
          rating: 7,
          smell: smellText,
          taste: tasteText,
          time: dateStr,
        },
        storageId: severin.id,
      },
    ],
  ])
})

// The url is already that of the next storage while the previous one is still
// shown, which is how it is while the next one is being fetched.
test('reviews the storage shown, not the one in the url', async () => {
  const user = setupUser()
  const create = mockFunction<[request: ReviewRequestWrapper], Promise<void>>(
    async () => undefined,
  )
  const { getByPlaceholderText, getByRole, getByText } = render(
    <AddReviewFromStorage
      createReviewIf={buildCreateReviewIf({
        useCreate: () => ({
          create,
          isLoading: false,
          isSuccess: false,
          review: undefined,
        }),
      })}
      getStorageIf={getStorageIf(severin, false)}
      navigateIf={navigateIf}
      useUrlPathParams={() => ({ storageId: pilsnerUrquell.id })}
    />,
  )
  getByText(severin.beerName)
  await writeSmellAndTaste(user, getByPlaceholderText)
  await user.click(getByRole('button', { name: 'Add' }))
  assertDeepEqual(
    create.mock.calls.map(([request]) => request.storageId),
    [severin.id],
  )
})

test('starts the review over when the storage changes', async () => {
  const user = setupUser()
  const createReviewIf = buildCreateReviewIf()
  const page = (storage: Storage): React.JSX.Element => (
    <AddReviewFromStorage
      createReviewIf={createReviewIf}
      getStorageIf={getStorageIf(storage, false)}
      navigateIf={navigateIf}
      useUrlPathParams={() => ({ storageId: storage.id })}
    />
  )
  const { getByPlaceholderText, getByText, queryByText, rerender } = render(
    page(severin),
  )
  getByText(severin.beerName)
  await writeSmellAndTaste(user, getByPlaceholderText)
  getByText(smellText)

  rerender(page(pilsnerUrquell))
  getByText(pilsnerUrquell.beerName)
  assertEqual(queryByText(severin.beerName), null)
  assertEqual(queryByText(smellText), null)
})
