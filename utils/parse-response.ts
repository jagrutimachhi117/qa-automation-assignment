import type { APIResponse } from '@playwright/test';
import { z } from 'zod';

/** Checks the status and the schema, then returns a typed body. Errors show what came back. */
export async function parseResponse<T extends z.ZodType>(
  response: APIResponse,
  schema: T,
  expectedStatus = 200,
): Promise<z.infer<T>> {
  const body = await response.text();
  if (response.status() !== expectedStatus) {
    throw new Error(
      `${response.url()} returned ${response.status()}, expected ${expectedStatus}: ${body}`,
    );
  }
  const result = schema.safeParse(JSON.parse(body));
  if (!result.success) {
    throw new Error(
      `${response.url()} does not match its schema:\n${z.prettifyError(result.error)}`,
    );
  }
  return result.data;
}
