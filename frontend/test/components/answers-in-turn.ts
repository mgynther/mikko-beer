// A request answered by each of the answers in turn: an error is a request
// that failed, anything else is what the request returned. Every call is
// recorded, the failed ones too.
export function answersInTurn<P, R>(
  record: (params: P) => void,
  answers: Array<R | Error>,
): (params: P) => Promise<R> {
  let index = 0
  return (params: P): Promise<R> => {
    record(params)
    const answer = answers[index]
    index += 1
    if (answer instanceof Error) return Promise.reject(answer)
    return Promise.resolve(answer)
  }
}
