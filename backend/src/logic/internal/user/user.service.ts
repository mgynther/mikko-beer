import type { User } from '../../user/user.js'

import { invalidCredentialsError, userNotFoundError } from '../../errors.js'
import type { log } from '../../log.js'

export async function findUserById(
  findUserById: (userId: string) => Promise<User | undefined>,
  userId: string,
  log: log,
): Promise<User> {
  log('INFO', 'find user', userId)
  const user = await findUserById(userId)
  if (user === undefined) {
    throw userNotFoundError(userId)
  }
  return user
}

export async function listUsers(
  listUsers: () => Promise<User[]>,
  log: log,
): Promise<User[]> {
  log('INFO', 'list users')
  return await listUsers()
}

export async function lockUserById(
  lockUserById: (id: string) => Promise<User | undefined>,
  id: string,
): Promise<User> {
  const user = await lockUserById(id)
  if (user === undefined) {
    throw invalidCredentialsError
  }
  return user
}

export async function deleteUserById(
  deleteUserById: (id: string) => Promise<void>,
  id: string,
  log: log,
): Promise<void> {
  log('INFO', 'delete user', id)
  await deleteUserById(id)
}
