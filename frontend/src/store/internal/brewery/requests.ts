export interface CreateBreweryRequest {
  name: string
  country: string | undefined
  parents: string[]
}

export interface UpdateBreweryRequest extends CreateBreweryRequest {
  id: string
}
