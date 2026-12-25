import * as signInMethodUserService from './internal/user/sign-in-method-user.service.js'

import type { log } from './log.js'

import type { CreateUserIf, NewUser, User } from './user/user'
import type { AuthTokenConfig, JwtIf } from './auth/auth-token.js'
import type {
  AddPasswordUserIf,
  PasswordSignInMethod,
} from './user/sign-in-method.js'
import type { SignedInUser } from './user/signed-in-user.js'
import type { DbRefreshToken } from './auth/refresh-token.js'

export async function createInitialUser(
  jwtIf: JwtIf,
  insertUser: (user: NewUser) => Promise<User>,
  addPasswordUserIf: AddPasswordUserIf,
  passwordSignInMethod: PasswordSignInMethod,
  authTokenConfig: AuthTokenConfig,
  refreshTokenId: string,
  log: log,
): Promise<SignedInUser> {
  const createUserIf: CreateUserIf = {
    insertUser,
    /* eslint-disable-next-line @typescript-eslint/require-await --
     * async required by interface.
     */
    insertRefreshToken: async (userId: string): Promise<DbRefreshToken> =>
      // Here we don't need a refresh token in db. One will be created
      // when admin user logs in.
      ({
        id: refreshTokenId,
        userId,
      }),
    addPasswordUserIf,
  }

  return await signInMethodUserService.createUser(
    jwtIf,
    createUserIf,
    { role: 'admin', passwordSignInMethod },
    authTokenConfig,
    log,
  )
}
