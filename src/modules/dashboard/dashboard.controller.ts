import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import * as dashboardService from "./dashboard.service";

export const getCustomerDashboard = asyncHandler(
  async (req: Request, res: Response) => {
    const data = await dashboardService.getCustomerDashboard(req.user!.id);
    res.status(200).json({ success: true, data });
  }
);

export const getProviderDashboard = asyncHandler(
  async (req: Request, res: Response) => {
    const data = await dashboardService.getProviderDashboard(req.user!.id);
    res.status(200).json({ success: true, data });
  }
);

export const getAdminDashboard = asyncHandler(
  async (_req: Request, res: Response) => {
    const data = await dashboardService.getAdminDashboard();
    res.status(200).json({ success: true, data });
  }
);
