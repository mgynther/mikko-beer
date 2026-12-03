import { suite, test } from '../test.js'

import {
  parseAuthTokenSecret,
  parseExpiryDurationMin,
} from '../../src/wiring/parse.js'
import { assertEqual, assertThrows } from '../assert.js'

suite('parse expiry duration min', () => {
  test('parses valid number', () => {
    assertEqual(parseExpiryDurationMin('12'), 12)
  })
  ;['i12', '12.0', '12.', ''].forEach((value: string) => {
    test(`throws on invalid value "${value}"`, () => {
      assertThrows(
        () => parseExpiryDurationMin(value),
        new Error(`invalid expiry duration ${value}`),
        Error,
      )
    })
  })
})

suite('parse auth token secret', () => {
  test('accepts a secret of 32 characters', () => {
    const secret = 'a3f1c9e07b2d48f6a1e5c3b9d7f20e4a'
    assertEqual(parseAuthTokenSecret(secret), secret)
  })

  test('throws on a secret of 31 characters', () => {
    assertThrows(
      () => parseAuthTokenSecret('a3f1c9e07b2d48f6a1e5c3b9d7f20e4'),
      new Error('auth token secret is shorter than 32 characters'),
      Error,
    )
  })

  test('throws on an empty secret', () => {
    assertThrows(
      () => parseAuthTokenSecret(''),
      new Error('auth token secret is shorter than 32 characters'),
      Error,
    )
  })
})
