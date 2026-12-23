import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env";
import { errorHandler } from "./middlewares/errorHandler";
import { notFound } from "./middlewares/notFound";
import { verifyOrigin } from "./middlewares/verifyOrigin";
import authRoutes from "./modules/auth/auth.routes";
import bookingsRoutes from "./modules/bookings/bookings.routes";
import dashboardRoutes from "./modules/dashboard/dashboard.routes";
import paymentsRoutes from "./modules/payments/payments.routes";
import servicesRoutes from "./modules/services/services.routes";
import usersRoutes from "./modules/users/users.routes";

const app = express();

if (env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

app.use(helmet());
app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(verifyOrigin);

app.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "HomeServe API is running",
  });
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/users", usersRoutes);
app.use("/api/v1/services", servicesRoutes);
app.use("/api/v1/bookings", bookingsRoutes);
app.use("/api/v1/payments", paymentsRoutes);
app.use("/api/v1/dashboard", dashboardRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
