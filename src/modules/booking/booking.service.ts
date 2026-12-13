import { pool } from "../../config/db";
import { AppError } from "../../utils/appError";

//Book Event Tickets
const createBookingIntoDB = async (
  payload: { event_id: number; tickets_booked: number },
  attendee_id: number,
) => {
  const { event_id, tickets_booked } = payload;

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const eventResult = await client.query(
      `
      SELECT
        id,
        organizer_id,
        date,
        available_seats,
        price
      FROM events
      WHERE id = $1
      FOR UPDATE
      `,
      [event_id],
    );

    if (eventResult.rowCount === 0) {
      throw new AppError(404, "Event not found!");
    }

    const event = eventResult.rows[0];

    if (Number(event.organizer_id) === attendee_id) {
      throw new AppError(403, "Organizers cannot book their own events!");
    }

    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(400, "This event has already passed!");
    }

    if (Number(event.available_seats) < tickets_booked) {
      throw new AppError(400, "Sold out or insufficient available seats!");
    }

    await client.query(
      `
      UPDATE events
      SET
        available_seats = available_seats - $1,
        updated_at = NOW()
      WHERE id = $2
      `,
      [tickets_booked, event_id],
    );

    const bookingResult = await client.query(
      `INSERT INTO bookings (
        event_id,
        attendee_id,
        tickets_booked,
        total_price,
        status
      )
      VALUES (
        $1,
        $2,
        $3::INTEGER,
        $4::NUMERIC * $3::INTEGER,
        'confirmed'
      )
      RETURNING *`,
      [event_id, attendee_id, tickets_booked, event.price],
    );

    await client.query("COMMIT");

    return bookingResult;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

//Get User Bookings
const getUserBookingsFromDB = async (attendee_id: number) => {
  const result = await pool.query(
    `
    SELECT
      bookings.id,
      json_build_object(
        'id', events.id,
        'title', events.title,
        'date', to_char(events.date AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
        'location', events.location
      ) AS event,
      bookings.tickets_booked,
      bookings.total_price,
      bookings.status,
      bookings.created_at
    FROM bookings
    JOIN events
      ON bookings.event_id = events.id
    WHERE bookings.attendee_id = $1
    ORDER BY bookings.created_at DESC
    `,
    [attendee_id],
  );

  return result;
};

//Cancel Booking
const cancelBookingIntoDB = async (id: number, attendee_id: number) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const initialBooking = await client.query(
      `
      SELECT event_id
      FROM bookings
      WHERE id = $1
      `,
      [id],
    );

    if (initialBooking.rowCount === 0) {
      throw new AppError(404, "Booking not found!");
    }

    const event_id = initialBooking.rows[0].event_id;

    const eventResult = await client.query(
      `
      SELECT id, date
      FROM events
      WHERE id = $1
      FOR UPDATE
      `,
      [event_id],
    );

    if (eventResult.rowCount === 0) {
      throw new AppError(404, "Booking not found!");
    }

    const bookingResult = await client.query(
      `
      SELECT *
      FROM bookings
      WHERE id = $1
      FOR UPDATE
      `,
      [id],
    );

    if (bookingResult.rowCount === 0) {
      throw new AppError(404, "Booking not found!");
    }

    const booking = bookingResult.rows[0];
    const event = eventResult.rows[0];

    if (Number(booking.attendee_id) !== attendee_id) {
      throw new AppError(403, "You are not allowed to cancel this booking!");
    }

    if (booking.status === "cancelled") {
      throw new AppError(409, "Booking is already cancelled!");
    }

    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(
        400,
        "Cannot cancel booking after the event has started!",
      );
    }

    const updatedBooking = await client.query(
      `
      UPDATE bookings
      SET
        status = 'cancelled',
        updated_at = NOW()
      WHERE id = $1
      RETURNING *
      `,
      [id],
    );

    await client.query(
      `
      UPDATE events
      SET
        available_seats = available_seats + $1,
        updated_at = NOW()
      WHERE id = $2
      `,
      [booking.tickets_booked, event_id],
    );

    await client.query("COMMIT");

    return updatedBooking;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const bookingService = {
  createBookingIntoDB,
  getUserBookingsFromDB,
  cancelBookingIntoDB,
};
