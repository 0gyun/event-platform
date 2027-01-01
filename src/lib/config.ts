// Assumptions A1-A5 from the week-2 vertical slice spec, separated as
// configuration so a family-meeting decision changes values, not logic.

function intFromEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export const config = {
  // A1: inventory hold duration in minutes.
  holdMinutes: intFromEnv("HOLD_MINUTES", 10),
  // Max quantity per ticket type in one order (spec assumption, default 10).
  maxQuantityPerType: intFromEnv("MAX_QUANTITY_PER_TYPE", 10),
  // A2: only quantity-based ('general') seating is implemented; other
  // seat_mode values are stored but not selectable in this slice.
  implementedSeatModes: ["general"] as const,
  // A3: phone OTP is out of scope. In development a fixed seed user is used
  // unless the `x-dev-user-phone` header / `dev_user_phone` cookie selects
  // another seed user. Disabled when NODE_ENV=production unless explicitly
  // enabled with ALLOW_DEV_AUTH=1 (never enable in real production).
  allowDevAuth:
    process.env.NODE_ENV !== "production" ||
    process.env.ALLOW_DEV_AUTH === "1",
  defaultDevUserPhone: process.env.DEV_USER_PHONE ?? "010-0000-0001",
  // A4: no real PG payment in this slice. Order creation ends at 'held';
  // the next slice attaches payment confirmation to the same order states.
  // A5: refund policy is display-only text from events.refund_policy_text.
} as const;
