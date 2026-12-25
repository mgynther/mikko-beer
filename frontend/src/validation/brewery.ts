import * as t from 'io-ts'
import { isLeft } from 'fp-ts/Either'

import { formatError } from './format-error'

// This layer's own view of a valid brewery, declared here rather than
// imported from types/. See the comment in style.ts.
export interface Brewery {
  id: string
  name: string
  country: string | undefined
}

export interface BreweryWithParentsAndChildren extends Brewery {
  children: Brewery[]
  parents: Brewery[]
}

export interface BreweryList {
  breweries: Brewery[]
}

export const ValidatedBrewery = t.type({
  id: t.string,
  name: t.string,
  country: t.union([t.string, t.undefined]),
})

const ValidatedBreweryWithParentsAndChildren = t.type({
  id: t.string,
  name: t.string,
  country: t.union([t.string, t.undefined]),
  children: t.array(ValidatedBrewery),
  parents: t.array(ValidatedBrewery),
})

const ValidatedBreweryList = t.type({
  breweries: t.array(ValidatedBrewery),
})

// A country missing from the response is an explicit undefined from here on,
// so that no layer can forget to pass it along.
export function toBrewery(brewery: t.TypeOf<typeof ValidatedBrewery>): Brewery {
  return {
    id: brewery.id,
    name: brewery.name,
    country: brewery.country,
  }
}

function toBreweryWithParentsAndChildren(
  brewery: t.TypeOf<typeof ValidatedBreweryWithParentsAndChildren>,
): BreweryWithParentsAndChildren {
  return {
    id: brewery.id,
    name: brewery.name,
    country: brewery.country,
    children: brewery.children.map(toBrewery),
    parents: brewery.parents.map(toBrewery),
  }
}

export function validateBreweryWithParentsAndChildrenOrUndefined(
  result: unknown,
): BreweryWithParentsAndChildren | undefined {
  if (typeof result === 'undefined') {
    return undefined
  }
  const decoded = ValidatedBreweryWithParentsAndChildren.decode(result)
  if (isLeft(decoded)) {
    throw Error(formatError(decoded))
  }
  return toBreweryWithParentsAndChildren(decoded.right)
}

export function validateBrewery(result: unknown): Brewery {
  const decoded = ValidatedBrewery.decode(result)
  if (isLeft(decoded)) {
    throw Error(formatError(decoded))
  }
  return toBrewery(decoded.right)
}

export function validateBreweryListOrUndefined(
  result: unknown,
): BreweryList | undefined {
  if (typeof result === 'undefined') {
    return undefined
  }
  return validateBreweryList(result)
}

export function validateBreweryList(result: unknown): BreweryList {
  const decoded = ValidatedBreweryList.decode(result)
  if (isLeft(decoded)) {
    throw Error(formatError(decoded))
  }
  return {
    breweries: decoded.right.breweries.map(toBrewery),
  }
}
