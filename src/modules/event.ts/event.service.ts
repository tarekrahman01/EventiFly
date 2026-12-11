import { pool } from "../../config/db";

const createEventIntoDB = async (payload: any) => {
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

  // Check organizer exists
  const user = await pool.query(`SELECT * FROM users WHERE id = $1`, [
    organizer_id,
  ]);

  if (user.rowCount === 0) {
    throw new Error("Organizer does not exist!");
  }

  // Check organizer role
  if (user.rows[0].role !== "organizer") {
    throw new Error("Only organizers can create events!");
  }

  // Create event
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
      title,
      description,
      category,
      date,
      location,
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
    values.push(`%${search}%`);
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
////----------------------
interface IUpdateEvent {
  title?: string;
  description?: string;
  category?: string;
  date?: string;
  location?: string;
  total_seats?: number;
  price?: number;
}

const updateEventIntoDB = async (
  id: number,
  organizer_id: number,
  payload: IUpdateEvent,
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const allowedFields = [
      "title",
      "description",
      "category",
      "date",
      "location",
      "total_seats",
      "price",
    ];

    const entries = Object.entries(payload);

    if (entries.length === 0) {
      const error = new Error("At least one field is required!");
      Object.assign(error, { statusCode: 400 });
      throw error;
    }

    for (const [key] of entries) {
      if (!allowedFields.includes(key)) {
        const error = new Error(`Invalid field: ${key}`);
        Object.assign(error, { statusCode: 400 });
        throw error;
      }
    }

    if (
      payload.total_seats !== undefined &&
      (!Number.isInteger(payload.total_seats) || payload.total_seats <= 0)
    ) {
      const error = new Error("Invalid total_seats value!");
      Object.assign(error, { statusCode: 400 });
      throw error;
    }

    // Check event exists and lock row
    const eventResult = await client.query(
      `SELECT * FROM events WHERE id = $1 FOR UPDATE`,
      [id],
    );

    if (eventResult.rowCount === 0) {
      const error = new Error("Event not found!");
      Object.assign(error, { statusCode: 404 });
      throw error;
    }

    const event = eventResult.rows[0];

    // Check ownership
    if (Number(event.organizer_id) !== organizer_id) {
      const error = new Error("You are not the owner of this event!");
      Object.assign(error, { statusCode: 403 });
      throw error;
    }

    const setValues: unknown[] = [];
    const setClauses: string[] = [];

    const fieldMap: Record<string, string> = {
      title: "title",
      description: "description",
      category: "category",
      date: "date",
      location: "location",
      total_seats: "total_seats",
      price: "price",
    };

    for (const [key, value] of entries) {
      setValues.push(value);
      setClauses.push(`${fieldMap[key]} = $${setValues.length}`);
    }

    // Adjust available seats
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
        const error = new Error(
          "Total seats cannot be less than tickets already sold!",
        );
        Object.assign(error, { statusCode: 400 });
        throw error;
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

const deleteEventFromDB = async (
  id: number,
  organizer_id: number,
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Check event exists and lock row
    const eventResult = await client.query(
      `
      SELECT * FROM events
      WHERE id = $1
      FOR UPDATE
      `,
      [id],
    );

    if (eventResult.rowCount === 0) {
      const error = new Error("Event not found!");
      Object.assign(error, { statusCode: 404 });
      throw error;
    }

    const event = eventResult.rows[0];

    // Check event ownership
    if (Number(event.organizer_id) !== organizer_id) {
      const error = new Error(
        "You are not the owner of this event!",
      );
      Object.assign(error, { statusCode: 403 });
      throw error;
    }

    // Check confirmed bookings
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
      const error = new Error(
        "Cannot delete event because it has confirmed bookings!",
      );
      Object.assign(error, { statusCode: 400 });
      throw error;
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
  deleteEventFromDB
};
