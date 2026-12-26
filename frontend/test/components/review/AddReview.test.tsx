import { test } from '../../test'
import { assertDeepEqual, assertDefined, assertEqual } from '../../assert'
import { mockFunction } from '../../mock'
import { render } from '../../render'
import type { RenderResult } from '../../render'
import { fireEvent } from '../../fire-event'
import type { UserEvent } from '../../user-event'
import { setupUser } from '../../user-event'
import AddReview, {
  type Props as AddReviewProps,
} from '../../../src/components/review/AddReview'
import { loadingIndicatorText } from '../../../src/components/internal/common/LoadingIndicator'
import type { UseDebounce } from '../../../src/components/types/types'
import type { SearchLocationIf } from '../../../src/components/types/location/types'
import type {
  CreateBeerIf,
  SearchBeerIf,
  SelectBeerIf,
} from '../../../src/components/types/beer/types'
import type {
  ReviewContainerIf,
  ReviewRequestWrapper,
} from '../../../src/components/types/review/types'
import type { UseUrlPathParams } from '../../../src/components/types/types'
import type { SearchFieldIf } from '../../../src/components/types/search/types'
import { dontCall } from '../../dont-call'
import { buildReview } from '../types/review/builders'
import { buildStorage } from '../types/storage/builders'

const useDebounce: UseDebounce<string> = (str) => [str, false]

const dontCreate = {
  create: dontCall,
  isLoading: false,
}

const beerId = '0372fdc8-faa5-443c-bacc-4b68b9e4ebf8'
const beerName = 'Severin'
const beerSearchResult = {
  id: beerId,
  name: beerName,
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

const searchFieldIf: SearchFieldIf = {
  useSearchField: () => ({
    activate: () => undefined,
    isActive: true,
  }),
  useDebounce,
}

const beerSearchIf: SearchBeerIf = {
  useSearch: () => ({
    search: async () => [beerSearchResult],
    isLoading: false,
  }),
  searchFieldIf,
}

const dontCreateBeerIf: CreateBeerIf = {
  useCreate: () => dontCreate,
  editBeerIf: {
    selectBreweryIf: {
      create: {
        useCreate: () => dontCreate,
      },
      search: {
        useSearch: () => ({
          search: dontCall,
          isLoading: false,
        }),
        searchFieldIf,
      },
    },
    selectStyleIf: {
      create: {
        useCreate: () => ({
          ...dontCreate,
          createdStyle: undefined,
          hasError: false,
          isSuccess: false,
        }),
      },
      list: {
        useList: () => ({
          styles: undefined,
          isLoading: false,
        }),
        searchFieldIf,
      },
    },
  },
}

const containerId = '50d565d4-49b5-4900-a747-2512e83afe76'
const containerListResult = {
  id: containerId,
  type: 'bottle',
  size: '0.33',
}

const dateStr = '2022-04-01T12:00:00.000Z'
const getCurrentDate = (): Date => new Date(dateStr)
const reviewContainerIf: ReviewContainerIf = {
  createIf: {
    useCreate: () => dontCreate,
  },
  listIf: {
    useList: () => ({
      data: {
        containers: [containerListResult],
      },
      isLoading: false,
    }),
  },
}
const storageId = 'be233d3f-b0cc-4d30-8b52-4e1e7fa4fdf9'
const smellText = 'Very nice, caramel, hops'
const tasteText = 'Very good, caramel, malt, bitter'

const noSearchIf: SearchFieldIf = { useSearchField: dontCall, useDebounce }

const dontSelectBeer: SelectBeerIf = {
  create: {
    useCreate: dontCall,
    editBeerIf: {
      selectBreweryIf: {
        create: {
          useCreate: dontCall,
        },
        search: {
          useSearch: dontCall,
          searchFieldIf: {
            useSearchField: dontCall,
            useDebounce: dontCall,
          },
        },
      },
      selectStyleIf: {
        create: {
          useCreate: dontCall,
        },
        list: {
          useList: dontCall,
          searchFieldIf: {
            useSearchField: dontCall,
            useDebounce: dontCall,
          },
        },
      },
    },
  },
  search: {
    useSearch: dontCall,
    searchFieldIf: noSearchIf,
  },
}

const searchLocationIf: SearchLocationIf = {
  useSearch: () => ({
    search: dontCall,
    isLoading: false,
  }),
  create: {
    useCreate: () => ({
      create: dontCall,
      isLoading: false,
    }),
  },
  searchFieldIf,
}

const noOpContainerIf = {
  createIf: {
    useCreate: dontCall,
  },
  listIf: {
    useList: dontCall,
  },
}

const emptyUrlPathParams: UseUrlPathParams = () => ({})

const storageIdUrlPathParams: UseUrlPathParams = () => ({ storageId })

const unusedStorageIf = {
  useGet: dontCall,
}

const reviewRating = 8

async function addReview(
  getByPlaceholderText: (text: string) => HTMLElement,
  getByRole: RenderResult['getByRole'],
  user: UserEvent,
): Promise<void> {
  const smellInput = getByPlaceholderText('Smell')
  smellInput.focus()
  await user.paste(smellText)
  const tasteInput = getByPlaceholderText('Taste')
  tasteInput.focus()
  await user.paste(tasteText)
  const ratingInput = getByRole('slider')
  ratingInput.click()
  fireEvent.change(ratingInput, { target: { value: `${reviewRating}` } })
  const addButton = getByRole('button', { name: 'Add' })
  assertEqual(addButton.hasAttribute('disabled'), false)
  addButton.click()
}

test('adds review', async () => {
  const user = setupUser()
  const create = mockFunction<[request: ReviewRequestWrapper], Promise<void>>(
    async () => undefined,
  )
  const props: AddReviewProps = {
    createReviewIf: {
      useCreate: () => ({
        create,
        isLoading: false,
        isSuccess: false,
        review: undefined,
      }),
      getCurrentDate,
      searchLocationIf,
      selectBeerIf: {
        create: dontCreateBeerIf,
        search: beerSearchIf,
      },
      reviewContainerIf,
    },
    getStorageIf: unusedStorageIf,
    navigateIf: {
      useNavigate: () => dontCall,
    },
    useUrlPathParams: emptyUrlPathParams,
  }
  const {
    findByRole,
    getAllByRole,
    getByPlaceholderText,
    getByRole,
    queryAllByRole,
  } = render(<AddReview {...props} />)

  const selects = getAllByRole('radio', { name: 'Select' })
  await user.click(selects[0])
  const beerSearch = getByPlaceholderText('Search beer')
  assertDefined(beerSearch)
  beerSearch.focus()
  await user.paste('Seve')
  const beerOption = await findByRole('option', {
    name: 'Severin (Koskipanimo)',
  })
  assertDefined(beerOption)
  await user.click(beerOption)
  getByRole('button', { name: /change/i })
  const containerSelect = getByRole('combobox', { name: 'Container' })
  await user.click(containerSelect)
  const bottle = getByRole('option', { name: 'bottle 0.33' })
  await user.selectOptions(containerSelect, bottle)
  await user.click(bottle)
  const changeButtons = queryAllByRole('button', { name: /change/i })
  assertEqual(changeButtons.length, 2)
  await addReview(getByPlaceholderText, getByRole, user)
  assertDeepEqual(create.mock.calls, [
    [
      {
        body: {
          additionalInfo: '',
          beer: beerId,
          container: containerId,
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

test('loads storage', async () => {
  const { getByText } = render(
    <AddReview
      createReviewIf={{
        useCreate: () => ({
          ...dontCreate,
          isSuccess: false,
          review: undefined,
        }),
        getCurrentDate,
        searchLocationIf,
        selectBeerIf: dontSelectBeer,
        reviewContainerIf: noOpContainerIf,
      }}
      getStorageIf={{
        useGet: () => ({
          storage: undefined,
          isLoading: true,
        }),
      }}
      navigateIf={{
        useNavigate: () => dontCall,
      }}
      useUrlPathParams={storageIdUrlPathParams}
    />,
  )
  const text = getByText(loadingIndicatorText)
  assertDefined(text)
})

test('shows storage loading error', async () => {
  const { getByText } = render(
    <AddReview
      createReviewIf={{
        useCreate: () => ({
          ...dontCreate,
          isSuccess: false,
          review: undefined,
        }),
        getCurrentDate,
        searchLocationIf,
        selectBeerIf: dontSelectBeer,
        reviewContainerIf: noOpContainerIf,
      }}
      getStorageIf={{
        useGet: () => ({
          storage: undefined,
          isLoading: false,
        }),
      }}
      navigateIf={{
        useNavigate: () => dontCall,
      }}
      useUrlPathParams={storageIdUrlPathParams}
    />,
  )
  const text = getByText('Error, storage does not exist.')
  assertDefined(text)
})

test('adds review from storage', async () => {
  const user = setupUser()
  const create = mockFunction<[request: ReviewRequestWrapper], Promise<void>>(
    async () => undefined,
  )
  const props: AddReviewProps = {
    createReviewIf: {
      useCreate: () => ({
        create,
        isLoading: false,
        isSuccess: false,
        review: undefined,
      }),
      getCurrentDate,
      searchLocationIf,
      selectBeerIf: {
        create: dontCreateBeerIf,
        search: beerSearchIf,
      },
      reviewContainerIf,
    },
    getStorageIf: {
      useGet: (storageId: string) => ({
        storage: buildStorage({
          id: storageId,
          addedAt: '2023-02-08T12:00:00.000Z',
          beerId,
          bestBefore: '2024-07-31T12:00:00.000Z',
          container: containerListResult,
        }),
        isLoading: false,
      }),
    },
    navigateIf: {
      useNavigate: () => dontCall,
    },
    useUrlPathParams: storageIdUrlPathParams,
  }

  const { getByPlaceholderText, getByRole, queryAllByRole } = render(
    <AddReview {...props} />,
  )
  const changeButtons = queryAllByRole('button', { name: /change/i })
  assertEqual(changeButtons.length, 0)
  await addReview(getByPlaceholderText, getByRole, user)

  assertDeepEqual(create.mock.calls, [
    [
      {
        body: {
          additionalInfo: 'From storage, added on 2023-02-09, BB 2024-08-01',
          beer: beerId,
          container: containerId,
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

test('navigates', async () => {
  const navigate = mockFunction<[url: string], Promise<void>>(
    async () => undefined,
  )
  const beerId = '7795fabb-a4c4-4e43-b5d0-8b7f01aa906c'
  render(
    <AddReview
      createReviewIf={{
        useCreate: () => ({
          ...dontCreate,
          isSuccess: true,
          review: buildReview({ beer: beerId }),
        }),
        getCurrentDate,
        searchLocationIf,
        selectBeerIf: dontSelectBeer,
        reviewContainerIf: noOpContainerIf,
      }}
      getStorageIf={{
        useGet: () => ({
          storage: undefined,
          isLoading: false,
        }),
      }}
      navigateIf={{
        useNavigate: () => navigate,
      }}
      useUrlPathParams={storageIdUrlPathParams}
    />,
  )
  assertDeepEqual(navigate.mock.calls, [[`/beers/${beerId}`]])
})
