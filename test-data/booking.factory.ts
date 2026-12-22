import { randomUUID } from 'node:crypto';
import type { Booking } from '../api/restful-booker/booking.schemas';

/** A valid booking with a unique last name, so parallel tests never share data. */
export function buildBooking(overrides: Partial<Booking> = {}): Booking {
  return {
    firstname: 'Ada',
    lastname: `Test-${randomUUID().slice(0, 8)}`,
    totalprice: 150,
    depositpaid: true,
    bookingdates: { checkin: '2030-01-10', checkout: '2030-01-15' },
    additionalneeds: 'Breakfast',
    ...overrides,
  };
}
