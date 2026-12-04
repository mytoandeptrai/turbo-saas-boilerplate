/** The provider could not be reached or refused the request. */
export class LlmTransportError extends Error {
  override readonly name = 'LlmTransportError'

  constructor(
    message: string,
    readonly status: number | null,
  ) {
    super(message)
  }
}
