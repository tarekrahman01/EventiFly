# 🎉 EventiFly – Event & Ticket Booking API

A modular backend platform for managing community events, ticket reservations with seat-count inventory, and role-based event organization. Organizers create and manage events; attendees browse events, book tickets, and cancel bookings. Seat counts stay consistent through database transactions and row-level locking.

## 🔗 Project Links

 Item               | Link                                           |
| ----------------- | ---------------------------------------------- |
| GitHub Repository | https://github.com/tarekrahman01/EventiFly     |
| Live URL          | https://eventi-fly.vercel.app                  |
| Base URL          | https://eventi-fly.vercel.app/api/v1           |

## 🛠️ Tech Stack

| Technology    | Usage                                                                |
| ------------- | -------------------------------------------------------------------- |
| Node.js       | LTS runtime (22.x or 24.x)                                           |
| TypeScript    | Strict mode enabled (`strict: true`)                                 |
| Express.js 5  | Feature-based, layered architecture (`route → controller → service`) |
| PostgreSQL    | Native `pg` (`Pool`) driver, raw parameterized SQL, no ORM           |
| bcryptjs      | Password hashing (10 salt rounds)                                    |
| jsonwebtoken  | JWT generation and verification                                      |
| tsup / tsx    | Production build / development runner                                |
| Vercel + Neon | Backend hosting / PostgreSQL hosting                                 |

## ✨ Features

- Signup and login with hashed passwords and JWT authentication
- Role-based access control: `attendee` and `organizer`
- Organizers can create, update, and delete their own events
- Public event listing with case-insensitive search on title and description
- Ticket booking with automatic price calculation and seat validation
- Booking cancellation that returns seats to the event
- Transactions with `SELECT ... FOR UPDATE` to prevent overbooking
- Database-level `CHECK`, `UNIQUE`, `NOT NULL`, and foreign key constraints
- Centralized error handling with a custom `AppError` class
- Parameterized queries for every database operation (SQL-injection safe)

## 📂 Project Structure

```text
EventiFly/
├── README.md
└── src/
    ├── app.ts
    ├── server.ts
    ├── config/
    │   ├── db.ts
    │   └── env.ts
    ├── middleware/
    │   ├── auth.middleware.ts
    │   ├── error.middleware.ts
    │   └── index.d.ts
    ├── types/
    │   └── index.ts
    ├── utils/
    │   ├── AppError.ts
    │   └── sendResponse.ts
    └── modules/
        ├── auth/
        │   ├── auth.route.ts
        │   ├── auth.controller.ts
        │   ├── auth.service.ts
        │   └── auth.interface.ts
        ├── event/
        │   ├── event.route.ts
        │   ├── event.controller.ts
        │   ├── event.service.ts
        │   └── event.interface.ts
        └── booking/
            ├── booking.route.ts
            ├── booking.controller.ts
            └── booking.service.ts
```

## 🚀 Setup Instructions

### Prerequisites

- Node.js 22.x or 24.x
- A PostgreSQL database (e.g. NeonDB, Supabase, or Aiven)

### Installation

```bash
git clone https://github.com/tarekrahman01/EventiFly.git
cd EventiFly
npm install
```

### Environment Variables

```bash
cp .env.example .env
```

`.env.example`:

```env
PORT=8000

# PostgreSQL connection string (e.g. Neon)
DATABASE_URL=postgresql://user:password@host/dbname?sslmode=require

# Secret key used to sign JWTs
JWT_SECRET=secret_key

JWT_EXPIRES_IN=7d
```

| Variable         | Description                                  | Required |
| ---------------- | -------------------------------------------- | -------- |
| `PORT`           | Server port (defaults to `8000`)             | No       |
| `DATABASE_URL`   | PostgreSQL connection string                 | Yes      |
| `JWT_SECRET`     | Secret for signing and verifying JWTs        | Yes      |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `7d` (defaults to `7d`) | No       |

### Run the Project

```bash
npm run dev      # development with auto-restart
npm run build    # build to dist/
npm start        # run the production build
```

The server starts at `http://localhost:8000`. Tables are created automatically on startup.

## 🗄️ Database Schema

**users**: `id` (PK), `name`, `email` (unique), `password` (hashed, never returned), `role` (`attendee` default / `organizer`), `created_at`, `updated_at`

**events**: `id` (PK), `title`, `description`, `category`, `date`, `location`, `total_seats` (> 0), `available_seats` (0 to `total_seats`), `price` (≥ 0, `DECIMAL(10,2)`), `organizer_id` (FK → `users.id`), `created_at`, `updated_at`

**bookings**: `id` (PK), `event_id` (FK → `events.id`, cascade delete), `attendee_id` (FK → `users.id`), `tickets_booked` (> 0), `total_price` (`DECIMAL(10,2)`, calculated as `tickets_booked × event.price`), `status` (`confirmed` default / `cancelled`), `created_at`, `updated_at`

## 🔐 Authentication

Protected endpoints expect a JWT in the `Authorization` header. Both formats are accepted:

```
Authorization: Bearer <JWT_TOKEN>
Authorization: <JWT_TOKEN>
```

- JWT payload: `{ "id": <user id>, "role": "<role>" }`
- Missing, malformed, expired, or invalid token → `401`
- Valid token but wrong role → `403`

## 👥 Roles & Permissions

| Role          | Allowed Actions                                                                                                                        |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| **attendee**  | Register/login, browse and search events, book tickets, view own bookings, cancel own bookings                                         |
| **organizer** | Everything an attendee can do (except booking their own events, which returns `403`), plus create, update, and delete their own events |

## 🌐 API Documentation

Base path: `/api/v1`

| #   | Method | Endpoint               | Access                        |
| --- | ------ | ---------------------- | ----------------------------- |
| 1   | POST   | `/auth/signup`         | Public                        |
| 2   | POST   | `/auth/login`          | Public                        |
| 3   | POST   | `/events`              | Organizer                     |
| 4   | GET    | `/events`              | Public                        |
| 5   | GET    | `/events/:id`          | Public                        |
| 6   | PATCH  | `/events/:id`          | Organizer (event owner)       |
| 7   | DELETE | `/events/:id`          | Organizer (event owner)       |
| 8   | POST   | `/bookings`            | Authenticated                 |
| 9   | GET    | `/bookings`            | Authenticated                 |
| 10  | PATCH  | `/bookings/:id/cancel` | Authenticated (booking owner) |

---

### 1. User Registration

`POST /api/v1/auth/signup` · Public

`role` is optional and defaults to `attendee`. Only `attendee` and `organizer` are accepted. Password must be at least 6 characters.

**Request body**

```json
{
  "name": "tarekrahman",
  "email": "tarekrahman@gmail.com",
  "password": "tarek123",
  "role": "organizer"
}
```

**Success (201 Created)**

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "tarekrahman",
    "email": "tarekrahman@gmail.com",
    "role": "organizer",
    "created_at": "2026-11-15T09:00:00.000Z",
    "updated_at": "2026-11-15T09:00:00.000Z"
  }
}
```

**Errors:** `400` validation failure · `409` email already registered

---

### 2. User Login

`POST /api/v1/auth/login` · Public

**Request body**

```json
{
  "email": "tarekrahman@gmail.com",
  "password": "tarek123"
}
```

**Success (200 OK)**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "name": "tarekrahman",
      "email": "tarekrahman@gmail.com",
      "role": "organizer"
    }
  }
}
```

**Errors:** `400` validation failure · `401` invalid email or password

---

### 3. Create Event

`POST /api/v1/events` · Organizer only · Header: `Authorization`

`organizer_id` is taken from the JWT, never from the body. `available_seats` is initialized to `total_seats`.

**Request body**

```json
{
  "title": "Modern Web Development Bootcamp",
  "description": "A hands-on workshop on building full-stack apps with React, Node.js, and PostgreSQL.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.0
}
```

**Success (201 Created)**

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "Modern Web Development Bootcamp",
    "description": "A hands-on workshop on building full-stack apps with React, Node.js, and PostgreSQL.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

**Errors:** `400` validation failure · `401` missing/invalid token · `403` caller is not an organizer

---

### 4. Get All Events

`GET /api/v1/events` or `GET /api/v1/events?search=Bootcamp` · Public

`search` (optional) does a case-insensitive partial match (`ILIKE`) on `title` or `description`. Results are ordered by `created_at` descending. An empty result returns `200` with `"data": []`.

**Success (200 OK)**

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": 1,
      "title": "Modern Web Development Bootcamp",
      "description": "A hands-on workshop on building full-stack apps with React, Node.js, and PostgreSQL.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  ]
}
```

---

### 5. Get Single Event

`GET /api/v1/events/:id` · Public

**Success (200 OK)**

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "Modern Web Development Bootcamp",
    "description": "A hands-on workshop on building full-stack apps with React, Node.js, and PostgreSQL.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "organizer": {
      "id": 1,
      "name": "tarekrahman",
      "email": "tarekrahman@gmail.com"
    },
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

**Errors:** `400` invalid id · `404` event not found

---

### 6. Update Event

`PATCH /api/v1/events/:id` · Organizer who owns the event · Header: `Authorization`

Updatable fields: `title`, `description`, `category`, `date`, `location`, `total_seats`, `price` (at least one required). Only the fields sent are changed.

**Seat adjustment rule:** when `total_seats` is updated, `available_seats = new_total_seats − confirmed tickets sold`. If that would be negative, the request is rejected with `400`. If `total_seats` is not sent, `available_seats` is unchanged. Changing `price` affects only future bookings.

**Request body**

```json
{
  "title": "Full-Stack Web Masterclass",
  "total_seats": 60
}
```

**Success (200 OK)**

```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": {
    "id": 1,
    "title": "Full-Stack Web Masterclass",
    "description": "A hands-on workshop on building full-stack apps with React, Node.js, and PostgreSQL.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 60,
    "available_seats": 60,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T11:00:00.000Z"
  }
}
```

**Errors:** `400` validation failure / empty body / `total_seats` below tickets sold · `401` · `403` not the owner · `404` event not found

---

### 7. Delete Event

`DELETE /api/v1/events/:id` · Organizer who owns the event · Header: `Authorization`

An event with any `confirmed` booking cannot be deleted. Remaining `cancelled` bookings are removed with the event (cascade delete).

**Success (200 OK)**

```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

**Errors:** `400` event has confirmed bookings · `401` · `403` not the owner · `404` event not found

---

### 8. Book Event Tickets

`POST /api/v1/bookings` · Authenticated (attendee or organizer) · Header: `Authorization`

**Request body**

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

**Business rules**

1. Event must exist, otherwise `404`
2. Organizers cannot book their own events (`403`)
3. The event date must not have passed (`400`)
4. `available_seats` must be at least `tickets_booked` (`400`)
5. `total_price = event.price × tickets_booked`
6. Seats are decremented and the booking is created with status `confirmed`, all in one transaction

**Success (201 Created)**

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```

**Errors:** `400` validation failure / insufficient seats / event already passed · `401` · `403` organizer booking own event · `404` event not found

---

### 9. Get User Bookings

`GET /api/v1/bookings` · Authenticated · Header: `Authorization`

Returns only the bookings of the logged-in user, newest first. An empty list returns `200` with `"data": []`.

**Success (200 OK)**

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "Full-Stack Web Masterclass",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```

**Errors:** `401` missing/invalid token

---

### 10. Cancel Booking

`PATCH /api/v1/bookings/:id/cancel` · Authenticated (booking owner) · Header: `Authorization`

**Business rules**

1. Booking must exist (`404`) and belong to the caller (`403`)
2. Already cancelled bookings return `409`
3. Bookings cannot be cancelled after the event has started (`400`)
4. Status becomes `cancelled` and `tickets_booked` is added back to the event's `available_seats`

**Success (200 OK)**

```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "cancelled",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T12:00:00.000Z"
  }
}
```

**Errors:** `400` invalid id / event already passed · `401` · `403` booking belongs to another user · `404` booking not found · `409` already cancelled

---

## 🚨 Response Format & Status Codes

**Success**

```json
{
  "success": true,
  "message": "Operation description",
  "data": {}
}
```

**Error**

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }]
}
```

| Code  | Meaning                                                                                                  |
| ----- | -------------------------------------------------------------------------------------------------------- |
| `200` | Successful `GET`, `PATCH`, `DELETE`                                                                      |
| `201` | Resource created                                                                                         |
| `400` | Validation failure, insufficient seats, past event, `total_seats` below sold, delete blocked by bookings |
| `401` | Missing, expired, or invalid token                                                                       |
| `403` | Insufficient role, organizer booking own event, or resource owned by another user                        |
| `404` | Event, booking, or user not found                                                                        |
| `409` | Duplicate email, or booking already cancelled                                                            |
| `500` | Unexpected server or database failure                                                                    |

## ☁️ Deployment

- **Backend:** Vercel (`vercel.json` routes all requests to `dist/server.js`)
- **Database:** NeonDB (PostgreSQL)

Steps: push to GitHub → import the repo in Vercel → set `DATABASE_URL`, `JWT_SECRET`, and `JWT_EXPIRES_IN` in the project's environment variables → deploy.

## 🎤 Technical Interview Video
* Interview Video 1: https://drive.google.com/file/d/1iCCi_lsu3cT-JVCWMMqlbeF3QZEDBKTL/view

* Interview Video 2: https://drive.google.com/file/d/1LbZq_5v0EjcDhfh98uGw40I3i7Fx1lYF/view


