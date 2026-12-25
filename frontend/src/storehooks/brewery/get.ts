import type {
  GetBreweryHookIf,
  UseGetBrewery,
  ValidateBreweryWithParentsAndChildrenOrUndefined,
} from './types'
import { unwrapMemberOrUndefined } from '../envelope'

const getBrewery: (
  useGetBrewery: UseGetBrewery,
  validateBrewery: ValidateBreweryWithParentsAndChildrenOrUndefined,
) => GetBreweryHookIf = (useGetBrewery, validateBrewery) => {
  const getBreweryIf: GetBreweryHookIf = {
    useGet: (breweryId: string) => {
      const { data, isLoading } = useGetBrewery(breweryId)
      return {
        brewery: validateBrewery(unwrapMemberOrUndefined(data, 'brewery')),
        isLoading,
      }
    },
  }
  return getBreweryIf
}

export default getBrewery
