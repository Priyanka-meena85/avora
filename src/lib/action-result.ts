export type ActionResult = { ok: true; message: string; redirectTo?: string } | { ok: false; error: string };

export const ok = (message: string, redirectTo?: string): ActionResult => ({ ok: true, message, redirectTo });
export const fail = (error: string): ActionResult => ({ ok: false, error });

/** Wrap a server action body: unexpected errors become a generic message, never a stack trace. */
export async function guarded(label: string, fn: () => Promise<ActionResult>): Promise<ActionResult> {
  try {
    return await fn();
  } catch (error) {
    if (error instanceof Error && (error.message === "Not authorised." || error.message.startsWith("USER:"))) {
      return fail(error.message === "Not authorised." ? error.message : error.message.slice(5));
    }
    console.error(`[${label}] failed:`, error);
    return fail("Something went wrong. Please try again.");
  }
}

/** Throw an error whose message is safe to show the user. */
export function userError(message: string): never {
  throw new Error(`USER:${message}`);
}
