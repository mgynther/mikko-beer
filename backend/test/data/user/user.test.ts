import {
  suite,
  test,
  before,
  beforeEach,
  after,
  afterEach,
} from '../../test.js'

import { assertLockHoldsOffWrite } from '../lock.js'
import { TestContext } from '../test-context.js'
import type { NewUser, User } from '../../../src/data/user/user.repository.js'
import * as userRepository from '../../../src/data/user/user.repository.js'
import type { Transaction } from '../../../src/data/database.js'
import { assertDeepEqual, assertEqual } from '../../assert.js'

suite('user tests', () => {
  const ctx = new TestContext()

  before(ctx.before)
  beforeEach(ctx.beforeEach)

  after(ctx.after)
  afterEach(ctx.afterEach)

  const user: NewUser = {
    username: 'user',
    role: 'admin',
  }

  async function insertUser(): Promise<User> {
    return await ctx.db.executeReadWriteTransaction(async (trx) => {
      return await userRepository.insertUser(trx, { ...user })
    })
  }

  test('insert user', async () => {
    const insertedUser = await insertUser()
    assertEqual(insertedUser.username, user.username)
    assertEqual(insertedUser.role, user.role)
  })

  test('find user', async () => {
    const insertedUser = await insertUser()
    const foundUser = await userRepository.findUserById(ctx.db, insertedUser.id)
    assertDeepEqual(foundUser, insertedUser)
  })

  test('do not find user that does not exist', async () => {
    const userId = '35370921-5d47-4274-a5cc-9fe0246d74e5'
    const foundUser = await userRepository.findUserById(ctx.db, userId)
    assertEqual(foundUser, undefined)
  })

  test('list users', async () => {
    const insertedUser = await insertUser()
    const users = await userRepository.listUsers(ctx.db)
    assertDeepEqual(users, [insertedUser])
  })

  test('list users by username', async () => {
    const [matti, liisa] = await ctx.db.executeReadWriteTransaction(
      async (trx) => [
        await userRepository.insertUser(trx, {
          username: 'matti',
          role: 'viewer',
        }),
        await userRepository.insertUser(trx, {
          username: 'liisa',
          role: 'admin',
        }),
      ],
    )
    const users = await userRepository.listUsers(ctx.db)
    assertDeepEqual(users, [liisa, matti])
  })

  test('do not list users when there are none', async () => {
    const users = await userRepository.listUsers(ctx.db)
    assertDeepEqual(users, [])
  })

  test('lock user by id', async () => {
    const insertedUser = await insertUser()
    await assertLockHoldsOffWrite(
      ctx.db,
      async (trx: Transaction) => {
        assertDeepEqual(
          await userRepository.lockUserById(trx, insertedUser.id),
          insertedUser,
        )
      },
      async (trx: Transaction) =>
        await userRepository.deleteUserById(trx, insertedUser.id),
    )
  })

  test('lock user that does not exist by id', async () => {
    await insertUser()
    const result = await ctx.db.executeReadWriteTransaction(
      async (trx) =>
        await userRepository.lockUserById(
          trx,
          '93ef3418-e560-46a2-85ec-eb89927ac605',
        ),
    )
    assertEqual(result, undefined)
  })

  test('lock user by username', async () => {
    const insertedUser = await insertUser()
    await assertLockHoldsOffWrite(
      ctx.db,
      async (trx: Transaction) => {
        assertDeepEqual(
          await userRepository.lockUserByUsername(trx, insertedUser.username),
          insertedUser,
        )
      },
      async (trx: Transaction) =>
        await userRepository.deleteUserById(trx, insertedUser.id),
    )
  })

  test('lock user that does not exist by username', async () => {
    await insertUser()
    const result = await ctx.db.executeReadWriteTransaction(
      async (trx) => await userRepository.lockUserByUsername(trx, 'other'),
    )
    assertEqual(result, undefined)
  })

  test('delete user', async () => {
    const insertedUser = await insertUser()
    await ctx.db.executeReadWriteTransaction(async (trx) => {
      await userRepository.deleteUserById(trx, insertedUser.id)
    })
    const foundUser = await userRepository.findUserById(ctx.db, insertedUser.id)
    assertEqual(foundUser, undefined)
  })
  test('delete the given user only', async () => {
    const [matti, liisa] = await ctx.db.executeReadWriteTransaction(
      async (trx) => [
        await userRepository.insertUser(trx, {
          username: 'matti',
          role: 'viewer',
        }),
        await userRepository.insertUser(trx, {
          username: 'liisa',
          role: 'viewer',
        }),
      ],
    )
    await ctx.db.executeReadWriteTransaction(async (trx) => {
      await userRepository.deleteUserById(trx, matti.id)
    })
    const users = await userRepository.listUsers(ctx.db)
    assertDeepEqual(users, [liisa])
  })
})
