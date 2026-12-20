import type { BrowserOptions, ErrorEvent, ExhaustiveDataCollection, Log } from "@sentry/nextjs";

type SpanCallback = NonNullable<BrowserOptions["beforeSendSpan"]>;

/**
 * Shared Sentry options (browser, server, edge). Off unless NEXT_PUBLIC_SENTRY_DSN is set.
 * Privacy: nothing personal is sent — no user/IP, cookies, headers, bodies, query strings or "#…" parts
 * (order tokens and sign-in links live there), no session replay; phone numbers and emails in texts are masked.
 */

const PHONE = /\+?\d[\d\s.-]{7,}\d/g;
const EMAIL = /[^\s@"'<>]+@[^\s@"'<>]+\.[a-z]{2,}/gi;

export const scrubText = (s: string): string => s.replace(EMAIL, "[email]").replace(PHONE, "[number]");
export const stripQuery = (url: string): string => url.replace(/[?#].*$/, "");

const URL_KEYS = /url|from|to|target|route|href|http\.(target|url)/i;
const DROP_KEYS = /query|client\.address|ip_address|user_agent|^user\.|referrer|referer/i;

const cleanValue = (v: unknown): unknown =>
  typeof v === "string" ? scrubText(v) : Array.isArray(v) ? v.map(cleanValue) : v;

function cleanData(data: Record<string, unknown> | undefined): void {
  if (!data) return;
  for (const [k, v] of Object.entries(data)) {
    if (DROP_KEYS.test(k)) delete data[k];
    else if (typeof v === "string" && URL_KEYS.test(k)) data[k] = scrubText(stripQuery(v));
    else data[k] = cleanValue(v);
  }
}

export function scrubEvent(event: ErrorEvent): ErrorEvent {
  delete event.user;
  if (event.request) event.request = { method: event.request.method, url: event.request.url ? stripQuery(event.request.url) : undefined };
  if (event.message) event.message = scrubText(event.message);
  if (event.transaction) event.transaction = stripQuery(event.transaction);
  for (const ex of event.exception?.values ?? []) if (ex.value) ex.value = scrubText(ex.value);
  for (const b of event.breadcrumbs ?? []) {
    if (b.message) b.message = scrubText(stripQuery(b.message));
    cleanData(b.data);
  }
  return event;
}

export const PRIVATE_DATA = {
  userInfo: false,
  cookies: false,
  httpHeaders: { request: false, response: false },
  httpBodies: [],
  urlQueryParams: false,
  graphQL: { document: false, variables: false },
  genAI: { inputs: false, outputs: false },
  mcp: { inputs: false, outputs: false },
  databaseQueryData: false,
  queues: false,
  stackFrameVariables: false,
  frameContextLines: 5,
} satisfies ExhaustiveDataCollection;

export const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN;

/** Options every runtime shares. */
export const sentryOptions = {
  dsn: SENTRY_DSN,
  enabled: Boolean(SENTRY_DSN),
  environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? process.env.VERCEL_ENV ?? process.env.NODE_ENV,
  tracesSampleRate: Number(process.env.NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE ?? 0.01),
  dataCollection: PRIVATE_DATA,
  beforeSend: (event: ErrorEvent) => scrubEvent(event),
  beforeSendSpan: ((span) => {
    span.name = scrubText(stripQuery(span.name));
    cleanData(span.attributes as Record<string, unknown>);
    return span;
  }) as SpanCallback,
  beforeSendLog: (log: Log) => {
    if (typeof log.message === "string") log.message = scrubText(log.message);
    cleanData(log.attributes as Record<string, unknown> | undefined);
    return log;
  },
  beforeBreadcrumb: (b: { message?: string; data?: Record<string, unknown> }) => {
    if (b.message) b.message = scrubText(stripQuery(b.message));
    cleanData(b.data);
    return b;
  },
} satisfies Partial<BrowserOptions>;
