import * as Sentry from "@sentry/nextjs";
import { sentryOptions } from "@/lib/sentry-privacy";

Sentry.init({ ...sentryOptions, integrations: [Sentry.consoleLoggingIntegration({ levels: ["warn", "error"] })] });
