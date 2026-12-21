import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'

import { Inject, Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'

import type { Env } from '@/app/config/env.schema'
import type { SecretCipher } from '@/shared-kernel/application/ports/secret-cipher.port'

const VERSION = 'v1'
const IV_BYTES = 12

/** AES-256-GCM; the stored value is `v1.<iv>.<tag>.<ciphertext>`, each part base64url */
@Injectable()
export class AesSecretCipher implements SecretCipher {
  readonly #key: Buffer

  constructor(@Inject(ConfigService) config: ConfigService<Env, true>) {
    this.#key = createHash('sha256')
      .update(config.get('ENCRYPTION_KEY', { infer: true }))
      .digest()
  }

  encrypt(plain: string): string {
    const iv = randomBytes(IV_BYTES)
    const cipher = createCipheriv('aes-256-gcm', this.#key, iv)
    const data = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()])
    return [
      VERSION,
      ...[iv, cipher.getAuthTag(), data].map((part) => part.toString('base64url')),
    ].join('.')
  }

  decrypt(encrypted: string): string {
    const [version, iv, tag, data] = encrypted.split('.')
    if (version !== VERSION || !iv || !tag || data === undefined) {
      throw new Error('Unsupported secret format')
    }
    const decipher = createDecipheriv('aes-256-gcm', this.#key, Buffer.from(iv, 'base64url'))
    decipher.setAuthTag(Buffer.from(tag, 'base64url'))
    return Buffer.concat([
      decipher.update(Buffer.from(data, 'base64url')),
      decipher.final(),
    ]).toString('utf8')
  }
}
