import { pool } from "../../config/db";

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
      const error = new Error("Event not found!");
      Object.assign(error, { statusCode: 404 });
      throw error;
    }

    const event = eventResult.rows[0];

    if (Number(event.organizer_id) === attendee_id) {
      const error = new Error("Organizers cannot book their own events!");
      Object.assign(error, { statusCode: 403 });
      throw error;
    }

    if (new Date(event.date).getTime() <= Date.now()) {
      const error = new Error("This event has already passed!");
      Object.assign(error, { statusCode: 400 });
      throw error;
    }

    if (Number(event.available_seats) < tickets_booked) {
      const error = new Error("Sold out or insufficient available seats!");
      Object.assign(error, { statusCode: 400 });
      throw error;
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
        'date', events.date,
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
      const error = new Error("Booking not found!");
      Object.assign(error, { statusCode: 404 });
      throw error;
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
      const error = new Error("Booking not found!");
      Object.assign(error, { statusCode: 404 });
      throw error;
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
      const error = new Error("Booking not found!");
      Object.assign(error, { statusCode: 404 });
      throw error;
    }

    const booking = bookingResult.rows[0];
    const event = eventResult.rows[0];

    if (Number(booking.attendee_id) !== attendee_id) {
      const error = new Error("You are not allowed to cancel this booking!");
      Object.assign(error, { statusCode: 403 });
      throw error;
    }

    if (booking.status === "cancelled") {
      const error = new Error("Booking is already cancelled!");
      Object.assign(error, { statusCode: 409 });
      throw error;
    }

    if (new Date(event.date).getTime() <= Date.now()) {
      const error = new Error(
        "Cannot cancel booking after the event has started!",
      );
      Object.assign(error, { statusCode: 400 });
      throw error;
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
