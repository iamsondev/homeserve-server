import { Request, Response } from "express";
import { AppError } from "../../utils/AppError";
import { asyncHandler } from "../../utils/asyncHandler";
import * as servicesService from "./services.service";
import {
  createServiceSchema,
  listServicesQuerySchema,
  serviceIdParamSchema,
  updateServiceSchema,
} from "./services.validation";

export const listPublicServices = asyncHandler(async (req: Request, res: Response) => {
  const query = listServicesQuerySchema.parse(req.query);
  const result = await servicesService.listPublicServices(query);

  res.status(200).json({
    success: true,
    data: result.services,
    meta: result.meta,
  });
});

export const listMyServices = asyncHandler(async (req: Request, res: Response) => {
  const query = listServicesQuerySchema.parse(req.query);
  const result = await servicesService.listProviderServices(req.user!.id, query);

  res.status(200).json({
    success: true,
    data: result.services,
    meta: result.meta,
  });
});

export const getServiceById = asyncHandler(async (req: Request, res: Response) => {
  const { id } = serviceIdParamSchema.parse(req.params);
  const service = await servicesService.getServiceById(id);

  res.status(200).json({
    success: true,
    data: { service },
  });
});

export const createService = asyncHandler(async (req: Request, res: Response) => {
  const input = createServiceSchema.parse(req.body);
  const service = await servicesService.createService(
    req.user!.id,
    input,
    req.file?.buffer
  );

  res.status(201).json({
    success: true,
    message: "Service created",
    data: { service },
  });
});

export const updateService = asyncHandler(async (req: Request, res: Response) => {
  const { id } = serviceIdParamSchema.parse(req.params);
  const input = updateServiceSchema.parse(req.body);
  const service = await servicesService.updateService(id, req.user!.id, input);

  res.status(200).json({
    success: true,
    message: "Service updated",
    data: { service },
  });
});

export const deleteService = asyncHandler(async (req: Request, res: Response) => {
  const { id } = serviceIdParamSchema.parse(req.params);
  const result = await servicesService.deleteOrDeactivateService(id, req.user!.id);

  res.status(200).json({
    success: true,
    message:
      result.action === "deactivated"
        ? "Service has existing bookings and was deactivated instead of deleted"
        : "Service deleted",
    data: result.service ? { service: result.service } : null,
  });
});

export const uploadServiceImage = asyncHandler(async (req: Request, res: Response) => {
  const { id } = serviceIdParamSchema.parse(req.params);
  if (!req.file) {
    throw new AppError("Image file is required", 400);
  }

  const service = await servicesService.uploadServiceImage(
    id,
    req.user!.id,
    req.file.buffer
  );

  res.status(200).json({
    success: true,
    message: "Service image uploaded",
    data: { service },
  });
});

export const removeServiceImage = asyncHandler(async (req: Request, res: Response) => {
  const { id } = serviceIdParamSchema.parse(req.params);
  const service = await servicesService.removeServiceImage(id, req.user!.id);

  res.status(200).json({
    success: true,
    message: "Service image removed",
    data: { service },
  });
});
