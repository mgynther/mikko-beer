import { test } from '../../../test'
import { assertDeepEqual, assertEqual } from '../../../assert'
import { mockFunction } from '../../../mock'
import { render } from '../../../render'
import type { RenderResult } from '../../../render'
import { fireEvent } from '../../../fire-event'
import type { UserEvent } from '../../../user-event'
import { setupUser } from '../../../user-event'
import CreateReview, {
  type NewReviewDraft,
} from '../../../../src/components/internal/review/CreateReview'
import type {
  CreateReviewIf,
  ReviewRequestWrapper,
} from '../../../../src/components/types/review/types'
import type { NavigateIf } from '../../../../src/components/types/types'
import { dontCall } from '../../../dont-call'
import { buildCreateReviewIf, buildReview } from '../../types/review/builders'

const beerId = '0372fdc8-faa5-443c-bacc-4b68b9e4ebf8'
const beerSearchResult = {
  id: beerId,
  name: 'Severin',
  breweries: [
    {
      id: '2eaa6fcc-60b5-4516-9dd8-4828c45efb03',
      name: 'Koskipanimo',
      country: undefined,
    },
  ],
  styles: [
    {
      id: '47cc4475-d9ff-40f0-9ca2-32cd5b978a46',
      name: 'american ipa',
    },
  ],
}

const container = {
  id: '50d565d4-49b5-4900-a747-2512e83afe76',
  type: 'bottle',
  size: '0.33',
}

const dateStr = '2022-04-01T12:00:00.000Z'
const smellText = 'Very nice, caramel, hops'
const tasteText = 'Very good, caramel, malt, bitter'
const reviewRating = 8

const emptyDraft: NewReviewDraft = {
  additionalInfo: '',
  beer: undefined,
  container: undefined,
  location: undefined,
  rating: 7,
  smell: '',
  storageId: undefined,
  taste: '',
  time: new Date(dateStr),
}

const dontNavigateIf: NavigateIf = {
  useNavigate: () => dontCall,
}

function buildCreatingIf(
  create: (request: ReviewRequestWrapper) => Promise<void>,
): CreateReviewIf {
  const { reviewContainerIf, selectBeerIf } = buildCreateReviewIf()
  return buildCreateReviewIf({
    useCreate: () => ({
      create,
      isLoading: false,
      isSuccess: false,
      review: undefined,
    }),
    selectBeerIf: {
      ...selectBeerIf,
      search: {
        ...selectBeerIf.search,
        useSearch: () => ({
          search: async () => [beerSearchResult],
          isLoading: false,
        }),
      },
    },
    reviewContainerIf: {
      ...reviewContainerIf,
      listIf: {
        useList: () => ({
          data: { containers: [container] },
          isLoading: false,
        }),
      },
    },
  })
}

async function addReview(
  getByPlaceholderText: RenderResult['getByPlaceholderText'],
  getByRole: RenderResult['getByRole'],
  user: UserEvent,
): Promise<void> {
  await user.click(getByPlaceholderText('Smell'))
  await user.paste(smellText)
  await user.click(getByPlaceholderText('Taste'))
  await user.paste(tasteText)
  fireEvent.change(getByRole('slider'), {
    target: { value: `${reviewRating}` },
  })
  await user.click(getByRole('button', { name: 'Add' }))
}

test('adds a review of a selected beer', async () => {
  const user = setupUser()
  const create = mockFunction<[request: ReviewRequestWrapper], Promise<void>>(
    async () => undefined,
  )
  const {
    findByRole,
    getAllByRole,
    getByPlaceholderText,
    getByRole,
    queryAllByRole,
  } = render(
    <CreateReview
      createReviewIf={buildCreatingIf(create)}
      initialDraft={emptyDraft}
      navigateIf={dontNavigateIf}
    />,
  )

  await user.click(getAllByRole('radio', { name: 'Select' })[0])
  await user.click(getByPlaceholderText('Search beer'))
  await user.paste('Seve')
  await user.click(
    await findByRole('option', { name: 'Severin (Koskipanimo)' }),
  )
  const containerSelect = getByRole('combobox', { name: 'Container' })
  await user.selectOptions(
    containerSelect,
    getByRole('option', { name: 'bottle 0.33' }),
  )
  assertEqual(queryAllByRole('button', { name: 'Change' }).length, 2)
  await addReview(getByPlaceholderText, getByRole, user)

  assertDeepEqual(create.mock.calls, [
    [
      {
        body: {
          additionalInfo: '',
          beer: beerId,
          container: container.id,
          location: '',
          rating: reviewRating,
          smell: smellText,
          taste: tasteText,
          time: dateStr,
        },
        storageId: '',
      },
    ],
  ])
})

test('adds a review from storage without changing its beer', async () => {
  const user = setupUser()
  const create = mockFunction<[request: ReviewRequestWrapper], Promise<void>>(
    async () => undefined,
  )
  const storageId = 'be233d3f-b0cc-4d30-8b52-4e1e7fa4fdf9'
  const { getByPlaceholderText, getByRole, queryAllByRole } = render(
    <CreateReview
      createReviewIf={buildCreatingIf(create)}
      initialDraft={{
        ...emptyDraft,
        additionalInfo: 'From storage',
        beer: { id: beerId, name: 'Severin' },
        container,
        storageId,
      }}
      navigateIf={dontNavigateIf}
    />,
  )
  assertEqual(queryAllByRole('button', { name: 'Change' }).length, 0)
  await addReview(getByPlaceholderText, getByRole, user)

  assertDeepEqual(create.mock.calls, [
    [
      {
        body: {
          additionalInfo: 'From storage',
          beer: beerId,
          container: container.id,
          location: '',
          rating: reviewRating,
          smell: smellText,
          taste: tasteText,
          time: dateStr,
        },
        storageId,
      },
    ],
  ])
})

test('cannot add an unfinished review', () => {
  const { getByRole } = render(
    <CreateReview
      createReviewIf={buildCreateReviewIf()}
      initialDraft={emptyDraft}
      navigateIf={dontNavigateIf}
    />,
  )
  const addButton = getByRole('button', { name: 'Add' })
  assertEqual(addButton.hasAttribute('disabled'), true)
})

test('navigates to the beer once the review is created', () => {
  const navigate = mockFunction<[url: string], Promise<void>>(
    async () => undefined,
  )
  render(
    <CreateReview
      createReviewIf={buildCreateReviewIf({
        useCreate: () => ({
          create: dontCall,
          isLoading: false,
          isSuccess: true,
          review: buildReview({ beer: beerId }),
        }),
      })}
      initialDraft={emptyDraft}
      navigateIf={{
        useNavigate: () => navigate,
      }}
    />,
  )
  assertDeepEqual(navigate.mock.calls, [[`/beers/${beerId}`]])
})
