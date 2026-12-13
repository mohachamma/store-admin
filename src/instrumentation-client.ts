// Browser error monitoring (Sentry). Settings and privacy rules: src/lib/sentry-privacy.ts.
import * as Sentry from "@sentry/nextjs";
import { sentryOptions } from "@/lib/sentry-privacy";

Sentry.init(sentryOptions);

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
