---
paths:
  - packages/database/**
---

# Database Package Rules (`@workspace/database`)

Rules for TypeORM entities, migrations, and the package's place in the monorepo.

## Tech Stack

- **ORM**: TypeORM
- **Driver**: PostgreSQL via `pg`
- **Migrations**: TypeORM migrations run by `scripts/migrate.ts` (`synchronize` is always off)
- **Build**: `tsdown`
- **Language**: TypeScript (ESM, decorators)

## Structure

```
packages/database/
├── src/
│   ├── entities/                # One `*.entity.ts` per table, plus enums and column transformers
│   ├── migrations/              # Migration classes; `index.ts` lists them oldest first
│   ├── data-source.ts           # createDataSource / createDataSourceOptions
│   ├── types.ts                 # Compatibility aliases (UserDatabase, InsertTodo, …)
│   └── index.ts                 # Package entry
└── scripts/
    ├── migrate.ts               # run / generate / revert / reset / check
    └── seed.ts
```

## Schema Change Workflow

```bash
# 1. Edit or add an entity under packages/database/src/entities
# 2. Generate a migration from the entity/database diff and review the SQL
pnpm --filter @workspace/database db:migrate:generate AddSomething
# 3. Apply it, then confirm entities and database agree
pnpm --filter @workspace/database db:migrate
pnpm --filter @workspace/database db:schema:check
# 4. Rebuild the package for downstream consumers
pnpm --filter @workspace/database build
```

## Rules

- Entities are the single source of truth for tables and enums; table and column names are snake_case
- Every schema change ships as a migration; never enable `synchronize`
- `bigint` columns use `bigintTransformer` so application code sees native `bigint`
- Keep Better Auth–compatible field names on identity tables
- Export type aliases from `src/types.ts` when application code needs Insert/Select shapes
- Rebuild `@workspace/database` before consuming new types in `apps/api`

## Prohibited

- Business logic inside this package
- Hard-coded connection strings in entities or config
- Editing a migration that has already been applied to a shared database
