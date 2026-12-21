export class OperatorSuspensionError extends Error {
  constructor() {
    super('The operator business cannot be suspended')
  }
}

export class SmartAccountExistsError extends Error {
  constructor(readonly network: string) {
    super(`A smart account already exists on ${network}`)
  }
}
