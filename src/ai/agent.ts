import { randomUUID } from 'node:crypto';
import type { AppConfig } from '../config';
import { EvidenceError, isAbortError } from '../errors';
import type { Logger } from '../logger';
import { AttachmentCollector, type Attachment, type DataContextEntry, type SourceReference } from './attachments';
import { formatBusinessContext, toModelEvidence } from './business';
import {
  classifyQuestionIntent,
  detectListIntent,
  detectNamedSearchIntent,
  type ListIntent,
  type NamedSearchIntent,
} from './intent';
import { buildSystemPrompt } from './prompt';
import { status, TOOL_PHASE, type AgentStatus } from './status';
import { buildToolActionInstruction, parseToolAction, validateToolArguments } from './tool-actions';
import type { ToolRegistry, ToolResult } from './tools';
import type {
  AICompletion,
  AIModelOverride,
  AIProvider,
  AIMessage,
  AIToolCall,
  AIUsage,
  AITask,
  ToolResultMessage,
} from './types';

export interface AgentHistoryMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AgentInput {
  question: string;
  /** Original user wording, before spreadsheet/image text was appended. */
  intentQuestion?: string;
  /** Raw base64 image payloads for vision-capable local models. */
  images?: string[];
  /** Spreadsheet text is already included in the question; this tunes the prompt contract. */
  hasFiles?: boolean;
  history?: AgentHistoryMessage[];
  dataContext?: DataContextEntry[];
  userId: string;
  conversationId?: string;
  locale?: string;
  signal?: AbortSignal;
  emitStatus?: (update: AgentStatus) => void;
  /** Registry profile selected by the browser for this turn. */
  modelOverride?: AIModelOverride;
}

export interface AgentResult {
  content: string;
  attachments: Attachment[];
  sources: SourceReference[];
  dataContext: DataContextEntry[];
  usage?: AIUsage;
  iterations: number;
  toolsUsed: string[];
  durationMs: number;
  model: string;
  provider: string;
  task: AITask;
  fallbackUsed: boolean;
  complete: boolean;
}

const MAX_TOOL_CALLS_PER_STEP = 4;
const MAX_HISTORY_MESSAGE_CHARS = 4_000;
const MAX_FORCED_TOOL_RETRIES = 2;
const MAX_JSON_ACTION_ATTEMPTS = 2;
const MAX_TOOL_ARGUMENT_CHARS = 4_000;
const FALLBACK_MESSAGE =
  'I could not complete the analysis within the allowed time. Please try again, or narrow the period or product.';

function trimContent(value: string, max: number): string {
  return value.length > max ? `${value.slice(0, max)}…` : value;
}

/** Guarantees an explicit business-language partial-data warning in the answer. */
export function withPartialNotice(content: string, sources: SourceReference[], locale?: string): string {
  if (!sources.some((source) => source.complete === false)) return content;
  const note =
    locale === 'ar'
      ? 'تنبيه: تستند النتيجة إلى مراجعة جزئية للسجلات المتاحة.'
      : 'Note: this result is based on a partial review of the available records.';
  return content.includes(note) ? content : `${content}\n\n${note}`;
}

const FORBIDDEN_FOLLOWUP =
  /(يرجى التحقق|التحقق من|تأكد من|مراجعة إعدادات|تزويدي بالبيانات|الفترة الصحيحة|الفترة المطلوبة|مبيعات حديثة|please\s+(?:check|verify|provide)|verify\s+(?:the|that)|check\s+(?:system|settings|configuration|whether|the\s+period)|provide\s+the\s+period)/i;

/**
 * Deterministic answer guard. A small model can still add "please check your
 * settings" after a historical fallback. That would contradict the evidence
 * boundary, so remove those lines and state the actual covered period.
 */
export function guardAnswer(content: string, sources: SourceReference[], locale?: string): string {
  const fallbackNote = sources
    .flatMap((source) => source.notes ?? [])
    .find(
      (note) =>
        /figures below cover all available recorded history/i.test(note) ||
        /most recent recorded periods with data/i.test(note) ||
        /all available recorded history falls in a single recorded period/i.test(note),
    );
  let guarded = withPartialNotice(content, sources, locale);
  if (fallbackNote) {
    const kept = guarded
      .split('\n')
      .filter((line) => !FORBIDDEN_FOLLOWUP.test(line))
      .join('\n')
      .trim();
    guarded = kept || guarded;
    if (/most recent recorded periods with data/i.test(fallbackNote)) {
      const periods = fallbackNote.split('data: ')[1]?.replace(/\.$/, '') ?? '';
      const statement = locale === 'ar'
        ? `الرد مبني على الفترتين المسجلتين المتاحتين فعلياً: ${periods}.`
        : `The comparison covers the two recorded periods with data: ${periods}.`;
      if (!guarded.includes(statement)) guarded = `${guarded}\n\n${statement}`;
    } else if (/single recorded period/i.test(fallbackNote)) {
      const statement = locale === 'ar'
        ? 'تقع كل السجلات المتاحة في فترة مسجلة واحدة، لذلك لا يمكن تحديد زيادة بين فترتين؛ الأرقام المعروضة هي إجماليات تلك الفترة.'
        : 'All available records fall in one recorded period, so no between-period increase can be determined; the figures shown are totals for that period.';
      if (!guarded.includes(statement)) guarded = `${guarded}\n\n${statement}`;
    } else {
      const statement = locale === 'ar'
        ? 'الأرقام المذكورة تغطي كامل السجلات المتاحة فعلياً.'
        : 'These figures cover all available recorded history.';
      if (!guarded.includes(statement)) guarded = `${guarded}\n\n${statement}`;
    }
  }
  const topNNote = sources
    .filter((source) => source.operation === 'inventory_summary')
    .flatMap((source) => source.notes ?? [])
    .find((note) => /Showing the top (\d+) of (\d+) products/i.test(note));
  if (topNNote) {
    const match = /Showing the top (\d+) of (\d+) products/i.exec(topNNote);
    const shown = match?.[1] ?? '';
    const total = match?.[2] ?? '';
    const invalidClaim =
      locale === 'ar'
        ? /(صفر تماماً لـ|جميع المنتجات|كل المنتجات|لا يمكن تحديد|تحتاج إلى مقارنة مخزون تاريخي)/u
        : /(all products|every product|cannot be determined|need historical inventory)/i;
    const kept = guarded
      .split('\n')
      .filter((line) => !invalidClaim.test(line))
      .join('\n')
      .trim();
    guarded = kept || guarded;
    const statement = locale === 'ar'
      ? `القائمة المرفقة تعرض ${shown} منتجاً بمخزون صفري من أصل ${total} منتجاً تم فحصها، ولا يمكن تعميم النتيجة على المنتجات غير المعروضة.`
      : `The attached list shows ${shown} zero-stock products out of ${total} products reviewed; the result cannot be generalised to products not shown.`;
    if (!guarded.includes(statement)) guarded = `${guarded}\n\n${statement}`;
  }
  return guarded;
}

function taskForQuestion(question: string): AITask {
  const normalized = question.toLowerCase();
  if (/root cause|سبب جذري|تحليل السبب/.test(normalized)) return 'root_cause_analysis';
  if (/defect|waste|scrap|reject|عيوب|هالك|فاقد|مرفوض/.test(normalized)) {
    return 'waste_defect_detection';
  }
  if (/efficien|productivity|throughput|كفاءة|إنتاجية|معدل الإنتاج/.test(normalized)) {
    return 'manufacturing_efficiency_analysis';
  }
  if (/manufactur|production|factory|line output|تصنيع|إنتاج|مصنع/.test(normalized)) {
    return 'production_analysis';
  }
  if (/customer|sales|inventory|supplier|order|revenue|مبيعات|مخزون|عميل|مورد|طلب/.test(normalized)) {
    return 'general_question';
  }
  return 'general_question';
}

function errorCategoryOf(error: unknown): string {
  const record = asRecord(error) ?? {};
  const details = asRecord(record.details) ?? {};
  return (
    (typeof details.errorCategory === 'string' ? details.errorCategory : undefined) ??
    (typeof details.reason === 'string' ? details.reason : undefined) ??
    (typeof record.code === 'string' ? record.code : undefined) ??
    (typeof record.name === 'string' ? record.name : 'unknown')
  );
}

function parseToolArguments(raw: string): { value?: Record<string, unknown>; error?: string } {
  const text = raw.trim();
  if (!text) return { value: {} };
  try {
    const parsed = JSON.parse(text) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { error: 'Tool arguments must be a JSON object.' };
    }
    return { value: parsed as Record<string, unknown> };
  } catch {
    return { error: 'Tool arguments were not valid JSON.' };
  }
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

function hasErrorPayload(content: unknown): boolean {
  let value = content;
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value) as unknown;
    } catch {
      return false;
    }
  }
  const record = asRecord(value);
  return Boolean(record && ('error' in record || 'problem' in record));
}

function isEvidenceResult(result: ToolResult | undefined): boolean {
  return Boolean(result && !result.isError && !hasErrorPayload(result.content));
}

function deterministicToolCall(
  question: string,
  listIntent: ListIntent | undefined,
  namedSearchIntent: NamedSearchIntent | undefined,
): { name: string; args: Record<string, unknown> } | undefined {
  if (listIntent) {
    return {
      name: 'list_business_records',
      args: { question, category: listIntent.category, limit: 50 },
    };
  }
  if (namedSearchIntent) {
    return {
      name: 'search_erp_records',
      args: {
        question,
        searchTerm: namedSearchIntent.searchTerm,
        category: namedSearchIntent.category,
        limit: 50,
      },
    };
  }

  const text = question.toLowerCase();
  if (/return|refund|credit\s*note|مرتجع|مرتجعات|ارتجاع|ارجاع|إرجاع/u.test(text)) {
    return { name: 'get_returns_summary', args: { question } };
  }
  if (/stock|inventor|on.hand|availability|مخزون|مستودع|مخازن/u.test(text)) {
    return { name: 'get_inventory_summary', args: { question } };
  }
  if (/customer|client|عميل|عملاء|زبون|زبائن/u.test(text)) {
    return { name: 'list_business_records', args: { question, category: 'customers', limit: 50 } };
  }
  if (/supplier|vendor|مورد|موردين/u.test(text)) {
    return { name: 'list_business_records', args: { question, category: 'suppliers', limit: 50 } };
  }
  if (/product|item|منتج|منتجات|صنف|أصناف/u.test(text)) {
    return { name: 'list_business_records', args: { question, category: 'products', limit: 50 } };
  }
  if (/sale|revenue|order|invoice|مبيعات|فاتورة|فاتور/u.test(text)) {
    return { name: 'get_sales_summary', args: { question } };
  }
  return undefined;
}

function safeEmit(
  emit: ((update: AgentStatus) => void) | undefined,
  update: AgentStatus,
): void {
  if (!emit) return;
  try {
    emit(update);
  } catch {
    // A broken progress listener must never break the answer.
  }
}

export class Agent {
  readonly model: string;

  constructor(
    private readonly provider: AIProvider,
    private readonly tools: ToolRegistry,
    private readonly config: AppConfig,
    private readonly logger: Logger,
  ) {
    this.model = provider.model;
  }

  async run(input: AgentInput): Promise<AgentResult> {
    const started = Date.now();
    const requestId = randomUUID();
    const diagnosticsEnabled = this.config.ai.diagnosticsEnabled && this.config.env !== 'production';
    const collector = new AttachmentCollector();
    const toolsUsed = new Set<string>();
    const usage: Required<AIUsage> = { promptTokens: 0, completionTokens: 0, totalTokens: 0 };
    let usageSeen = false;
    let completionTokensUsed = 0;
    let model = input.modelOverride?.model ?? this.model;
    let providerName = this.provider.primaryProviderName ?? this.provider.name;
    // Route on the user's own words. Spreadsheet/image text is appended for the
    // model, but its contents must not silently turn a file question into an
    // ERP lookup (the file itself is the evidence).
    const routingQuestion = input.intentQuestion ?? input.question;
    const task = taskForQuestion(routingQuestion);
    const hasImages = Boolean(input.images && input.images.length > 0);
    const hasFiles = Boolean(input.hasFiles);
    const needsTools =
      classifyQuestionIntent(routingQuestion, { hasImages, hasFiles }) === 'erp';
    let iterations = 0;
    let forcedToolRetries = 0;
    let jsonActionAttempts = 0;
    let deterministicFallbackUsed = false;
    let toolAttempts = 0;
    let evidenceCount = 0;
    let lastErrorCategory: string | undefined;

    const diag = (
      component: string,
      event: string,
      fields: Record<string, unknown> = {},
    ): void => {
      if (!diagnosticsEnabled) return;
      this.logger.debug('ai.lifecycle', {
        requestId,
        component,
        event,
        model,
        needsTools,
        ...fields,
      });
    };

    const callProvider = async <T extends AICompletion>(
      operation: 'tools' | 'response',
      invoke: () => Promise<T>,
      fields: Record<string, unknown> = {},
    ): Promise<T> => {
      const callStarted = Date.now();
      diag('provider', 'request', {
        status: 'started',
        operation,
        durationMs: 0,
        ...fields,
      });
      try {
        const completion = await invoke();
        diag('provider', 'response', {
          status: 'success',
          operation,
          durationMs: Date.now() - callStarted,
          toolCount: completion.toolCalls.length,
          ...fields,
        });
        return completion;
      } catch (error) {
        diag('provider', 'response', {
          status: 'failure',
          operation,
          durationMs: Date.now() - callStarted,
          errorCategory: errorCategoryOf(error),
          ...fields,
        });
        throw error;
      }
    };

    const addUsage = (completion: AICompletion, requestedMaxTokens: number): void => {
      model = completion.model ?? model;
      providerName = completion.provider ?? providerName;
      if (completion.usage) {
        usageSeen = true;
        usage.promptTokens += completion.usage.promptTokens ?? 0;
        usage.completionTokens += completion.usage.completionTokens ?? 0;
        usage.totalTokens += completion.usage.totalTokens ?? 0;
      }
      completionTokensUsed += completion.usage?.completionTokens ?? requestedMaxTokens;
    };

    const systemPrompt = buildSystemPrompt({
      locale: input.locale,
      maxContextChars: this.config.ai.maxContextChars,
      hasImages,
      hasFiles,
    });
    const context = formatBusinessContext(
      input.dataContext ?? [],
      Math.min(this.config.ai.maxContextChars, 2_500),
    );
    // Qwen templates only accept a system message at index 0. Keep the snapshot
    // evidence, but append it to the single leading system message.
    const messages: AIMessage[] = [
      { role: 'system', content: context ? `${systemPrompt}\n\n${context}` : systemPrompt },
    ];
    const originalImages = input.images && input.images.length > 0 ? [...input.images] : undefined;
    let imagesDetached = false;
    let finalImagesAttached = false;
    const attachImagesForFinal = (): void => {
      if (!imagesDetached || !originalImages || finalImagesAttached) return;
      messages.push({
        role: 'user',
        content:
          input.locale === 'ar'
            ? 'استخدم الصور المرفقة عند كتابة الإجابة النهائية.'
            : 'Use the attached image(s) when writing the final answer.',
        images: originalImages,
      });
      finalImagesAttached = true;
    };

    const history = (input.history ?? [])
      .filter((message) => message.content.trim().length > 0)
      .slice(-Math.max(0, this.config.ai.maxHistoryMessages));
    for (const message of history) {
      messages.push({
        role: message.role,
        content: trimContent(message.content, MAX_HISTORY_MESSAGE_CHARS),
      });
    }
    messages.push({
      role: 'user',
      content: input.question,
      ...(input.images && input.images.length > 0 ? { images: input.images } : {}),
    });

    safeEmit(input.emitStatus, status('thinking'));

    const emitToolStatus = (name: string, entitySet?: string, detail?: string): void => {
      const phase = TOOL_PHASE[name] ?? 'querying_d365';
      safeEmit(
        input.emitStatus,
        status(phase, {
          tool: name,
          ...(entitySet ? { entitySet } : {}),
          ...(detail ? { detail } : {}),
        }),
      );
    };

    interface ToolOutcome {
      result?: ToolResult;
      message: ToolResultMessage;
    }

    const rejectTool = (
      call: AIToolCall,
      code: string,
      message: string,
      origin: string,
    ): ToolOutcome => {
      toolsUsed.add(call.function.name);
      toolAttempts += 1;
      lastErrorCategory = code === 'INVALID_TOOL_ARGUMENTS' ? 'validation' : 'unknown_tool';
      diag('tool', 'rejected', {
        status: 'rejected',
        tool: call.function.name,
        errorCategory: lastErrorCategory,
        origin,
      });
      this.logger.warn('Tool call rejected', {
        requestId,
        tool: call.function.name,
        code,
        errorCategory: lastErrorCategory,
        origin,
      });
      return {
        message: {
          toolCallId: call.id,
          name: call.function.name,
          content: JSON.stringify({ error: { code, message } }),
        },
      };
    };

    const executeToolCall = async (
      call: AIToolCall,
      args: Record<string, unknown>,
      origin: 'preload' | 'model' | 'json_action' | 'deterministic',
    ): Promise<ToolOutcome> => {
      const name = call.function.name;
      const definitions = this.tools.definitions;
      let validatedArgs = args;
      if (definitions.length > 0) {
        const definition = definitions.find((item) => item.function.name === name);
        if (!definition) {
          return rejectTool(call, 'UNKNOWN_TOOL', 'That tool is not registered.', origin);
        }
        const validation = validateToolArguments(definition, args);
        if (validation.error || !validation.value) {
          return rejectTool(
            call,
            'INVALID_TOOL_ARGUMENTS',
            validation.error ?? 'Tool arguments must be a JSON object.',
            origin,
          );
        }
        validatedArgs = validation.value;
      }

      toolsUsed.add(name);
      toolAttempts += 1;
      const toolStarted = Date.now();
      emitToolStatus(name);
      diag('tool', 'started', { status: 'started', tool: name, origin });
      try {
        const result = await this.tools.execute(name, validatedArgs, {
          requestId,
          userId: input.userId,
          ...(input.conversationId ? { conversationId: input.conversationId } : {}),
          toolCallId: call.id,
          collector,
          ...(input.signal ? { signal: input.signal } : {}),
          emitStatus: (update) => safeEmit(input.emitStatus, update),
        });
        const successful = isEvidenceResult(result);
        if (successful) evidenceCount += 1;
        else lastErrorCategory = result.meta?.errorCategory ?? 'retrieval';
        emitToolStatus(
          name,
          result.meta?.entitySet,
          result.isError
            ? 'Tool error'
            : result.meta?.rows !== undefined
              ? `${result.meta.rows} row(s)`
              : undefined,
        );
        diag('tool', 'finished', {
          status: successful ? 'success' : 'failure',
          tool: name,
          origin,
          errorCategory: successful ? undefined : lastErrorCategory,
          durationMs: Date.now() - toolStarted,
          ...(result.meta?.rows !== undefined ? { rows: result.meta.rows } : {}),
        });
        return {
          result,
          message: {
            toolCallId: call.id,
            name,
            content: JSON.stringify(toModelEvidence(name, result.content)),
          },
        };
      } catch (error) {
        lastErrorCategory = errorCategoryOf(error);
        diag('tool', 'finished', {
          status: 'failure',
          tool: name,
          origin,
          errorCategory: lastErrorCategory,
          durationMs: Date.now() - toolStarted,
        });
        this.logger.warn('ERP tool execution failed', {
          requestId,
          tool: name,
          errorCode: lastErrorCategory,
        });
        return {
          message: {
            toolCallId: call.id,
            name,
            content: JSON.stringify({
              problem: 'The business information could not be retrieved right now.',
            }),
          },
        };
      }
    };

    // Plain list questions are deterministic reads of the verified master data
    // source. Pre-load the evidence instead of letting a small model invent a
    // search term or pick an invoice table, then let it answer from real rows.
    const listIntent = needsTools ? detectListIntent(routingQuestion) : undefined;
    if (listIntent) {
      const args = { question: input.question, category: listIntent.category, limit: 50 };
      const call: AIToolCall = {
        id: 'forced-list-1',
        type: 'function',
        function: { name: 'list_business_records', arguments: JSON.stringify(args) },
      };
      messages.push({ role: 'assistant', content: null, tool_calls: [call] });
      const outcome = await executeToolCall(call, args, 'preload');
      messages.push(...this.provider.processToolResults([call], [outcome.message]));
    }

    // A named product line must be searched by that business term. Without this
    // pre-load a small model can choose the unfiltered list tool and then invent
    // a count of "Touch" products from unrelated master rows.
    const namedSearchIntent =
      needsTools && !listIntent ? detectNamedSearchIntent(routingQuestion) : undefined;
    if (namedSearchIntent) {
      const args = {
        question: input.question,
        searchTerm: namedSearchIntent.searchTerm,
        category: namedSearchIntent.category,
        limit: 50,
      };
      const call: AIToolCall = {
        id: 'forced-search-1',
        type: 'function',
        function: { name: 'search_erp_records', arguments: JSON.stringify(args) },
      };
      messages.push({ role: 'assistant', content: null, tool_calls: [call] });
      const outcome = await executeToolCall(call, args, 'preload');
      messages.push(...this.provider.processToolResults([call], [outcome.message]));
    }

    try {
      let finalContent = '';
      let completed = false;
      const finalTokenReserve = Math.min(
        this.config.ai.maxCompletionTokens,
        Math.max(128, Math.floor(this.config.ai.maxTurnCompletionTokens * 0.2)),
      );

      // A named product search already has its evidence. Hiding the unfiltered
      // list tool prevents the model from replacing that evidence with an
      // unrelated master-list table.
      const visibleToolDefinitions = namedSearchIntent
        ? this.tools.definitions.filter((definition) => definition.function.name !== 'list_business_records')
        : this.tools.definitions;

      // General conversation is answered without exposing any ERP tool to the model.
      for (let step = 0; step < (needsTools ? this.config.ai.maxToolIterations : 0); step += 1) {
        const remainingTokens =
          this.config.ai.maxTurnCompletionTokens - completionTokensUsed - finalTokenReserve;
        const requestMaxTokens = Math.min(this.config.ai.maxCompletionTokens, remainingTokens);
        if (requestMaxTokens <= 0) break;

        iterations = step + 1;
        const completion = await callProvider(
          'tools',
          () =>
            this.provider.generateWithTools(messages, visibleToolDefinitions, {
              signal: input.signal,
              maxCompletionTokens: requestMaxTokens,
              task,
              requestId,
              ...(input.modelOverride ? { modelOverride: input.modelOverride } : {}),
            }),
          { step, toolDefinitions: visibleToolDefinitions.length },
        );
        // Images belong to the user's original question only. Keep them out of
        // subsequent tool iterations so vision payloads are not resent and the
        // context budget stays bounded. The final synthesis still needs them,
        // so attach them once more when no tool call produced the answer.
        if (step === 0) {
          for (const message of messages) delete message.images;
          imagesDetached = true;
        }
        addUsage(completion, requestMaxTokens);

        if (completion.toolCalls.length === 0) {
          // A small local model sometimes declines to call a tool and answers
          // from assumption, including fabricated "no data" answers. An ERP
          // question must never be accepted until at least one backend tool
          // has actually succeeded.
          if (needsTools && evidenceCount === 0) {
            const allowed = new Set(visibleToolDefinitions.map((item) => item.function.name));
            const action =
              jsonActionAttempts < MAX_JSON_ACTION_ATTEMPTS
                ? parseToolAction(completion.content, allowed)
                : undefined;
            if (action) {
              jsonActionAttempts += 1;
              diag('agent', 'json_tool_action', {
                status: 'accepted',
                tool: action.function.name,
                attempt: jsonActionAttempts,
              });
              messages.push({ role: 'assistant', content: null, tool_calls: [action] });
              const parsed = parseToolArguments(action.function.arguments);
              const outcome = parsed.error
                ? rejectTool(action, 'INVALID_TOOL_ARGUMENTS', parsed.error, 'json_action')
                : await executeToolCall(action, parsed.value ?? {}, 'json_action');
              messages.push(...this.provider.processToolResults([action], [outcome.message]));
              continue;
            }

            if (forcedToolRetries < MAX_FORCED_TOOL_RETRIES) {
              forcedToolRetries += 1;
              diag('agent', 'tool_call_missing', {
                status: 'retry',
                attempt: forcedToolRetries,
              });
              messages.push({
                role: 'user',
                content: buildToolActionInstruction(visibleToolDefinitions),
              });
              continue;
            }

            if (!deterministicFallbackUsed) {
              const fallback = deterministicToolCall(routingQuestion, listIntent, namedSearchIntent);
              if (!fallback || (typeof this.tools.has === 'function' && !this.tools.has(fallback.name))) {
                diag('agent', 'evidence_unavailable', {
                  status: 'failure',
                  errorCategory: lastErrorCategory ?? 'no_tool_action',
                });
                throw new EvidenceError(undefined, {
                  requestId,
                  errorCategory: lastErrorCategory ?? 'no_tool_action',
                });
              }
              const call: AIToolCall = {
                id: `fallback-${iterations}`,
                type: 'function',
                function: { name: fallback.name, arguments: JSON.stringify(fallback.args) },
              };
              messages.push({ role: 'assistant', content: null, tool_calls: [call] });
              const outcome = await executeToolCall(call, fallback.args, 'deterministic');
              messages.push(...this.provider.processToolResults([call], [outcome.message]));
              if (!isEvidenceResult(outcome.result)) {
                diag('agent', 'evidence_unavailable', {
                  status: 'failure',
                  tool: fallback.name,
                  errorCategory: lastErrorCategory ?? 'retrieval',
                });
                throw new EvidenceError(undefined, {
                  requestId,
                  tool: fallback.name,
                  errorCategory: lastErrorCategory ?? 'retrieval',
                });
              }
              deterministicFallbackUsed = true;
              diag('agent', 'deterministic_fallback', {
                status: 'success',
                tool: fallback.name,
              });
              continue;
            }

            diag('agent', 'evidence_unavailable', {
              status: 'failure',
              errorCategory: lastErrorCategory ?? 'no_tool_action',
            });
            throw new EvidenceError(undefined, {
              requestId,
              errorCategory: lastErrorCategory ?? 'no_tool_action',
            });
          }
          finalContent = completion.content.trim();
          completed = true;
          break;
        }

        const calls = completion.toolCalls.slice(0, MAX_TOOL_CALLS_PER_STEP);
        messages.push({
          role: 'assistant',
          content: completion.content || null,
          tool_calls: calls,
        });

        const results: ToolResultMessage[] = [];
        for (const call of calls) {
          const parsed = parseToolArguments(call.function.arguments);
          const outcome = parsed.error
            ? rejectTool(call, 'INVALID_TOOL_ARGUMENTS', parsed.error, 'model')
            : call.function.arguments.length > MAX_TOOL_ARGUMENT_CHARS
              ? rejectTool(
                  call,
                  'INVALID_TOOL_ARGUMENTS',
                  'Tool arguments are too large.',
                  'model',
                )
              : await executeToolCall(call, parsed.value ?? {}, 'model');
          results.push(outcome.message);
        }

        messages.push(...this.provider.processToolResults(calls, results));
      }

      if (!completed) {
        const remainingTokens = this.config.ai.maxTurnCompletionTokens - completionTokensUsed;
        if (remainingTokens <= 0) {
          finalContent = FALLBACK_MESSAGE;
          completed = false;
        } else {
          safeEmit(
            input.emitStatus,
            status('preparing_response', {
              detail: needsTools
                ? completionTokensUsed + finalTokenReserve >=
                  this.config.ai.maxTurnCompletionTokens
                  ? 'Completion token budget reached'
                  : 'Tool budget reached'
                : undefined,
            }),
          );
          // A user-role instruction keeps the single-system-message invariant
          // required by the Qwen chat template. General questions need no
          // extra instruction: the original user message stays the last query.
          if (needsTools) {
            messages.push({
              role: 'user',
              content: deterministicFallbackUsed
                ? 'Verified ERP evidence has now been gathered. Using only that evidence, provide the best final answer now. State clearly what is partial or unknown. Do not call tools or invent data.'
                : 'The tool-call budget is exhausted, or the completion-token budget has been reached. Using only the evidence already gathered, provide the best final answer now. State clearly what is partial or unknown. Do not call tools or invent data.',
            });
          }
          attachImagesForFinal();
          const completion = await callProvider(
            'response',
            () =>
              this.provider.generateResponse(messages, {
                signal: input.signal,
                maxCompletionTokens: Math.min(this.config.ai.maxCompletionTokens, remainingTokens),
                task: needsTools ? 'data_summarization' : 'general_question',
                requestId,
                ...(input.modelOverride ? { modelOverride: input.modelOverride } : {}),
              }),
            { reason: deterministicFallbackUsed ? 'deterministic_fallback' : 'budget' },
          );
          addUsage(completion, Math.min(this.config.ai.maxCompletionTokens, remainingTokens));
          finalContent = completion.content.trim();
          completed = true;
        }
      }

      if (!finalContent) {
        safeEmit(input.emitStatus, status('preparing_response'));
        const remainingTokens = this.config.ai.maxTurnCompletionTokens - completionTokensUsed;
        if (remainingTokens > 0) {
          const requestMaxTokens = Math.min(this.config.ai.maxCompletionTokens, remainingTokens);
          attachImagesForFinal();
          const completion = await callProvider(
            'response',
            () =>
              this.provider.generateResponse(messages, {
                signal: input.signal,
                maxCompletionTokens: requestMaxTokens,
                task: 'data_summarization',
                requestId,
                ...(input.modelOverride ? { modelOverride: input.modelOverride } : {}),
              }),
            { reason: 'empty_content' },
          );
          addUsage(completion, requestMaxTokens);
          finalContent = completion.content.trim();
        }
      }

      const content = guardAnswer(finalContent || FALLBACK_MESSAGE, collector.sources, input.locale);
      safeEmit(input.emitStatus, status('completed'));

      const durationMs = Date.now() - started;
      diag('agent', 'turn_complete', {
        status: 'success',
        durationMs,
        iterations,
        toolAttempts,
        evidenceCount,
      });
      this.logger.audit({
        action: 'ai.turn',
        outcome: 'success',
        userRef: input.userId,
        ...(input.conversationId ? { conversationRef: input.conversationId } : {}),
        durationMs,
        metadata: {
          requestId,
          model,
          provider: providerName,
          task,
          fallbackUsed:
            deterministicFallbackUsed ||
            providerName !== (this.provider.primaryProviderName ?? this.provider.name),
          iterations,
          tools: [...toolsUsed],
          toolAttempts,
          evidenceCount,
          totalTokens: usageSeen ? usage.totalTokens : undefined,
        },
      });

      return {
        content,
        attachments: collector.attachments,
        sources: collector.sources,
        dataContext: collector.dataContext,
        ...(usageSeen
          ? {
              usage: {
                promptTokens: usage.promptTokens,
                completionTokens: usage.completionTokens,
                totalTokens: usage.totalTokens,
              },
            }
          : {}),
        iterations,
        toolsUsed: [...toolsUsed],
        durationMs,
        model,
        provider: providerName,
        task,
        fallbackUsed:
          deterministicFallbackUsed ||
          providerName !== (this.provider.primaryProviderName ?? this.provider.name),
        complete: completed,
      };
    } catch (error) {
      if (isAbortError(error)) throw error;
      const errorCategory = errorCategoryOf(error);
      diag('agent', 'turn_failed', {
        status: 'failure',
        errorCode: (error as { code?: string })?.code ?? 'AI_ERROR',
        errorCategory,
        durationMs: Date.now() - started,
      });
      this.logger.audit({
        action: 'ai.turn',
        outcome: 'failure',
        userRef: input.userId,
        ...(input.conversationId ? { conversationRef: input.conversationId } : {}),
        durationMs: Date.now() - started,
        errorCode: (error as { code?: string }).code ?? 'AI_ERROR',
        metadata: {
          requestId,
          model,
          iterations,
          tools: [...toolsUsed],
          toolAttempts,
          evidenceCount,
          ...(errorCategory ? { errorCategory } : {}),
        },
      });
      throw error;
    }
  }
}
