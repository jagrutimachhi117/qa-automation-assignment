import { authErrorSchema, bookingSchema } from '../../api/restful-booker/booking.schemas';
import { apps } from '../../config/apps';
import { expect, test } from '../../fixtures/restful-booker.fixture';
import { buildBooking } from '../../test-data/booking.factory';
import { parseResponse } from '../../utils/parse-response';

const { admin } = apps['restful-booker'].roles;

test.describe('Booking negative cases', { tag: '@regression' }, () => {
  test('wrong credentials do not return a token', async ({ bookings }) => {
    const response = await bookings.authenticate({
      username: admin.username,
      password: 'wrong-password',
    });

    // The API reports this with status 200, so the body is what proves the rejection.
    const body = await parseResponse(response, authErrorSchema);
    expect(body).toEqual({ reason: 'Bad credentials' });
  });

  test('an invalid token cannot change a booking', async ({ bookings, createBooking }) => {
    const { bookingid, booking } = await createBooking();

    const update = await bookings.replace(bookingid, buildBooking(), 'invalid-token');
    const removal = await bookings.delete(bookingid, 'invalid-token');

    expect(update.status()).toBe(403);
    expect(removal.status()).toBe(403);
    const saved = await parseResponse(await bookings.get(bookingid), bookingSchema);
    expect(saved).toEqual(booking);
  });

  test('PUT rejects a payload with missing fields', async ({ bookings, createBooking, token }) => {
    const { bookingid, booking } = await createBooking();

    const response = await bookings.replace(bookingid, { firstname: 'OnlyName' }, token);

    expect(response.status()).toBe(400);
    const saved = await parseResponse(await bookings.get(bookingid), bookingSchema);
    expect(saved).toEqual(booking);
  });

  test('POST rejects a payload with missing fields', async ({ bookings }) => {
    const response = await bookings.create({ firstname: 'OnlyName' });
    expect(response.ok()).toBe(false);

    test.fail(true, 'DEFECT: an invalid payload crashes with 500 instead of returning 400');
    expect(response.status()).toBe(400);
  });

  test('a booking that does not exist returns 404', async ({ bookings, createBooking, token }) => {
    // Deleting our own booking gives an ID that is known to be missing, unlike a guessed number.
    const { bookingid } = await createBooking();
    expect((await bookings.delete(bookingid, token)).status()).toBe(201);

    expect((await bookings.get(bookingid)).status()).toBe(404);
  });
});
