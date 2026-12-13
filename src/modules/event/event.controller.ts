import type { NextFunction, Request, Response } from "express";
import { eventService } from "./event.service";
import sendResponse from "../../utils/sendResponse";
import { AppError, type TFieldError } from "../../utils/appError";

const MAX_INT = 2147483647;

const isText = (value: unknown) =>
  typeof value === "string" && value.trim() !== "";

// Checks only the fields that are present in `body`.
// When `requireAll` is true (create), a missing field is also an error.
const validateEventFields = (body: any, requireAll: boolean): TFieldError[] => {
  const errors: TFieldError[] = [];

  for (const field of ["title", "description", "category", "location"]) {
    if (body[field] === undefined) {
      if (requireAll) errors.push({ field, message: "Is required" });
    } else if (!isText(body[field])) {
      errors.push({ field, message: "Must be a non-empty string" });
    }
  }

  if (typeof body.title === "string" && body.title.length > 255)
    errors.push({ field: "title", message: "Must be at most 255 characters" });

  if (typeof body.category === "string" && body.category.length > 100)
    errors.push({
      field: "category",
      message: "Must be at most 100 characters",
    });

  if (body.date === undefined) {
    if (requireAll) errors.push({ field: "date", message: "Is required" });
  } else if (
    typeof body.date !== "string" ||
    Number.isNaN(new Date(body.date).getTime())
  ) {
    errors.push({ field: "date", message: "Must be a valid date" });
  }

  if (body.total_seats === undefined) {
    if (requireAll)
      errors.push({ field: "total_seats", message: "Is required" });
  } else if (
    !Number.isInteger(body.total_seats) ||
    body.total_seats < 1 ||
    body.total_seats > MAX_INT
  ) {
    errors.push({
      field: "total_seats",
      message: "Must be between 1 and 2147483647",
    });
  }

  if (body.price === undefined) {
    if (requireAll) errors.push({ field: "price", message: "Is required" });
  } else if (
    typeof body.price !== "number" ||
    !(body.price >= 0) ||
    body.price > 99999999.99
  ) {
    errors.push({
      field: "price",
      message: "Must be between 0 and 99999999.99",
    });
  }

  return errors;
};

const getId = (req: Request): number => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id < 1 || id > MAX_INT) {
    throw new AppError(400, "Validation Error", [
      { field: "id", message: "Must be a positive integer" },
    ]);
  }

  return id;
};

const createEvent = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = req.body ?? {};

    // ---- validation (all fields required) ----
    const errors = validateEventFields(body, true);

    if (errors.length > 0) {
      throw new AppError(400, "Validation Error", errors);
    }

    const result = await eventService.createEventIntoDB({
      title: body.title,
      description: body.description,
      category: body.category,
      date: body.date,
      location: body.location,
      total_seats: body.total_seats,
      price: body.price,
      organizer_id: req.user!.id, // always from the JWT, never from the body
    });

    sendResponse(res, {
      statusCode: 201,
      success: true,
      message: "Event created successfully",
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

const getAllEvents = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const search =
      typeof req.query.search === "string"
        ? req.query.search.trim()
        : undefined;

    const result = await eventService.getAllEventsFromDB(search);

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Events retrieved successfully",
      data: result.rows,
    });
  } catch (error) {
    next(error);
  }
};

const getSingleEvent = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const id = getId(req);

    const result = await eventService.getSingleEventFromDB(id);

    if (result.rows.length === 0) {
      throw new AppError(404, "Event not found!");
    }

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Event retrieved successfully",
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

const updateEvent = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = getId(req);
    const body = req.body ?? {};

    // only these fields can be updated; anything else in the body is ignored
    const allowed = [
      "title",
      "description",
      "category",
      "date",
      "location",
      "total_seats",
      "price",
    ];

    const payload: Record<string, unknown> = {};
    for (const field of allowed) {
      if (body[field] !== undefined) payload[field] = body[field];
    }

    // ---- validation ----
    if (Object.keys(payload).length === 0) {
      throw new AppError(400, "Validation Error", [
        { field: "body", message: "At least one field is required" },
      ]);
    }

    const errors = validateEventFields(payload, false);

    if (errors.length > 0) {
      throw new AppError(400, "Validation Error", errors);
    }

    const result = await eventService.updateEventIntoDB(
      id,
      req.user!.id,
      payload,
    );

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Event updated successfully",
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

const deleteEvent = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = getId(req);

    await eventService.deleteEventFromDB(id, req.user!.id);

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Event deleted successfully",
      data: null,
    });
  } catch (error) {
    next(error);
  }
};

export const eventController = {
  createEvent,
  getAllEvents,
  getSingleEvent,
  updateEvent,
  deleteEvent,
};
