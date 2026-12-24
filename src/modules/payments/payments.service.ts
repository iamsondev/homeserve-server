import crypto from "crypto";
import { Prisma } from "@prisma/client";
import Stripe from "stripe";
import { env } from "../../config/env";
import { prisma } from "../../config/prisma";
import { AppError } from "../../utils/AppError";
import { ListPaymentsQuery } from "./payments.validation";

const getStripeClient = (): Stripe => {
  if (!env.STRIPE_SECRET_KEY) {
    throw new AppError("Stripe payment gateway is not configured", 503);
  }
  return new Stripe(env.STRIPE_SECRET_KEY);
};

const getSslcBaseUrl = (): string =>
  env.SSLC_IS_LIVE
    ? "https://securepay.sslcommerz.com"
    : "https://sandbox.sslcommerz.com";

const requireSslcConfig = () => {
  if (!env.SSLC_STORE_ID || !env.SSLC_STORE_PASS) {
    throw new AppError("SSLCommerz payment gateway is not configured", 503);
  }
  return {
    storeId: env.SSLC_STORE_ID,
    storePass: env.SSLC_STORE_PASS,
  };
};

export const initiatePayment = async (customerId: string, bookingId: string) => {
  const stripe = getStripeClient();

  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      customer: { select: { name: true, email: true, phone: true } },
      service: { select: { title: true, category: true } },
    },
  });

  if (!booking) {
    throw new AppError("Booking not found", 404);
  }

  if (booking.customerId !== customerId) {
    throw new AppError("You can only pay for your own bookings", 403);
  }

  if (booking.status !== "PENDING") {
    throw new AppError(`Booking is already ${booking.status}`, 400);
  }

  const existingPaid = await prisma.payment.findFirst({
    where: { bookingId, status: "PAID" },
    select: { id: true },
  });

  if (existingPaid) {
    throw new AppError("Booking has already been paid", 409);
  }

  const transactionId = `HS-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
  const unitAmount = Math.round(Number(booking.totalAmount) * 100);

  const payment = await prisma.payment.create({
    data: {
      bookingId: booking.id,
      customerId,
      amount: booking.totalAmount,
      currency: "BDT",
      provider: "STRIPE",
      transactionId,
      status: "PENDING",
    },
  });

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: booking.customer.email,
      line_items: [
        {
          price_data: {
            currency: "bdt",
            product_data: {
              name: booking.service.title,
              description: `HomeServe booking (${booking.service.category})`,
            },
            unit_amount: unitAmount,
          },
          quantity: 1,
        },
      ],
      metadata: {
        bookingId: booking.id,
        transactionId,
        customerId,
      },
      success_url: `${env.CLIENT_URL}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${env.CLIENT_URL}/payment/cancel?tran_id=${encodeURIComponent(transactionId)}`,
    });

    if (!session.url) {
      throw new AppError("Stripe did not return a checkout URL", 502);
    }

    return {
      gatewayUrl: session.url,
      transactionId,
      payment,
    };
  } catch (err) {
    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: "FAILED" },
    });
    if (err instanceof AppError) {
      throw err;
    }
    throw new AppError("Failed to initiate payment with Stripe", 502);
  }
};

export const verifyStripeSession = async (
  sessionId: string,
  customerId: string
) => {
  const stripe = getStripeClient();

  let session: Stripe.Checkout.Session;
  try {
    session = await stripe.checkout.sessions.retrieve(sessionId);
  } catch {
    throw new AppError("Invalid or unknown Stripe session", 400);
  }

  const transactionId = session.metadata?.transactionId;
  if (!transactionId) {
    throw new AppError("Missing transaction metadata in Stripe session", 400);
  }

  const payment = await prisma.payment.findUnique({
    where: { transactionId },
  });

  if (!payment) {
    throw new AppError("Payment record not found", 404);
  }

  if (payment.customerId !== customerId) {
    throw new AppError("You do not have access to this payment", 403);
  }

  if (payment.status === "PAID") {
    return { payment, alreadySettled: true };
  }

  const expectedAmount = Math.round(Number(payment.amount) * 100);
  if (
    session.payment_status !== "paid" ||
    session.amount_total !== expectedAmount ||
    session.currency?.toUpperCase() !== payment.currency
  ) {
    throw new AppError("Stripe payment verification failed", 400);
  }

  const updated = await prisma.$transaction(async (tx) => {
    const updatedPayment = await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: "PAID",
        valId: session.id,
        bankTranId:
          typeof session.payment_intent === "string"
            ? session.payment_intent
            : null,
        cardType: "STRIPE_CARD",
        paidAt: new Date(),
      },
    });

    await tx.booking.updateMany({
      where: { id: payment.bookingId, status: "PENDING" },
      data: { status: "PAID" },
    });

    return updatedPayment;
  });

  return { payment: updated, alreadySettled: false };
};

export const verifyAndSettlePayment = async (tranId: string, valId?: string) => {
  const { storeId, storePass } = requireSslcConfig();

  const payment = await prisma.payment.findUnique({
    where: { transactionId: tranId },
    include: { booking: { select: { id: true, status: true } } },
  });

  if (!payment) {
    throw new AppError("Payment record not found", 404);
  }

  if (payment.status === "PAID") {
    return { payment, alreadySettled: true };
  }

  if (!valId) {
    throw new AppError("Missing validation ID from payment gateway", 400);
  }

  const validationUrl = new URL(
    `${getSslcBaseUrl()}/validator/api/validationserverAPI.php`
  );
  validationUrl.searchParams.set("val_id", valId);
  validationUrl.searchParams.set("store_id", storeId);
  validationUrl.searchParams.set("store_passwd", storePass);
  validationUrl.searchParams.set("format", "json");

  const response = await fetch(validationUrl.toString());
  if (!response.ok) {
    throw new AppError("Failed to verify payment with SSLCommerz", 502);
  }

  const verified = (await response.json()) as {
    status?: string;
    tran_id?: string;
    val_id?: string;
    amount?: string;
    currency_type?: string;
    bank_tran_id?: string;
    card_type?: string;
  };

  const isValidStatus =
    verified.status === "VALID" || verified.status === "VALIDATED";
  const amountMatches =
    Math.abs(Number(verified.amount) - Number(payment.amount)) < 0.01;

  if (
    !isValidStatus ||
    verified.tran_id !== payment.transactionId ||
    verified.currency_type !== payment.currency ||
    !amountMatches
  ) {
    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: "FAILED" },
    });
    throw new AppError("Payment verification failed", 400);
  }

  const updated = await prisma.$transaction(async (tx) => {
    const updatedPayment = await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: "PAID",
        valId: verified.val_id || valId,
        bankTranId: verified.bank_tran_id ?? null,
        cardType: verified.card_type ?? null,
        paidAt: new Date(),
      },
    });

    await tx.booking.updateMany({
      where: { id: payment.bookingId, status: "PENDING" },
      data: { status: "PAID" },
    });

    return updatedPayment;
  });

  return { payment: updated, alreadySettled: false };
};

export const markPaymentFailedOrCancelled = async (
  tranId: string,
  status: "FAILED" | "CANCELLED"
) => {
  await prisma.payment.updateMany({
    where: { transactionId: tranId, status: "PENDING" },
    data: { status },
  });
};

export const listPayments = async (
  where: Prisma.PaymentWhereInput,
  query: ListPaymentsQuery
) => {
  const fullWhere: Prisma.PaymentWhereInput = {
    ...where,
    ...(query.status ? { status: query.status } : {}),
  };
  const skip = (query.page - 1) * query.limit;

  const [payments, total] = await Promise.all([
    prisma.payment.findMany({
      where: fullWhere,
      include: {
        booking: {
          select: {
            id: true,
            startAt: true,
            status: true,
            service: { select: { id: true, title: true } },
          },
        },
        customer: {
          select: { id: true, name: true, email: true },
        },
      },
      orderBy: { createdAt: "desc" },
      skip,
      take: query.limit,
    }),
    prisma.payment.count({ where: fullWhere }),
  ]);

  return {
    payments,
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
};
