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

export const eventService = {
  createEventIntoDB, getAllEventsFromDB
};
