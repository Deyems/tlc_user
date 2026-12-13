// This file is IDENTICAL in the registration and orientation repositories.

/**
 * Logs a server error WITHOUT personal data. Drizzle's query errors end with
 * "params: …", the values being written (names, emails, phones, faith answers);
 * those must not reach the hosting logs. Only each error's first line is kept.
 */
export function logError(label: string, err: unknown) {
  const parts: string[] = [];
  for (let e: unknown = err, depth = 0; e && depth < 5; e = (e as { cause?: unknown }).cause, depth++) {
    const message = String((e as { message?: unknown }).message ?? e);
    const firstLine = message.split(/\nparams:/)[0].split("\n")[0].slice(0, 300);
    if (firstLine && !parts.includes(firstLine)) parts.push(firstLine);
  }
  console.error(`${label}: ${parts.join(" <- ") || "unknown error"}`);
}
