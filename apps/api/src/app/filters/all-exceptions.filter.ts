import {
  Catch,
  ConflictException,
  HttpException,
  HttpStatus,
  Logger,
  Optional,
  Inject,
  UnprocessableEntityException,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { ClsService } from 'nestjs-cls'
import { QueryFailedError } from 'typeorm'

import { ProblemDetailsFilter } from '@/app/filters/problem-details.filter'

import type { Env } from '@/app/config/env.schema'
import type { ProblemDetailsDto } from '@/shared-kernel/infrastructure/dtos/problem-details.dto'
import type { ExceptionFilter, ArgumentsHost } from '@nestjs/common'
import type { Request, Response } from 'express'

/** PostgreSQL SQLSTATE of a failed query, when the driver reported one */
function getSqlState(error: QueryFailedError): string | undefined {
  const { code } = error.driverError as { code?: unknown }
  return typeof code === 'string' ? code : undefined
}

/**
 * Maps a constraint violation to a NestJS HttpException.
 * Returns null for errors that are not the caller's fault.
 */
function mapDatabaseError(sqlState: string | undefined): HttpException | null {
  switch (sqlState) {
    case '23505': {
      // unique constraint violation
      return new ConflictException({
        code: 'RESOURCE_CONFLICT',
        message: 'A resource with the same unique field already exists',
      })
    }
    case '23503': {
      // foreign key constraint violation
      return new UnprocessableEntityException({
        code: 'RESOURCE_CONFLICT',
        message: 'Referenced resource does not exist',
      })
    }
    case '23502': {
      // null constraint violation
      return new UnprocessableEntityException({
        code: 'RESOURCE_CONFLICT',
        message: 'A required field is missing',
      })
    }
    default: {
      return null
    }
  }
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name)

  constructor(
    @Optional() private readonly cls?: ClsService,
    @Optional()
    @Inject(ProblemDetailsFilter)
    private readonly problemDetailsFilter?: ProblemDetailsFilter,
    @Optional() private readonly configService?: ConfigService<Env, true>,
  ) {}

  catch(exception: unknown, host: ArgumentsHost) {
    const context = host.switchToHttp()
    const response = context.getResponse<Response>()
    const request = context.getRequest<Request>()

    // For HTTP exceptions, delegate to ProblemDetailsFilter (RFC 9457 format)
    if (exception instanceof HttpException && this.problemDetailsFilter) {
      return this.problemDetailsFilter.catch(exception, host)
    }

    // Map constraint violations to an appropriate HttpException, then re-delegate
    if (exception instanceof QueryFailedError && this.problemDetailsFilter) {
      const sqlState = getSqlState(exception)
      const httpException = mapDatabaseError(sqlState)
      if (httpException) {
        this.logger.warn(`[DB] code=${sqlState} message=${exception.message}`)
        return this.problemDetailsFilter.catch(httpException, host)
      }
    }

    // Only handle non-HTTP exceptions (system errors)
    const status = HttpStatus.INTERNAL_SERVER_ERROR

    // Get error message
    const isProduction = this.configService?.get('NODE_ENV', { infer: true }) === 'production'
    let message = 'Internal server error'
    if (exception instanceof Error) {
      message = isProduction ? 'The server encountered an unexpected error' : exception.message
    }

    // Get tracing IDs
    const requestId = this.cls?.getId()
    const correlationId = this.cls?.get<string>('correlationId')
    const traceId = this.cls?.get<string>('traceId')

    // Build Problem Details response (RFC 9457 format)
    const baseUrl =
      this.configService?.get('API_BASE_URL', { infer: true }) ?? 'https://api.example.com'
    const problemDetails: ProblemDetailsDto = {
      type: `${baseUrl}/errors/internal-server-error`,
      title: 'Internal Server Error',
      status,
      instance: request.url,
      request_id: requestId,
      correlation_id: correlationId,
      trace_id: traceId,
      timestamp: new Date().toISOString(),
      code: 'INTERNAL_SERVER_ERROR',
      detail: message,
    }

    // Build trace prefix for log message
    const tracePrefix = this.buildTracePrefix(requestId, correlationId, traceId)

    // Log full error stack
    const logMessage = `${tracePrefix}${request.method} ${request.url} ${status}`
    if (exception instanceof Error) {
      this.logger.error(logMessage, exception.stack)
    } else {
      this.logger.error(logMessage, JSON.stringify(exception))
    }

    // Set response headers (RFC 9457 recommended media type)
    response.setHeader('Content-Type', 'application/problem+json')
    // Prevent browsers from caching error responses
    response.setHeader('Cache-Control', 'no-store')

    response.status(status).json(problemDetails)
  }

  /**
   * Build trace ID prefix
   */
  private buildTracePrefix(requestId?: string, correlationId?: string, traceId?: string): string {
    const parts: string[] = []

    if (requestId) {
      parts.push(`req:${requestId}`)
    }
    if (correlationId) {
      parts.push(`corr:${correlationId}`)
    }
    if (traceId) {
      parts.push(`trace:${traceId}`)
    }

    return parts.length > 0 ? `[${parts.join('|')}] ` : ''
  }
}
