export function parseExpiryDurationMin(strDurationMin: string): number {
  if (!/^[0-9]+$/v.test(strDurationMin)) {
    throw new Error(`invalid expiry duration ${strDurationMin}`)
  }
  return parseInt(strDurationMin, 10)
}

const MIN_SECRET_LENGTH = 32

// Catches a secret left short by mistake. Length says nothing about how
// random the secret is, so a long enough one is not thereby a good one.
export function parseAuthTokenSecret(secret: string): string {
  if (secret.length < MIN_SECRET_LENGTH) {
    throw new Error(
      `auth token secret is shorter than ${MIN_SECRET_LENGTH} characters`,
    )
  }
  return secret
}
