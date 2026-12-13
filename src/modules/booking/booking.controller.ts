import type { NextFunction, Request, Response } from "express";
import { bookingService } from "./booking.service";
import sendResponse from "../../utils/sendResponse";
import { AppError, type TFieldError } from "../../utils/appError";

// Create Booking
const MAX_INT = 2147483647;

const createBooking = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { event_id, tickets_booked } = req.body ?? {};

    // ---- validation ----
    const errors: TFieldError[] = [];

    if (!Number.isInteger(event_id) || event_id < 1 || event_id > MAX_INT) {
      errors.push({ field: "event_id", message: "Must be a positive integer" });
    }

    if (
      !Number.isInteger(tickets_booked) ||
      tickets_booked < 1 ||
      tickets_booked > MAX_INT
    ) {
      errors.push({ field: "tickets_booked", message: "Must be at least 1" });
    }

    if (errors.length > 0) {
      throw new AppError(400, "Validation Error", errors);
    }

    const result = await bookingService.createBookingIntoDB(
      { event_id, tickets_booked },
      req.user!.id,
    );

    sendResponse(res, {
      statusCode: 201,
      success: true,
      message: "Tickets booked successfully",
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

// Get User Bookings
const getUserBookings = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const result = await bookingService.getUserBookingsFromDB(req.user!.id);

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Bookings retrieved successfully",
      data: result.rows,
    });
  } catch (error) {
    next(error);
  }
};

// Cancel Booking
const cancelBooking = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const id = Number(req.params.id);

    // ---- validation ----
    if (!Number.isInteger(id) || id < 1 || id > MAX_INT) {
      throw new AppError(400, "Validation Error", [
        { field: "id", message: "Must be a positive integer" },
      ]);
    }

    const result = await bookingService.cancelBookingIntoDB(id, req.user!.id);

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Booking cancelled successfully",
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

export const bookingController = {
  createBooking,
  getUserBookings,
  cancelBooking,
};
