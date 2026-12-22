export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'RATE_LIMITED'
  | 'CONFIGURATION_ERROR'
  | 'METADATA_UNAVAILABLE'
  | 'METADATA_PARSE_ERROR'
  | 'D365_UPSTREAM_ERROR'
  | 'D365_AUTH_ERROR'
  | 'AI_UNAVAILABLE'
  | 'AI_AUTH_ERROR'
  | 'AI_MODEL_ERROR'
  | 'AI_RATE_LIMITED'
  | 'AI_QUOTA_EXHAUSTED'
  | 'AI_CONTEXT_LENGTH'
  | 'AI_INVALID_RESPONSE'
  | 'ERP_EVIDENCE_UNAVAILABLE'
  | 'TOOL_ERROR'
  | 'CONFLICT'
  | 'INTERNAL_ERROR';

export class AppError extends Error {
  readonly status: number;
  readonly code: ErrorCode;
  readonly publicMessage: string;
  readonly details?: Record<string, unknown>;
  readonly retryAfterSeconds?: number;

  constructor(options: {
    status: number;
    code: ErrorCode;
    publicMessage: string;
    message?: string;
    details?: Record<string, unknown>;
    retryAfterSeconds?: number;
    cause?: unknown;
  }) {
    super(options.message ?? options.publicMessage, { cause: options.cause });
    this.name = 'AppError';
    this.status = options.status;
    this.code = options.code;
    this.publicMessage = options.publicMessage;
    this.details = options.details;
    this.retryAfterSeconds = options.retryAfterSeconds;
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super({ status: 400, code: 'VALIDATION_ERROR', publicMessage: message, details });
    this.name = 'ValidationError';
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Authentication is required.') {
    super({ status: 401, code: 'UNAUTHORIZED', publicMessage: message });
    this.name = 'UnauthorizedError';
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'You do not have permission to perform this action.') {
    super({ status: 403, code: 'FORBIDDEN', publicMessage: message });
    this.name = 'ForbiddenError';
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'The requested resource was not found.') {
    super({ status: 404, code: 'NOT_FOUND', publicMessage: message });
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super({ status: 409, code: 'CONFLICT', publicMessage: message });
    this.name = 'ConflictError';
  }
}

export class RateLimitError extends AppError {
  constructor(retryAfterSeconds: number, message = 'Too many requests. Please try again shortly.') {
    super({
      status: 429,
      code: 'RATE_LIMITED',
      publicMessage: message,
      retryAfterSeconds: Math.max(1, Math.ceil(retryAfterSeconds)),
    });
    this.name = 'RateLimitError';
  }
}

/**
 * The model did not produce a usable, allowlisted tool action and no verified
 * ERP evidence was collected. The browser can distinguish this from an ERP
 * outage, an authentication failure and a local-model failure.
 */
export class EvidenceError extends AppError {
  constructor(message = 'I could not retrieve verified ERP data for that question. Please try again or rephrase it.', details?: Record<string, unknown>) {
    super({
      status: 502,
      code: 'ERP_EVIDENCE_UNAVAILABLE',
      publicMessage: message,
      message,
      details,
    });
    this.name = 'EvidenceError';
  }
}

export class ConfigurationError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super({ status: 503, code: 'CONFIGURATION_ERROR', publicMessage: message, details });
    this.name = 'ConfigurationError';
  }
}

export class MetadataError extends AppError {
  constructor(message: string, options: { code?: 'METADATA_UNAVAILABLE' | 'METADATA_PARSE_ERROR'; cause?: unknown } = {}) {
    super({
      status: 503,
      code: options.code ?? 'METADATA_UNAVAILABLE',
      publicMessage: message,
      cause: options.cause,
    });
    this.name = 'MetadataError';
  }
}

export class D365Error extends AppError {
  constructor(options: {
    upstreamStatus?: number;
    code?: 'D365_UPSTREAM_ERROR' | 'D365_AUTH_ERROR';
    publicMessage: string;
    message?: string;
    details?: Record<string, unknown>;
    cause?: unknown;
  }) {
    const status = options.upstreamStatus === 401 || options.upstreamStatus === 403 ? 502 : 502;
    super({
      status,
      code: options.code ?? 'D365_UPSTREAM_ERROR',
      publicMessage: options.publicMessage,
      message: options.message,
      details: options.details,
      cause: options.cause,
    });
    this.name = 'D365Error';
  }
}

export class AIProviderError extends AppError {
  constructor(options: {
    code:
      | 'AI_UNAVAILABLE'
      | 'AI_AUTH_ERROR'
      | 'AI_MODEL_ERROR'
      | 'AI_RATE_LIMITED'
      | 'AI_QUOTA_EXHAUSTED'
      | 'AI_CONTEXT_LENGTH'
      | 'AI_INVALID_RESPONSE';
    publicMessage: string;
    message?: string;
    retryAfterSeconds?: number;
    details?: Record<string, unknown>;
    cause?: unknown;
  }) {
    const status =
      options.code === 'AI_RATE_LIMITED' || options.code === 'AI_QUOTA_EXHAUSTED' ? 429 : 502;
    super({
      status,
      code: options.code,
      publicMessage: options.publicMessage,
      message: options.message,
      retryAfterSeconds: options.retryAfterSeconds,
      details: options.details,
      cause: options.cause,
    });
    this.name = 'AIProviderError';
  }
}

export interface PublicErrorBody {
  error: {
    code: ErrorCode;
    message: string;
    details?: Record<string, unknown>;
    retryAfterSeconds?: number;
  };
}

/**
 * Converts any thrown value to a safe, user-facing error body. Internal
 * details, stack traces and upstream secrets are never included.
 */
export function toPublicError(error: unknown): { status: number; body: PublicErrorBody } {
  if (error instanceof AppError) {
    return {
      status: error.status,
      body: {
        error: {
          code: error.code,
          message: error.publicMessage,
          ...(error.details ? { details: error.details } : {}),
          ...(error.retryAfterSeconds ? { retryAfterSeconds: error.retryAfterSeconds } : {}),
        },
      },
    };
  }

  return {
    status: 500,
    body: {
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An unexpected error occurred. Please try again.',
      },
    },
  };
}

function errorName(error: unknown): string | undefined {
  return typeof error === 'object' && error !== null && 'name' in error
    ? String((error as { name?: unknown }).name ?? '')
    : undefined;
}

/**
 * Both a user cancellation and an `AbortSignal.timeout()` rejection are abort
 * events at the transport layer. Node names them `AbortError` and
 * `TimeoutError` respectively; treating the latter as a generic network error
 * causes pointless retries and misleading `AI_UNAVAILABLE` responses.
 */
export function isAbortError(error: unknown): boolean {
  const name = errorName(error);
  return name === 'AbortError' || name === 'TimeoutError';
}

/** True only for an `AbortSignal.timeout()` rejection, not a user cancellation. */
export function isTimeoutError(error: unknown): boolean {
  return errorName(error) === 'TimeoutError';
}
