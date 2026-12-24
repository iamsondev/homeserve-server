import { Request, Response } from "express";
import { env } from "../../config/env";
import { asyncHandler } from "../../utils/asyncHandler";
import * as paymentsService from "./payments.service";
import {
  initiatePaymentSchema,
  listPaymentsQuerySchema,
  sslcommerzCallbackSchema,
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

export const sslcommerzSuccess = asyncHandler(async (req: Request, res: Response) => {
  const { tran_id, val_id } = sslcommerzCallbackSchema.parse(req.body);
  try {
    await paymentsService.verifyAndSettlePayment(tran_id, val_id);
    res.redirect(
      `${env.CLIENT_URL}/payment/success?tran_id=${encodeURIComponent(tran_id)}`
    );
  } catch {
    res.redirect(
      `${env.CLIENT_URL}/payment/fail?tran_id=${encodeURIComponent(tran_id)}`
    );
  }
});

export const sslcommerzFail = asyncHandler(async (req: Request, res: Response) => {
  const { tran_id } = sslcommerzCallbackSchema.parse(req.body);
  await paymentsService.markPaymentFailedOrCancelled(tran_id, "FAILED");
  res.redirect(
    `${env.CLIENT_URL}/payment/fail?tran_id=${encodeURIComponent(tran_id)}`
  );
});

export const sslcommerzCancel = asyncHandler(async (req: Request, res: Response) => {
  const { tran_id } = sslcommerzCallbackSchema.parse(req.body);
  await paymentsService.markPaymentFailedOrCancelled(tran_id, "CANCELLED");
  res.redirect(
    `${env.CLIENT_URL}/payment/cancel?tran_id=${encodeURIComponent(tran_id)}`
  );
});

export const sslcommerzIpn = asyncHandler(async (req: Request, res: Response) => {
  const { tran_id, val_id, status } = sslcommerzCallbackSchema.parse(req.body);

  if (status === "VALID" || status === "VALIDATED") {
    await paymentsService.verifyAndSettlePayment(tran_id, val_id);
  } else if (status === "CANCELLED") {
    await paymentsService.markPaymentFailedOrCancelled(tran_id, "CANCELLED");
  } else {
    await paymentsService.markPaymentFailedOrCancelled(tran_id, "FAILED");
  }

  res.status(200).json({ success: true, message: "IPN processed" });
});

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
