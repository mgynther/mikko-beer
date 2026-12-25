import { suite, test } from '../../../test.js'
import { assertDeepEqual, assertEqual, assertTruthy } from '../../../assert.js'

import * as authTokenService from '../../../../src/logic/internal/auth/auth-token.service.js'
import { createUser } from '../../../../src/logic/internal/user/sign-in-method-user.service.js'

import type { DbRefreshToken } from '../../../../src/logic/auth/refresh-token.js'
import type { UserPasswordHash } from '../../../../src/logic/user/sign-in-method.js'
import type {
  CreateUserIf,
  NewUser,
  User,
} from '../../../../src/logic/user/user.js'
import { passwordTooWeakError } from '../../../../src/logic/errors.js'
import { expectReject } from '../../controller-error-helper.js'
import { mockFunction } from '../../../mock.js'
import { dummyLog as log } from '../../dummy-log.js'
import { testJwtIf } from '../../jwt-helper.js'
import { buildAuthTokenConfig } from '../../auth/builders.js'
import { buildUser } from '../../user/builders.js'

suite('sign-in-method user service unit tests', () => {
  const user = buildUser({
    id: '6d2f6a4e-3b52-4a41-9a0e-1c2a8f1e7b3d',
    role: 'viewer',
    username: 'kalle',
  })
  const refreshTokenId = '0f6e9c1a-5a8b-4d3e-8b7f-2c4d6e8f0a1b'
  const authTokenConfig = buildAuthTokenConfig()

  function createIfOf(
    insertUser: CreateUserIf['insertUser'],
    insertPasswordSignInMethod: CreateUserIf['addPasswordUserIf']['insertPasswordSignInMethod'],
    insertRefreshToken: CreateUserIf['insertRefreshToken'],
  ): CreateUserIf {
    return {
      insertUser,
      insertRefreshToken,
      addPasswordUserIf: {
        encryptSecret: async () => 'encrypted',
        insertPasswordSignInMethod,
      },
    }
  }

  test('create a user with its username, password and tokens', async () => {
    const insertUser = mockFunction<[user: NewUser], Promise<User>>(
      async () => user,
    )
    const insertPasswordSignInMethod = mockFunction<
      [userPassword: UserPasswordHash],
      Promise<void>
    >(async () => undefined)
    const insertRefreshToken = mockFunction<
      [userId: string],
      Promise<DbRefreshToken>
    >(async () => ({ id: refreshTokenId, userId: user.id }))

    const signedInUser = await createUser(
      testJwtIf,
      createIfOf(insertUser, insertPasswordSignInMethod, insertRefreshToken),
      {
        role: 'viewer',
        passwordSignInMethod: { username: 'kalle', password: 'kaljaa ja' },
      },
      authTokenConfig,
      log,
    )

    assertDeepEqual(
      insertUser.mock.calls.map((call) => call.arguments),
      [[{ role: 'viewer', username: 'kalle' }]],
    )
    assertDeepEqual(
      insertPasswordSignInMethod.mock.calls.map((call) => call.arguments),
      [[{ userId: user.id, passwordHash: 'encrypted' }]],
    )
    assertDeepEqual(
      insertRefreshToken.mock.calls.map((call) => call.arguments),
      [[user.id]],
    )
    assertDeepEqual(signedInUser.user, user)
    assertTruthy(signedInUser.refreshToken.refreshToken)
    assertDeepEqual(
      authTokenService.verifyAuthToken(
        testJwtIf,
        signedInUser.authToken,
        authTokenConfig.secret,
      ),
      { userId: user.id, role: user.role, refreshTokenId },
    )
  })

  test('fail to create a user with a password too weak', async () => {
    const insertRefreshToken = mockFunction<
      [userId: string],
      Promise<DbRefreshToken>
    >(async () => ({ id: refreshTokenId, userId: user.id }))
    await expectReject(async () => {
      await createUser(
        testJwtIf,
        createIfOf(
          async () => user,
          async () => undefined,
          insertRefreshToken,
        ),
        {
          role: 'viewer',
          passwordSignInMethod: { username: 'kalle', password: 'short' },
        },
        authTokenConfig,
        log,
      )
    }, passwordTooWeakError)
    assertEqual(insertRefreshToken.mock.callCount(), 0)
  })
})
