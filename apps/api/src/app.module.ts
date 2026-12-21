import { Module } from '@nestjs/common'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { APP_GUARD } from '@nestjs/core'
import { EventEmitterModule } from '@nestjs/event-emitter'
import { ScheduleModule } from '@nestjs/schedule'
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler'
import { ClsModule } from 'nestjs-cls'

import { createClsConfig } from '@/app/config/cls.config'
import { validateEnv } from '@/app/config/env.schema'
import { DatabaseModule } from '@/app/database/database.module'
import { DomainEventsModule } from '@/app/events/domain-events.module'
import { FeatureGuard } from '@/app/features/feature.guard'
import { FeaturesModule } from '@/app/features/features.module'
import { AllExceptionsFilter } from '@/app/filters/all-exceptions.filter'
import { ProblemDetailsFilter } from '@/app/filters/problem-details.filter'
import { ThrottlerExceptionFilter } from '@/app/filters/throttler-exception.filter'
import { CorrelationIdInterceptor } from '@/app/interceptors/correlation-id.interceptor'
import { RequestContextInterceptor } from '@/app/interceptors/request-context.interceptor'
import { TraceContextInterceptor } from '@/app/interceptors/trace-context.interceptor'
import { LoggerModule } from '@/app/logger/logger.module'
import { ETagMiddleware } from '@/app/middleware/etag.middleware'
import { AnalyticsModule } from '@/modules/analytics/analytics.module'
import { ArticleModule } from '@/modules/article/article.module'
import { AuditLogModule } from '@/modules/audit-log/audit-log.module'
import { AuthModule } from '@/modules/auth/auth.module'
import { JwtAuthGuard } from '@/modules/auth/presentation/guards/jwt-auth.guard'
import { RolesGuard } from '@/modules/auth/presentation/guards/roles.guard'
import { CacheModule } from '@/modules/cache/cache.module'
import { CatalogModule } from '@/modules/catalog/catalog.module'
import { CommerceModule } from '@/modules/commerce/commerce.module'
import { CreditModule } from '@/modules/credit/credit.module'
import { GatewayModule } from '@/modules/gateway/gateway.module'
import { HealthModule } from '@/modules/health/health.module'
import { IdentityModule } from '@/modules/identity/identity.module'
import { LedgerModule } from '@/modules/ledger/ledger.module'
import { MerchantModule } from '@/modules/merchant/merchant.module'
import { OrderModule } from '@/modules/order/order.module'
import { PaymentModule } from '@/modules/payment/payment.module'
import { ScheduledTasksModule } from '@/modules/scheduled-tasks/scheduled-tasks.module'
import { SourcingModule } from '@/modules/sourcing/sourcing.module'
import { TodoModule } from '@/modules/todo/todo.module'
import { UploadModule } from '@/modules/upload/upload.module'

import type { Env } from '@/app/config/env.schema'
import type { NestModule, MiddlewareConsumer } from '@nestjs/common'

/**
 * Root module: assembles all feature modules and infrastructure
 *
 * Architecture notes:
 * - Based on Modular Layered Architecture
 * - Incorporates the Dependency Inversion Principle (DIP)
 * - Uses DDD (Domain-Driven Design) on demand
 */
@Module({
  imports: [
    // Config module: global environment variable management
    ConfigModule.forRoot({
      isGlobal: true, // make ConfigService available throughout the application
      envFilePath: ['.env'],
      validate: validateEnv, // validate environment variables with Zod
      cache: true, // cache environment variables for improved performance
    }),
    // CLS module: request context management (Request ID, tracing, etc.)
    ClsModule.forRoot(createClsConfig()),
    // Schedule module: cron jobs and task scheduling
    ScheduleModule.forRoot(),
    // Logger module: high-performance structured logging (Pino)
    LoggerModule,
    // Event module: domain events and integration events
    EventEmitterModule.forRoot({
      wildcard: true, // support wildcard event listeners (e.g. 'user.*')
      delimiter: '.', // event name delimiter
      maxListeners: 10, // maximum listeners per event
      verboseMemoryLeak: true, // warn when maxListeners is exceeded
      ignoreErrors: false, // do not suppress errors from event handlers
    }),
    // Database module: global TypeORM DataSource
    DatabaseModule,
    // Domain events module: global domain event publisher
    DomainEventsModule,
    // Rate limiting module: prevent API abuse (read from env vars; unlimited by default locally)
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService<Env, true>) => [
        {
          ttl: configService.get('THROTTLE_TTL', { infer: true }),
          limit: configService.get('THROTTLE_LIMIT', { infer: true }),
        },
      ],
      inject: [ConfigService],
    }),
    // Feature flags: hide capabilities that are out of scope for the current phase
    FeaturesModule,
    HealthModule, // health check module
    AuditLogModule, // audit log module (global)
    // Business modules
    TodoModule, // Todo module (anemic model example)
    CacheModule, // Cache module (thin application layer example)
    ArticleModule, // Article module (rich model DDD example)
    AuthModule, // Auth module (authentication + DDD example)
    IdentityModule, // Identity module (user identity shared subdomain, @Global)
    OrderModule, // Order module (rich model DDD + 4 advanced HTTP features)
    // Agent data marketplace, one module per bounded context
    PaymentModule, // Signet (@Global: SIGNET_CLIENT, FACILITATOR_PORT, SECRET_CIPHER)
    MerchantModule, // businesses and smart accounts (@Global: MERCHANT_PORT)
    SourcingModule, // data providers and datasets (@Global: SOURCING_PORT)
    CatalogModule, // products and discovery (@Global: CATALOG_PORT)
    LedgerModule, // transactions, fees, reports, payouts (@Global: LEDGER_PORT)
    CreditModule, // prepaid credit wallets (@Global: CREDIT_PORT)
    CommerceModule, // physical goods orders
    GatewayModule, // x402 pay-per-call gateway
    ScheduledTasksModule, // Scheduled tasks (cron, interval, timeout examples)
    UploadModule, // File upload (Multer + local storage)
    AnalyticsModule, // Analytics dashboard data endpoints
  ],
  providers: [
    // Global guards (order matters: feature flags, JWT, then roles, then throttler)
    { provide: APP_GUARD, useClass: FeatureGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    // Exception filters (require ClsService injection)
    AllExceptionsFilter,
    ProblemDetailsFilter,
    ThrottlerExceptionFilter,
    // Interceptors (require ClsService injection)
    RequestContextInterceptor,
    CorrelationIdInterceptor,
    TraceContextInterceptor,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // Register global middleware
    consumer
      .apply(ETagMiddleware) // ETag and 304 Not Modified support
      .forRoutes('{*path}') // apply to all routes
  }
}
