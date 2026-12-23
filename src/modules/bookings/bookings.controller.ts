import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import * as bookingsService from "./bookings.service";
import {
  bookingIdParamSchema,
  createBookingSchema,
  listBookingsQuerySchema,
  updateBookingStatusSchema,
} from "./bookings.validation";

export const createBooking = asyncHandler(async (req: Request, res: Response) => {
  const input = createBookingSchema.parse(req.body);
  const booking = await bookingsService.createBooking(req.user!.id, input);

  res.status(201).json({
    success: true,
    message: "Booking created",
    data: { booking },
  });
});

export const listMyBookings = asyncHandler(async (req: Request, res: Response) => {
  const query = listBookingsQuerySchema.parse(req.query);
  const result = await bookingsService.listBookings(
    { customerId: req.user!.id },
    query
  );

  res.status(200).json({
    success: true,
    data: result.bookings,
    meta: result.meta,
  });
});

export const listProviderBookings = asyncHandler(
  async (req: Request, res: Response) => {
    const query = listBookingsQuerySchema.parse(req.query);
    const result = await bookingsService.listBookings(
      { providerId: req.user!.id },
      query
    );

    res.status(200).json({
      success: true,
      data: result.bookings,
      meta: result.meta,
    });
  }
);

export const getBookingById = asyncHandler(async (req: Request, res: Response) => {
  const { id } = bookingIdParamSchema.parse(req.params);
  const booking = await bookingsService.getBookingById(
    id,
    req.user!.id,
    req.user!.role
  );

  res.status(200).json({
    success: true,
    data: { booking },
  });
});

export const cancelBooking = asyncHandler(async (req: Request, res: Response) => {
  const { id } = bookingIdParamSchema.parse(req.params);
  const booking = await bookingsService.cancelBooking(
    id,
    req.user!.id,
    req.user!.role
  );

  res.status(200).json({
    success: true,
    message: "Booking cancelled",
    data: { booking },
  });
});

export const updateBookingStatus = asyncHandler(
  async (req: Request, res: Response) => {
    const { id } = bookingIdParamSchema.parse(req.params);
    const { status } = updateBookingStatusSchema.parse(req.body);
    const booking = await bookingsService.updateBookingStatusByProvider(
      id,
      req.user!.id,
      status
    );

    res.status(200).json({
      success: true,
      message: "Booking status updated",
      data: { booking },
    });
  }
);
