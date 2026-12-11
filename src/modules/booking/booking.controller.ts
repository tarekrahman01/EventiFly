import type { Request, Response } from "express";
import { bookingService } from "./booking.service";

// Create Booking
const createBooking = async (req: Request, res: Response) => {
  try {
    const attendee_id = Number(req.user?.id);

    if (!attendee_id) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized!",
      });
    }

    const { event_id, tickets_booked } = req.body;

    if (
      !Number.isSafeInteger(event_id) ||
      event_id <= 0 ||
      !Number.isSafeInteger(tickets_booked) ||
      tickets_booked <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid event_id or tickets_booked!",
      });
    }

    const result = await bookingService.createBookingIntoDB(
      { event_id, tickets_booked },
      attendee_id,
    );

    res.status(201).json({
      success: true,
      message: "Tickets booked successfully",
      data: result.rows[0],
    });
  } catch (error: unknown) {
    const err = error as Error & { statusCode?: number };

    res.status(err.statusCode || 500).json({
      success: false,
      message: err.message || "Something went wrong!",
    });
  }
};

// Get User Bookings
const getUserBookings = async (req: Request, res: Response) => {
  try {
    const attendee_id = Number(req.user?.id);

    if (!attendee_id) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized!",
      });
    }

    const result = await bookingService.getUserBookingsFromDB(attendee_id);

    res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      data: result.rows,
    });
  } catch (error: unknown) {
    const err = error as Error;

    res.status(500).json({
      success: false,
      message: err.message || "Something went wrong!",
    });
  }
};

//Cancel Booking
const cancelBooking = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID!",
      });
    }

    const attendee_id = Number(req.user?.id);

    if (!attendee_id) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized!",
      });
    }

    const result = await bookingService.cancelBookingIntoDB(id, attendee_id);

    res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      data: result.rows[0],
    });
  } catch (error: unknown) {
    const err = error as Error & { statusCode?: number };

    res.status(err.statusCode || 500).json({
      success: false,
      message: err.message || "Something went wrong!",
    });
  }
};

export const bookingController = {
  createBooking,
  getUserBookings,
  cancelBooking,
};
