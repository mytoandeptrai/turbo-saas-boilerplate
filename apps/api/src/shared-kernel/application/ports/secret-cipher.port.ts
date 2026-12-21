export const SECRET_CIPHER = Symbol('SECRET_CIPHER')

/** Encrypts secrets (API keys, upstream credentials) before they are stored */
export interface SecretCipher {
  encrypt(plain: string): string
  /** @throws when the value was tampered with or encrypted with another key */
  decrypt(encrypted: string): string
}
