-- Ensure booking endAt is strictly after startAt
ALTER TABLE "Booking"
ADD CONSTRAINT "booking_end_after_start" CHECK ("endAt" > "startAt");

-- Enable btree_gist for combining equality (=) and range overlap (&&) in GiST
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- Prevent overlapping active bookings for the same provider (CANCELLED releases the slot)
ALTER TABLE "Booking"
ADD CONSTRAINT "no_overlapping_active_provider_bookings"
EXCLUDE USING gist (
  "providerId" WITH =,
  tstzrange("startAt", "endAt", '[)') WITH &&
)
WHERE ("status" != 'CANCELLED');

-- Ensure at most one PAID payment can settle a booking (supports FAILED/CANCELLED retries)
CREATE UNIQUE INDEX "one_paid_payment_per_booking"
ON "Payment" ("bookingId")
WHERE ("status" = 'PAID');
