import { suite, test } from '../../../test.js'

import { userNotFoundError } from '../../../../src/logic/errors.js'
import * as userService from '../../../../src/logic/internal/user/user.service.js'

import { dummyLog as log } from '../../dummy-log.js'
import { expectReject } from '../../controller-error-helper.js'

suite('user service unit tests', () => {
  test('fail to find user that does not exist', async () => {
    const id = 'a52a35af-060a-4f43-ae00-c3d0dbaa8e6f'
    await expectReject(async () => {
      await userService.findUserById(async () => undefined, id, log)
    }, userNotFoundError(id))
  })
})
