import type { Messages } from "./en";

/** A text that is translated when shown, so that it follows a change of language. */
export type Translatable = (t: Messages) => string;

/** An error with a translated reason, for code that does not know the current language. */
export class AppError extends Error {
  constructor(readonly reason: (reasons: Messages["reasons"]) => string) {
    super("AppError");
  }
}

export function reasonFor(error: unknown, t: Messages): string {
  if (error instanceof AppError) return error.reason(t.reasons);
  if (error instanceof SyntaxError) return t.reasons.invalidJson;
  return error instanceof Error ? error.message : String(error);
}
