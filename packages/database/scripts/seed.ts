#!/usr/bin/env node

/**
 * Database seed script
 *
 * Creates fixed test accounts (admin, user, merchant) and the marketplace demo data
 *
 * Usage: pnpm run db:seed
 */

import 'dotenv/config'
import bcrypt from 'bcrypt'

import { Account, createDataSource, User, UserRole } from '../src/index'
import { seedMarketplace } from './seed-marketplace'

const TEST_ACCOUNTS = [
  {
    email: 'admin@example.com',
    username: 'admin',
    name: 'Admin',
    role: UserRole.ADMIN,
    password: '12345678',
  },
  {
    email: 'user@example.com',
    username: 'user',
    name: 'User',
    role: UserRole.USER,
    password: '12345678',
  },
  {
    email: 'merchant@example.com',
    username: 'merchant',
    name: 'Merchant',
    role: UserRole.USER,
    password: '12345678',
  },
] as const

async function seed() {
  const databaseUrl = process.env['DATABASE_URL']
  if (!databaseUrl) {
    console.error('❌ DATABASE_URL is not configured')
    process.exit(1)
  }

  console.log('🔄 Connecting to database...')

  const dataSource = await createDataSource({ url: databaseUrl }).initialize()
  const { manager } = dataSource

  try {
    for (const account of TEST_ACCOUNTS) {
      console.log(`🔍 Checking account: ${account.email}`)

      const existing = await manager.findOne(User, {
        where: [{ email: account.email }, { username: account.username }],
      })

      if (existing) {
        console.log(`✅ ${account.email} already exists, skipping`)
        continue
      }

      const userId = crypto.randomUUID()
      const passwordHash = await bcrypt.hash(account.password, 10)

      await dataSource.transaction(async (tx) => {
        await tx.insert(User, {
          id: userId,
          name: account.name,
          email: account.email,
          username: account.username,
          displayUsername: account.username,
          role: account.role,
        })
        await tx.insert(Account, {
          id: crypto.randomUUID(),
          userId,
          providerId: 'email',
          accountId: account.email,
          password: passwordHash,
        })
      })

      console.log(`✅ ${account.email} (role: ${account.role}) created successfully`)
    }

    const idOf = async (email: string) =>
      (await manager.findOneOrFail(User, { where: { email }, select: { id: true } })).id
    await seedMarketplace(dataSource, {
      adminId: await idOf('admin@example.com'),
      merchantId: await idOf('merchant@example.com'),
      userId: await idOf('user@example.com'),
    })
  } catch (error) {
    console.error('❌ Seed failed:', error)
    process.exit(1)
  } finally {
    await dataSource.destroy()
    console.log('🔒 Database connection closed')
  }
}

await seed()
