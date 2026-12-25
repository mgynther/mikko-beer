import type {
  Brewery,
  BreweryWithParentIds,
  BreweryWithParentsAndChildren,
} from '../../../src/storehooks/brewery/types'

// A valid Brewery and nothing more.
// Neither its values nor how they relate to those of any other result may
// be assumed: a test that depends on a property sets it in the overrides
// itself.
export function buildBrewery(overrides: Partial<Brewery> = {}): Brewery {
  return {
    id: '8a7b6c5d-4e3f-4210-9876-5a4b3c2d1e0f',
    name: 'Brewery',
    country: 'Finland',
    ...overrides,
  }
}

// A valid BreweryWithParentIds and nothing more.
// Neither its values nor how they relate to those of any other result may
// be assumed: a test that depends on a property sets it in the overrides
// itself.
export function buildBreweryWithParentIds(
  overrides: Partial<BreweryWithParentIds> = {},
): BreweryWithParentIds {
  return {
    id: '2c3d4e5f-6a7b-4c8d-9e0f-1a2b3c4d5e6f',
    name: 'Brewery',
    country: 'Finland',
    parents: [],
    ...overrides,
  }
}

// A valid BreweryWithParentsAndChildren and nothing more.
// Neither its values nor how they relate to those of any other result may
// be assumed: a test that depends on a property sets it in the overrides
// itself.
export function buildBreweryWithParentsAndChildren(
  overrides: Partial<BreweryWithParentsAndChildren> = {},
): BreweryWithParentsAndChildren {
  return {
    id: '9f8e7d6c-5b4a-4392-8170-6f5e4d3c2b1a',
    name: 'Brewery',
    country: 'Finland',
    children: [],
    parents: [],
    ...overrides,
  }
}
