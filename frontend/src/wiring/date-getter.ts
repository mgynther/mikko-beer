export function getDate(): Date {
  return new Date()
}

export function getNextMonthDate(now: Date): Date {
  return new Date(now.getFullYear(), now.getMonth() + 1, 1)
}
