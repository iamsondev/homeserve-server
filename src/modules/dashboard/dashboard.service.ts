import { BookingStatus, Role } from "@prisma/client";
import { prisma } from "../../config/prisma";

const mapBookingCounts = (
  grouped: Array<{ status: BookingStatus; _count: { _all: number } }>
): Record<BookingStatus, number> => {
  const counts: Record<BookingStatus, number> = {
    PENDING: 0,
    PAID: 0,
    APPROVED: 0,
    COMPLETED: 0,
    CANCELLED: 0,
  };
  for (const row of grouped) {
    counts[row.status] = row._count._all;
  }
  return counts;
};

export const getCustomerDashboard = async (customerId: string) => {
  const [groupedBookings, paidAggregate, recentBookings] = await Promise.all([
    prisma.booking.groupBy({
      by: ["status"],
      where: { customerId },
      _count: { _all: true },
    }),
    prisma.payment.aggregate({
      where: { customerId, status: "PAID" },
      _sum: { amount: true },
    }),
    prisma.booking.findMany({
      where: { customerId },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        startAt: true,
        endAt: true,
        totalAmount: true,
        status: true,
        createdAt: true,
        service: { select: { id: true, title: true, category: true } },
        provider: { select: { id: true, name: true } },
      },
    }),
  ]);

  const byStatus = mapBookingCounts(groupedBookings);
  const totalBookings = Object.values(byStatus).reduce((sum, n) => sum + n, 0);

  return {
    stats: {
      totalBookings,
      pendingBookings: byStatus.PENDING,
      completedBookings: byStatus.COMPLETED,
      totalPaidAmount: Number(paidAggregate._sum.amount ?? 0),
    },
    recentBookings,
  };
};

export const getProviderDashboard = async (providerId: string) => {
  const [servicesCount, groupedBookings, earningsAggregate, recentBookings] =
    await Promise.all([
      prisma.service.count({ where: { providerId } }),
      prisma.booking.groupBy({
        by: ["status"],
        where: { providerId },
        _count: { _all: true },
      }),
      prisma.payment.aggregate({
        where: { status: "PAID", booking: { providerId } },
        _sum: { amount: true },
      }),
      prisma.booking.findMany({
        where: { providerId },
        orderBy: { createdAt: "desc" },
        take: 5,
        select: {
          id: true,
          startAt: true,
          endAt: true,
          totalAmount: true,
          status: true,
          createdAt: true,
          service: { select: { id: true, title: true } },
          customer: { select: { id: true, name: true } },
        },
      }),
    ]);

  const bookingCountsByStatus = mapBookingCounts(groupedBookings);

  return {
    stats: {
      servicesCount,
      bookingCountsByStatus,
      totalVerifiedEarnings: Number(earningsAggregate._sum.amount ?? 0),
    },
    recentBookings,
  };
};

export const getAdminDashboard = async () => {
  const [
    groupedUsers,
    totalServices,
    groupedBookings,
    paymentAggregate,
    recentUsers,
    recentBookings,
    recentPayments,
  ] = await Promise.all([
    prisma.user.groupBy({
      by: ["role"],
      _count: { _all: true },
    }),
    prisma.service.count(),
    prisma.booking.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
    prisma.payment.aggregate({
      where: { status: "PAID" },
      _sum: { amount: true },
      _count: { _all: true },
    }),
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isBlocked: true,
        createdAt: true,
      },
    }),
    prisma.booking.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        startAt: true,
        totalAmount: true,
        status: true,
        createdAt: true,
        service: { select: { id: true, title: true } },
        customer: { select: { id: true, name: true } },
        provider: { select: { id: true, name: true } },
      },
    }),
    prisma.payment.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        bookingId: true,
        amount: true,
        currency: true,
        status: true,
        transactionId: true,
        paidAt: true,
        createdAt: true,
        customer: { select: { id: true, name: true, email: true } },
      },
    }),
  ]);

  const usersByRole: Record<Role, number> = {
    CUSTOMER: 0,
    SERVICE_PROVIDER: 0,
    ADMIN: 0,
  };
  for (const row of groupedUsers) {
    usersByRole[row.role] = row._count._all;
  }

  return {
    stats: {
      usersByRole,
      totalServices,
      bookingCountsByStatus: mapBookingCounts(groupedBookings),
      verifiedPayments: {
        count: paymentAggregate._count._all,
        totalAmount: Number(paymentAggregate._sum.amount ?? 0),
      },
    },
    recentUsers,
    recentBookings,
    recentPayments,
  };
};
