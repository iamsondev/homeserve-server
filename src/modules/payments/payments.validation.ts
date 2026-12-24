import { PaymentStatus } from "@prisma/client";
import { z } from "zod";

export const initiatePaymentSchema = z.object({
  bookingId: z.string().min(1, "Booking ID is required"),
});

export const verifyStripeSchema = z.object({
  sessionId: z.string().min(1, "Stripe session ID is required"),
});

export const listPaymentsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  status: z.nativeEnum(PaymentStatus).optional(),
});

export const sslcommerzCallbackSchema = z.object({
  tran_id: z.string().min(1),
  val_id: z.string().optional(),
  status: z.string().optional(),
});

export type ListPaymentsQuery = z.infer<typeof listPaymentsQuerySchema>;
