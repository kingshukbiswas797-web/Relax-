-- Enforce at most one active (PENDING or CONTACTED) enquiry per dedupeHash
-- to eliminate TOCTOU duplicate race conditions while still permitting repeat
-- submissions after an enquiry is RESOLVED or ARCHIVED.

CREATE UNIQUE INDEX "booking_enquiries_active_dedupe_uidx"
  ON "booking_enquiries"("dedupeHash")
  WHERE "status" IN ('PENDING', 'CONTACTED');

CREATE UNIQUE INDEX "table_reservation_enquiries_active_dedupe_uidx"
  ON "table_reservation_enquiries"("dedupeHash")
  WHERE "status" IN ('PENDING', 'CONTACTED');
