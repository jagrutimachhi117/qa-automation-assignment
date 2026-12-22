import type { APIRequestContext, APIResponse } from '@playwright/test';
import type { Credentials } from '../../config/apps';
import type { Booking } from './booking.schemas';

const JSON_HEADERS = { Accept: 'application/json' };

/**
 * One method per endpoint. Methods return the raw response and never assert, so the same
 * client serves positive and negative tests. Payloads are `unknown` where tests must be able
 * to send invalid data.
 */
export class BookingClient {
  constructor(private readonly request: APIRequestContext) {}

  ping(): Promise<APIResponse> {
    return this.request.get('/ping');
  }

  authenticate({ username, password }: Credentials): Promise<APIResponse> {
    return this.request.post('/auth', { headers: JSON_HEADERS, data: { username, password } });
  }

  create(payload: unknown): Promise<APIResponse> {
    return this.request.post('/booking', { headers: JSON_HEADERS, data: payload });
  }

  get(id: number): Promise<APIResponse> {
    return this.request.get(`/booking/${id}`, { headers: JSON_HEADERS });
  }

  replace(id: number, payload: unknown, token: string): Promise<APIResponse> {
    return this.request.put(`/booking/${id}`, { headers: withToken(token), data: payload });
  }

  patch(id: number, payload: Partial<Booking>, token: string): Promise<APIResponse> {
    return this.request.patch(`/booking/${id}`, { headers: withToken(token), data: payload });
  }

  delete(id: number, token: string): Promise<APIResponse> {
    return this.request.delete(`/booking/${id}`, { headers: withToken(token) });
  }
}

function withToken(token: string): Record<string, string> {
  return { ...JSON_HEADERS, Cookie: `token=${token}` };
}
