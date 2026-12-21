export class ProductHiddenError extends Error {
  constructor() {
    super('This product was hidden by the marketplace admin')
  }
}
