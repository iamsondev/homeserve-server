import { BookingStatus } from "@prisma/client";
import { z } from "zod";

export const bookingIdParamSchema = z.object({
  id: z.string().min(1, "Booking ID is required"),
});

export const createBookingSchema = z.object({
  serviceId: z.string().min(1, "Service ID is required"),
  startAt: z.string().datetime({ message: "startAt must be a valid ISO-8601 datetime" }),
  address: z.string().trim().min(5, "Address must be at least 5 characters").max(255),
  notes: z.string().trim().max(500).optional(),
});

export const listBookingsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  status: z.nativeEnum(BookingStatus).optional(),
});

export const updateBookingStatusSchema = z.object({
  status: z.enum(["APPROVED", "COMPLETED", "CANCELLED"]),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type ListBookingsQuery = z.infer<typeof listBookingsQuerySchema>;
export type UpdateBookingStatusInput = z.infer<typeof updateBookingStatusSchema>;
