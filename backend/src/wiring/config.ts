import { config as databaseConfig } from '../data/config.js'
import type { DatabaseConfig } from '../data/database-config.js'
import { getEnvVariable } from '../env-helper.js'
import { parseAuthTokenSecret, parseExpiryDurationMin } from './parse.js'
import { passwordHashParameters } from './password-hash-parameters.js'
import type { ScryptParameters } from '../crypto/scrypt-parameters.js'

export interface Config {
  readonly generateInitialAdmin: boolean
  readonly port: number
  readonly authTokenSecret: string
  readonly authTokenExpiryDurationMin: number
  readonly database: DatabaseConfig
  readonly passwordHashParameters: ScryptParameters
}

export const config: Config = Object.freeze({
  generateInitialAdmin: getEnvVariable('GENERATE_INITIAL_ADMIN') === 'true',
  port: parseInt(getEnvVariable('PORT'), 10),
  authTokenSecret: parseAuthTokenSecret(getEnvVariable('AUTH_TOKEN_SECRET')),
  authTokenExpiryDurationMin: parseExpiryDurationMin(
    getEnvVariable('AUTH_TOKEN_EXPIRY_DURATION_MIN'),
  ),
  database: Object.freeze(databaseConfig),
  passwordHashParameters: Object.freeze(passwordHashParameters),
})
