import * as authTokenService from '../auth/auth-token.service.js'
import * as signInMethodService from '../user/sign-in-method.service.js'

import type { CreateUserIf, CreateUserRequest } from '../../user/user'

import type { log } from '../../log.js'
import type { AuthTokenConfig, JwtIf } from '../../auth/auth-token.js'
import type { SignedInUser } from '../../user/signed-in-user.js'

export async function createUser(
  jwtIf: JwtIf,
  createUserIf: CreateUserIf,
  request: CreateUserRequest,
  authTokenConfig: AuthTokenConfig,
  log: log,
): Promise<SignedInUser> {
  log('INFO', 'create user with role', request.role)
  const user = await createUserIf.insertUser({
    role: request.role,
    username: request.passwordSignInMethod.username,
  })
  await signInMethodService.addPasswordSignInMethod(
    createUserIf.addPasswordUserIf,
    user.id,
    request.passwordSignInMethod.password,
    log,
  )
  const { refresh, auth } = await authTokenService.createTokens(
    jwtIf,
    createUserIf.insertRefreshToken,
    user,
    authTokenConfig,
  )
  log('INFO', 'created user', user.id)
  return {
    refreshToken: refresh,
    authToken: auth,
    user,
  }
}
