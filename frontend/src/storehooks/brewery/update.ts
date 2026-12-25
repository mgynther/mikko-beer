import type {
  BreweryWithParentIds,
  UpdateBreweryHookIf,
  UseUpdateBrewery,
  ValidateBrewery,
} from './types'
import { unwrapMember } from '../envelope'

const updateBrewery: (
  useUpdateBrewery: UseUpdateBrewery,
  validateBrewery: ValidateBrewery,
) => UpdateBreweryHookIf = (useUpdateBrewery, validateBrewery) => {
  const updateBreweryIf: UpdateBreweryHookIf = {
    useUpdate: () => {
      const { update, hasError, isLoading, isSuccess } = useUpdateBrewery()
      return {
        update: async (breweryRequest: BreweryWithParentIds): Promise<void> => {
          const result = await update(breweryRequest)
          validateBrewery(unwrapMember(result, 'brewery'))
        },
        hasError,
        isLoading,
        isSuccess,
      }
    },
  }
  return updateBreweryIf
}

export default updateBrewery
