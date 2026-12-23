import { BookingStatus, Prisma, Role } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { AppError } from "../../utils/AppError";
import {
  CreateBookingInput,
  ListBookingsQuery,
} from "./bookings.validation";

const bookingSelect = {
  id: true,
  customerId: true,
  providerId: true,
  serviceId: true,
  startAt: true,
  endAt: true,
  durationMinutes: true,
  totalAmount: true,
  status: true,
  address: true,
  notes: true,
  createdAt: true,
  updatedAt: true,
  service: {
    select: {
      id: true,
      title: true,
      category: true,
    },
  },
  customer: {
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
    },
  },
  provider: {
    select: {
      id: true,
      name: true,
      phone: true,
    },
  },
} as const;

export const createBooking = async (
  customerId: string,
  input: CreateBookingInput
) => {
  const startAt = new Date(input.startAt);
  if (Number.isNaN(startAt.getTime()) || startAt <= new Date()) {
    throw new AppError("Booking start time must be in the future", 400);
  }

  const service = await prisma.service.findFirst({
    where: { id: input.serviceId, isActive: true },
    select: {
      id: true,
      providerId: true,
      price: true,
      durationMinutes: true,
      provider: { select: { isBlocked: true } },
    },
  });

  if (!service || service.provider.isBlocked) {
    throw new AppError("Active service not found", 404);
  }

  if (service.providerId === customerId) {
    throw new AppError("You cannot book your own service", 400);
  }

  const endAt = new Date(startAt.getTime() + service.durationMinutes * 60_000);

  try {
    return await prisma.$transaction(
      async (tx) => {
        const overlapping = await tx.booking.findFirst({
          where: {
            providerId: service.providerId,
            status: { not: "CANCELLED" },
            startAt: { lt: endAt },
            endAt: { gt: startAt },
          },
          select: { id: true },
        });

        if (overlapping) {
          throw new AppError(
            "Provider already has a booking during the selected time slot",
            409
          );
        }

        return tx.booking.create({
          data: {
            customerId,
            providerId: service.providerId,
            serviceId: service.id,
            startAt,
            endAt,
            durationMinutes: service.durationMinutes,
            totalAmount: service.price,
            status: "PENDING",
            address: input.address,
            notes: input.notes,
          },
          select: bookingSelect,
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );
  } catch (err) {
    if (err instanceof AppError) {
      throw err;
    }
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      (err.code === "P2034" || err.code === "P2004")
    ) {
      throw new AppError(
        "Provider already has a booking during the selected time slot",
        409
      );
    }
    throw err;
  }
};

export const listBookings = async (
  where: Prisma.BookingWhereInput,
  query: ListBookingsQuery
) => {
  const fullWhere: Prisma.BookingWhereInput = {
    ...where,
    ...(query.status ? { status: query.status } : {}),
  };
  const skip = (query.page - 1) * query.limit;

  const [bookings, total] = await Promise.all([
    prisma.booking.findMany({
      where: fullWhere,
      select: bookingSelect,
      orderBy: { startAt: "desc" },
      skip,
      take: query.limit,
    }),
    prisma.booking.count({ where: fullWhere }),
  ]);

  return {
    bookings,
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
};

export const getBookingById = async (
  id: string,
  userId: string,
  role: Role
) => {
  const booking = await prisma.booking.findUnique({
    where: { id },
    select: bookingSelect,
  });

  if (!booking) {
    throw new AppError("Booking not found", 404);
  }

  if (
    role !== "ADMIN" &&
    booking.customerId !== userId &&
    booking.providerId !== userId
  ) {
    throw new AppError("You do not have access to this booking", 403);
  }

  return booking;
};

export const cancelBooking = async (
  id: string,
  actorId: string,
  actorRole: Role
) => {
  const booking = await prisma.booking.findUnique({
    where: { id },
    select: { id: true, customerId: true, providerId: true, status: true },
  });

  if (!booking) {
    throw new AppError("Booking not found", 404);
  }

  if (booking.status === "COMPLETED" || booking.status === "CANCELLED") {
    throw new AppError(`Cannot cancel a ${booking.status} booking`, 400);
  }

  if (actorRole === "CUSTOMER") {
    if (booking.customerId !== actorId) {
      throw new AppError("You can only cancel your own bookings", 403);
    }
    if (booking.status !== "PENDING") {
      throw new AppError(
        "Paid or approved bookings require admin approval to cancel",
        403
      );
    }
  } else if (actorRole === "SERVICE_PROVIDER") {
    if (booking.providerId !== actorId) {
      throw new AppError("You can only cancel your own bookings", 403);
    }
    if (booking.status !== "PENDING") {
      throw new AppError(
        "Paid or approved bookings require admin approval to cancel",
        403
      );
    }
  }

  return prisma.booking.update({
    where: { id },
    data: { status: "CANCELLED" },
    select: bookingSelect,
  });
};

export const updateBookingStatusByProvider = async (
  id: string,
  providerId: string,
  nextStatus: Extract<BookingStatus, "APPROVED" | "COMPLETED" | "CANCELLED">
) => {
  const booking = await prisma.booking.findUnique({
    where: { id },
    select: { id: true, providerId: true, status: true },
  });

  if (!booking) {
    throw new AppError("Booking not found", 404);
  }

  if (booking.providerId !== providerId) {
    throw new AppError("You can only manage your own bookings", 403);
  }

  const allowedTransitions: Record<BookingStatus, BookingStatus[]> = {
    PENDING: ["CANCELLED"],
    PAID: ["APPROVED"],
    APPROVED: ["COMPLETED"],
    COMPLETED: [],
    CANCELLED: [],
  };

  if (!allowedTransitions[booking.status].includes(nextStatus)) {
    throw new AppError(
      `Invalid status transition from ${booking.status} to ${nextStatus}`,
      400
    );
  }

  return prisma.booking.update({
    where: { id },
    data: { status: nextStatus },
    select: bookingSelect,
  });
};
