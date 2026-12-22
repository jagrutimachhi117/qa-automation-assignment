import { BookingClient } from '../api/restful-booker/booking.client';
import {
  createdBookingSchema,
  tokenSchema,
  type Booking,
  type CreatedBooking,
} from '../api/restful-booker/booking.schemas';
import { apps } from '../config/apps';
import { buildBooking } from '../test-data/booking.factory';
import { parseResponse } from '../utils/parse-response';
import { expect, test as base } from './base.fixture';

interface BookerFixtures {
  bookings: BookingClient;
  /** Creates a booking that is deleted after the test, whether the test passes or fails. */
  createBooking: (overrides?: Partial<Booking>) => Promise<CreatedBooking>;
}

interface BookerWorkerFixtures {
  /** Admin token, requested once per worker. */
  token: string;
}

export const test = base.extend<BookerFixtures, BookerWorkerFixtures>({
  // auto: even tests that need no token must wait for the service to wake up.
  token: [
    async ({ playwright }, use) => {
      const request = await playwright.request.newContext({
        baseURL: apps['restful-booker'].baseURL,
      });
      const client = new BookingClient(request);

      // The free host sleeps when idle, so wait here instead of slowing every test's timeout.
      await expect(async () => {
        expect((await client.ping()).status()).toBe(201);
      }).toPass({ timeout: 60_000 });

      const response = await client.authenticate(apps['restful-booker'].roles.admin);
      const { token } = await parseResponse(response, tokenSchema);
      await request.dispose();
      await use(token);
    },
    { scope: 'worker', auto: true, timeout: 75_000 },
  ],

  bookings: async ({ request }, use) => use(new BookingClient(request)),

  createBooking: async ({ bookings, token }, use) => {
    const ids: number[] = [];
    await use(async (overrides) => {
      const response = await bookings.create(buildBooking(overrides));
      const created = await parseResponse(response, createdBookingSchema);
      ids.push(created.bookingid);
      return created;
    });

    // Fixture teardown runs even when the test fails or times out.
    for (const id of ids) {
      const status = (await bookings.delete(id, token)).status();
      // 201 means deleted. 405 is this API's answer when the test already deleted it.
      expect([201, 405], `cleanup of booking ${id}`).toContain(status);
    }
  },
});

export { expect } from './base.fixture';
