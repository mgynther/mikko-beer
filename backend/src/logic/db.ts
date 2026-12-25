export type LockId = (id: string) => Promise<string | undefined>
export type LockIds = (ids: string[]) => Promise<string[]>

// Keeps every other edit of a hierarchy waiting until the transaction ends. A
// cycle is a property of all the relationships, so a check is only sound if no
// other edit can write between the read and the write it guards. Taken first,
// before any entity is locked: taken after a parent is, it deadlocks against
// an edit that holds it and waits for that parent.
export type LockRelationships = () => Promise<void>
