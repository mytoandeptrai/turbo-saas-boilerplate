export class InsufficientCreditsError extends Error {
  constructor() {
    super('Insufficient credits')
  }
}

export class OutOfStockError extends Error {
  constructor(readonly productName: string) {
    super(`"${productName}" is out of stock`)
  }
}

export class DuplicateTransactionError extends Error {
  constructor() {
    super('Transaction already recorded')
  }
}

export class InvalidOrderStateError extends Error {
  constructor() {
    super('Order is not in the expected state')
  }
}
