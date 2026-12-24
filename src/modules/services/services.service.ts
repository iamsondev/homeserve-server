import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { AppError } from "../../utils/AppError";
import {
  deleteCloudinaryAsset,
  uploadImageBuffer,
} from "../../utils/cloudinary";
import {
  CreateServiceInput,
  ListServicesQuery,
  UpdateServiceInput,
} from "./services.validation";

const serviceSelect = {
  id: true,
  title: true,
  description: true,
  category: true,
  price: true,
  durationMinutes: true,
  isActive: true,
  imageUrl: true,
  providerId: true,
  createdAt: true,
  updatedAt: true,
  provider: {
    select: {
      id: true,
      name: true,
    },
  },
} as const;

const buildListWhere = (
  query: ListServicesQuery,
  extra: Prisma.ServiceWhereInput
): Prisma.ServiceWhereInput => ({
  ...extra,
  ...(query.category
    ? { category: { equals: query.category, mode: "insensitive" } }
    : {}),
  ...(query.search
    ? {
        OR: [
          { title: { contains: query.search, mode: "insensitive" } },
          { description: { contains: query.search, mode: "insensitive" } },
        ],
      }
    : {}),
});

export const listPublicServices = async (query: ListServicesQuery) => {
  const where = buildListWhere(query, { isActive: true });
  const skip = (query.page - 1) * query.limit;

  const [services, total] = await Promise.all([
    prisma.service.findMany({
      where,
      select: serviceSelect,
      orderBy: { [query.sortBy]: query.sortOrder },
      skip,
      take: query.limit,
    }),
    prisma.service.count({ where }),
  ]);

  return {
    services,
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
};

export const listProviderServices = async (
  providerId: string,
  query: ListServicesQuery
) => {
  const where = buildListWhere(query, { providerId });
  const skip = (query.page - 1) * query.limit;

  const [services, total] = await Promise.all([
    prisma.service.findMany({
      where,
      select: serviceSelect,
      orderBy: { [query.sortBy]: query.sortOrder },
      skip,
      take: query.limit,
    }),
    prisma.service.count({ where }),
  ]);

  return {
    services,
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
};

export const getServiceById = async (id: string) => {
  const service = await prisma.service.findFirst({
    where: { id, isActive: true },
    select: serviceSelect,
  });

  if (!service) {
    throw new AppError("Service not found", 404);
  }

  return service;
};

export const createService = async (
  providerId: string,
  input: CreateServiceInput,
  fileBuffer?: Buffer
) => {
  let uploaded: { secureUrl: string; publicId: string } | null = null;

  if (fileBuffer) {
    uploaded = await uploadImageBuffer(fileBuffer, "homeserve/services");
  }

  try {
    return await prisma.service.create({
      data: {
        ...input,
        providerId,
        ...(uploaded
          ? {
              imageUrl: uploaded.secureUrl,
              imagePublicId: uploaded.publicId,
            }
          : {}),
      },
      select: serviceSelect,
    });
  } catch (err) {
    if (uploaded) {
      await deleteCloudinaryAsset(uploaded.publicId);
    }
    throw err;
  }
};

export const updateService = async (
  id: string,
  providerId: string,
  input: UpdateServiceInput
) => {
  const existing = await prisma.service.findUnique({
    where: { id },
    select: { id: true, providerId: true },
  });

  if (!existing) {
    throw new AppError("Service not found", 404);
  }

  if (existing.providerId !== providerId) {
    throw new AppError("You can only modify your own services", 403);
  }

  return prisma.service.update({
    where: { id },
    data: input,
    select: serviceSelect,
  });
};

export const deleteOrDeactivateService = async (
  id: string,
  providerId: string
) => {
  const existing = await prisma.service.findUnique({
    where: { id },
    select: {
      id: true,
      providerId: true,
      _count: { select: { bookings: true } },
    },
  });

  if (!existing) {
    throw new AppError("Service not found", 404);
  }

  if (existing.providerId !== providerId) {
    throw new AppError("You can only delete your own services", 403);
  }

  if (existing._count.bookings > 0) {
    const deactivated = await prisma.service.update({
      where: { id },
      data: { isActive: false },
      select: serviceSelect,
    });
    return { action: "deactivated" as const, service: deactivated };
  }

  await prisma.service.delete({ where: { id } });
  return { action: "deleted" as const, service: null };
};

export const uploadServiceImage = async (
  id: string,
  providerId: string,
  fileBuffer: Buffer
) => {
  const existing = await prisma.service.findUnique({
    where: { id },
    select: { id: true, providerId: true, imagePublicId: true },
  });

  if (!existing) {
    throw new AppError("Service not found", 404);
  }

  if (existing.providerId !== providerId) {
    throw new AppError("You can only update images for your own services", 403);
  }

  const uploaded = await uploadImageBuffer(fileBuffer, "homeserve/services");

  try {
    const updated = await prisma.service.update({
      where: { id },
      data: {
        imageUrl: uploaded.secureUrl,
        imagePublicId: uploaded.publicId,
      },
      select: serviceSelect,
    });

    if (existing.imagePublicId) {
      await deleteCloudinaryAsset(existing.imagePublicId);
    }

    return updated;
  } catch (err) {
    await deleteCloudinaryAsset(uploaded.publicId);
    throw err;
  }
};

export const removeServiceImage = async (id: string, providerId: string) => {
  const existing = await prisma.service.findUnique({
    where: { id },
    select: { id: true, providerId: true, imagePublicId: true },
  });

  if (!existing) {
    throw new AppError("Service not found", 404);
  }

  if (existing.providerId !== providerId) {
    throw new AppError("You can only remove images for your own services", 403);
  }

  const updated = await prisma.service.update({
    where: { id },
    data: {
      imageUrl: null,
      imagePublicId: null,
    },
    select: serviceSelect,
  });

  if (existing.imagePublicId) {
    await deleteCloudinaryAsset(existing.imagePublicId);
  }

  return updated;
};
