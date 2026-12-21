export const UNIT_OF_WORK = Symbol('UNIT_OF_WORK')

/**
 * Runs a use case that spans several contexts in one database transaction.
 * Repositories called inside `work` join the transaction; a thrown error rolls it back.
 */
export interface UnitOfWork {
  run<T>(work: () => Promise<T>): Promise<T>
}
