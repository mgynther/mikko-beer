export function selectedTab<T extends string>(
  value: string | undefined,
  tabs: Array<{ value: T }>,
  fallback: T,
): T {
  return tabs.find((tab) => tab.value === value)?.value ?? fallback
}
