import type { GetLogin } from '../login/types'
import type { SearchFieldIf } from '../search/types'
import type { Pagination, InfiniteScroll } from '../types'

export interface CreateBreweryRequest {
  name: string
  country: string | undefined
  parents: string[]
}

export interface Brewery {
  id: string
  name: string
  country: string | undefined
}

export interface BreweryWithParentIds extends Brewery {
  parents: string[]
}

export interface BreweryWithParents extends Brewery {
  parents: Brewery[]
}

export interface BreweryWithParentsAndChildren extends Brewery {
  children: Brewery[]
  parents: Brewery[]
}

export interface BreweryList {
  breweries: Brewery[]
}

export interface CreateBreweryIf {
  useCreate: () => {
    create: (breweryRequest: CreateBreweryRequest) => Promise<Brewery>
    isLoading: boolean
  }
}

export interface GetBreweryIf {
  useGet: (breweryId: string) => {
    brewery: BreweryWithParentsAndChildren | undefined
    isLoading: boolean
  }
}

type UseListBreweries = () => {
  list: (pagination: Pagination) => Promise<BreweryList>
  breweryList: BreweryList | undefined
  isLoading: boolean
  isUninitialized: boolean
}

export interface ListBreweriesIf {
  useList: UseListBreweries
  infiniteScroll: InfiniteScroll
}

type UseUpdateBrewery = () => {
  update: (breweryRequest: BreweryWithParentIds) => Promise<void>
  hasError: boolean
  isLoading: boolean
  isSuccess: boolean
}

export interface UpdateBreweryHookIf {
  useUpdate: UseUpdateBrewery
}

export interface UpdateBreweryIf {
  useUpdate: UseUpdateBrewery
  getLogin: GetLogin
  searchBreweryIf: SearchBreweryIf
}

type UseSearchBrewery = () => {
  search: (name: string) => Promise<Brewery[]>
  isLoading: boolean
}

export interface SearchBreweryIf {
  useSearch: UseSearchBrewery
  searchFieldIf: SearchFieldIf
}

export interface SelectBreweryIf {
  create: CreateBreweryIf
  search: SearchBreweryIf
}
