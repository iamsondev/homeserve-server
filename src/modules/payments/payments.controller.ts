import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import * as paymentsService from "./payments.service";
import {
  initiatePaymentSchema,
  listPaymentsQuerySchema,
  verifyStripeSchema,
} from "./payments.validation";

export const initiatePayment = asyncHandler(async (req: Request, res: Response) => {
  const { bookingId } = initiatePaymentSchema.parse(req.body);
  const result = await paymentsService.initiatePayment(req.user!.id, bookingId);

  res.status(201).json({
    success: true,
    message: "Payment initiated",
    data: result,
  });
});

export const verifyStripeSession = asyncHandler(
  async (req: Request, res: Response) => {
    const { sessionId } = verifyStripeSchema.parse(req.body);
    const result = await paymentsService.verifyStripeSession(
      sessionId,
      req.user!.id
    );

    res.status(200).json({
      success: true,
      message: result.alreadySettled
        ? "Payment already verified"
        : "Payment verified successfully",
      data: { payment: result.payment },
    });
  }
);

export const listMyPayments = asyncHandler(async (req: Request, res: Response) => {
  const query = listPaymentsQuerySchema.parse(req.query);
  const result = await paymentsService.listPayments(
    { customerId: req.user!.id },
    query
  );

  res.status(200).json({
    success: true,
    data: result.payments,
    meta: result.meta,
  });
});

export const listAllPayments = asyncHandler(async (req: Request, res: Response) => {
  const query = listPaymentsQuerySchema.parse(req.query);
  const result = await paymentsService.listPayments({}, query);

  res.status(200).json({
    success: true,
    data: result.payments,
    meta: result.meta,
  });
});
