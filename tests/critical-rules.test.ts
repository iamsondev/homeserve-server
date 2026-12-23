import assert from "node:assert/strict";
import test from "node:test";
import { AppError } from "../src/utils/AppError";
import { parseDurationToMs } from "../src/utils/jwt";
import { registerSchema } from "../src/modules/auth/auth.validation";
import { createBookingSchema } from "../src/modules/bookings/bookings.validation";

test("parseDurationToMs parses valid durations and rejects unsafe ones", () => {
  assert.equal(parseDurationToMs("7d"), 7 * 24 * 60 * 60 * 1000);
  assert.equal(parseDurationToMs("3600s"), 3600 * 1000);
  assert.throws(() => parseDurationToMs("0d"));
  assert.throws(() => parseDurationToMs("400d"));
  assert.throws(() => parseDurationToMs("invalid"));
});

test("AppError preserves statusCode and operational flag", () => {
  const err = new AppError("Forbidden", 403);
  assert.equal(err.statusCode, 403);
  assert.equal(err.isOperational, true);
  assert.equal(err.message, "Forbidden");
});

test("registerSchema rejects short passwords and normalizes email", () => {
  const parsed = registerSchema.parse({
    name: "Test User",
    email: "USER@Example.com",
    password: "password123",
  });
  assert.equal(parsed.email, "user@example.com");
  assert.throws(() =>
    registerSchema.parse({
      name: "Test",
      email: "bad@example.com",
      password: "short",
    })
  );
});

test("createBookingSchema requires valid ISO datetime and address", () => {
  assert.throws(() =>
    createBookingSchema.parse({
      serviceId: "svc_1",
      startAt: "not-a-date",
      address: "123 Main St",
    })
  );
});
