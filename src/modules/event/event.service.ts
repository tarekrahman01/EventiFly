import { pool } from "../../config/db";
import type { ICreateEvent, IUpdateEvent } from "./event.interface";
import { AppError } from "../../utils/appError";

const createEventIntoDB = async (payload: ICreateEvent) => {
  const {
    organizer_id,
    title,
    description,
    category,
    date,
    location,
    total_seats,
    price,
  } = payload;

  const user = await pool.query(`SELECT * FROM users WHERE id = $1`, [
    organizer_id,
  ]);

  if (user.rowCount === 0) {
    throw new AppError(404, "Organizer does not exist!");
  }

  if (user.rows[0].role !== "organizer") {
    throw new AppError(403, "Only organizers can create events!");
  }

  const result = await pool.query(
    `
    INSERT INTO events (
      title,
      description,
      category,
      date,
      location,
      total_seats,
      available_seats,
      price,
      organizer_id
    )
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
    RETURNING *
    `,
    [
      title.trim(),
      description.trim(),
      category.trim(),
      date,
      location.trim(),
      total_seats,
      total_seats,
      price,
      organizer_id,
    ],
  );

  return result;
};

const getAllEventsFromDB = async (search?: string) => {
  let query = `
    SELECT * FROM events
  `;

  const values: string[] = [];

  if (search) {
    query += `
      WHERE title ILIKE $1
      OR description ILIKE $1
    `;
    // escape LIKE wildcards typed by the user (\\, %, _)
    values.push(`%${search.replace(/[\\%_]/g, "\\$&")}%`);
  }

  query += ` ORDER BY created_at DESC`;

  const result = await pool.query(query, values);

  return result;
};

const getSingleEventFromDB = async (id: number) => {
  const result = await pool.query(
    `
    SELECT
      events.*,
      json_build_object(
        'id', users.id,
        'name', users.name,
        'email', users.email
      ) AS organizer
    FROM events
    JOIN users
      ON events.organizer_id = users.id
    WHERE events.id = $1
    `,
    [id],
  );

  return result;
};

// Only these columns can ever be placed in the SET clause (SQL-injection safe)
const UPDATABLE_FIELDS = [
  "title",
  "description",
  "category",
  "date",
  "location",
  "total_seats",
  "price",
];

const updateEventIntoDB = async (
  id: number,
  organizer_id: number,
  payload: IUpdateEvent,
) => {
  // keep only allowed fields; unknown fields are ignored
  const entries = Object.entries(payload).filter(
    ([key, value]) => UPDATABLE_FIELDS.includes(key) && value !== undefined,
  );

  if (entries.length === 0) {
    throw new AppError(400, "Validation Error", [
      { field: "body", message: "At least one field is required" },
    ]);
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Check event exists and lock row
    const eventResult = await client.query(
      `SELECT * FROM events WHERE id = $1 FOR UPDATE`,
      [id],
    );

    if (eventResult.rowCount === 0) {
      throw new AppError(404, "Event not found!");
    }

    const event = eventResult.rows[0];

    if (Number(event.organizer_id) !== organizer_id) {
      throw new AppError(403, "You are not the owner of this event!");
    }

    const setValues: unknown[] = [];
    const setClauses: string[] = [];

    // `key` is always one of UPDATABLE_FIELDS, values stay parameterized
    for (const [key, value] of entries) {
      setValues.push(typeof value === "string" ? value.trim() : value);
      setClauses.push(`${key} = $${setValues.length}`);
    }

    if (payload.total_seats !== undefined) {
      const soldResult = await client.query(
        `
        SELECT COALESCE(SUM(tickets_booked), 0) AS sold
        FROM bookings
        WHERE event_id = $1
        AND status = 'confirmed'
        `,
        [id],
      );

      const sold = Number(soldResult.rows[0].sold);

      const availableSeats = payload.total_seats - sold;

      if (availableSeats < 0) {
        throw new AppError(400, "Total seats cannot be less than tickets already sold!");
      }

      setValues.push(availableSeats);
      setClauses.push(`available_seats = $${setValues.length}`);
    }

    setClauses.push("updated_at = NOW()");

    setValues.push(id);

    const updateQuery = `
      UPDATE events
      SET ${setClauses.join(", ")}
      WHERE id = $${setValues.length}
      RETURNING *
    `;

    const result = await client.query(updateQuery, setValues);

    await client.query("COMMIT");

    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

const deleteEventFromDB = async (id: number, organizer_id: number) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const eventResult = await client.query(
      `
      SELECT * FROM events
      WHERE id = $1
      FOR UPDATE
      `,
      [id],
    );

    if (eventResult.rowCount === 0) {
      throw new AppError(404, "Event not found!");
    }

    const event = eventResult.rows[0];

    if (Number(event.organizer_id) !== organizer_id) {
      throw new AppError(403, "You are not the owner of this event!");
    }

    const bookingResult = await client.query(
      `
      SELECT EXISTS (
        SELECT 1
        FROM bookings
        WHERE event_id = $1
        AND status = 'confirmed'
      ) AS has_confirmed_bookings
      `,
      [id],
    );

    if (bookingResult.rows[0].has_confirmed_bookings) {
      throw new AppError(400, "Cannot delete event because it has confirmed bookings!");
    }

    // Delete event
    const result = await client.query(
      `
      DELETE FROM events
      WHERE id = $1
      RETURNING *
      `,
      [id],
    );

    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
export const eventService = {
  createEventIntoDB,
  getAllEventsFromDB,
  getSingleEventFromDB,
  updateEventIntoDB,
  deleteEventFromDB,
};
