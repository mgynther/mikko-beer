import { v4 as uuidv4 } from 'uuid'

import type { Config } from './config.js'
import type { log } from '../console/log.js'
import type { Database } from '../data/database.js'
import * as userRepository from '../data/user/user.repository.js'
import type { NewUser, User } from '../logic/user/user.js'
import type { AuthTokenConfig } from '../logic/auth/auth-token.js'
import { createInitialUser } from '../logic/app-initial-user.js'
import { createAddPasswordUserIf } from './user/sign-in-method/sign-in-method-helper.js'
import { jwtIf } from './authentication/jwt-helper.js'

export interface StartResult {
  authToken: string
  userId: string
}

export async function createInitialUserIfNone(
  db: Database,
  config: Config,
  log: log,
): Promise<StartResult> {
  const startResult: StartResult = {
    authToken: '',
    userId: '',
  }
  // Read outside the transaction that creates the admin, so two instances
  // starting together on an empty database could each create one. Initial
  // setup starts a single instance.
  const users = await userRepository.listUsers(db)
  if (users.length > 0) {
    return startResult
  }
  if (!config.generateInitialAdmin) {
    log(
      'WARN',
      'No users and generating the initial admin is off, so nobody can sign in',
    )
    return startResult
  }
  log('INFO', 'No users. Creating initial admin')
  const adminUsername = uuidv4()
  const adminPassword = uuidv4()
  await db.executeReadWriteTransaction(async (trx): Promise<void> => {
    const authTokenConfig: AuthTokenConfig = {
      secret: config.authTokenSecret,
      expiryDurationMin: config.authTokenExpiryDurationMin,
    }
    const user = await createInitialUser(
      jwtIf,
      async (newUser: NewUser): Promise<User> =>
        await userRepository.insertUser(trx, newUser),
      createAddPasswordUserIf(trx, config.passwordHashParameters),
      { username: adminUsername, password: adminPassword },
      authTokenConfig,
      uuidv4(),
      log,
    )
    startResult.authToken = user.authToken.authToken
    startResult.userId = user.user.id
  })
  log(
    'INFO',
    `Created initial user "${adminUsername}" with password "${
      adminPassword
    }". Please change the password a.s.a.p.`,
  )
  return startResult
}
