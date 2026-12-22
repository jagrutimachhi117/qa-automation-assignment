import { bookingSchema } from '../../api/restful-booker/booking.schemas';
import { expect, test } from '../../fixtures/restful-booker.fixture';
import { buildBooking } from '../../test-data/booking.factory';
import { parseResponse } from '../../utils/parse-response';

test.describe('Booking lifecycle', () => {
  test(
    'a created booking can be read back',
    { tag: '@smoke' },
    async ({ bookings, createBooking }) => {
      const payload = buildBooking();

      const created = await createBooking(payload);
      expect(created.booking).toEqual(payload);

      const saved = await parseResponse(await bookings.get(created.bookingid), bookingSchema);
      expect(saved).toEqual(payload);
    },
  );

  test(
    'PUT replaces the whole booking',
    { tag: '@regression' },
    async ({ bookings, createBooking, token }) => {
      const { bookingid } = await createBooking();
      const replacement = buildBooking({ firstname: 'Grace', totalprice: 999, depositpaid: false });

      const response = await bookings.replace(bookingid, replacement, token);

      expect(await parseResponse(response, bookingSchema)).toEqual(replacement);
      const saved = await parseResponse(await bookings.get(bookingid), bookingSchema);
      expect(saved).toEqual(replacement);
    },
  );

  test(
    'PATCH changes only the fields sent',
    { tag: '@regression' },
    async ({ bookings, createBooking, token }) => {
      const { bookingid, booking } = await createBooking();
      const expected = { ...booking, firstname: 'Patched' };

      const response = await bookings.patch(bookingid, { firstname: 'Patched' }, token);

      expect(await parseResponse(response, bookingSchema)).toEqual(expected);
      const saved = await parseResponse(await bookings.get(bookingid), bookingSchema);
      expect(saved).toEqual(expected);
    },
  );

  test(
    'a deleted booking is gone',
    { tag: '@smoke' },
    async ({ bookings, createBooking, token }) => {
      const { bookingid } = await createBooking();

      const response = await bookings.delete(bookingid, token);

      // The API answers 201 Created here. 204 would be usual, but 201 is what it documents.
      expect(response.status()).toBe(201);
      expect((await bookings.get(bookingid)).status()).toBe(404);
    },
  );
});
