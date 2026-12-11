import { test } from "node:test";
import assert from "node:assert/strict";
import { bookingBlock, canCancel } from "../src/rules.ts";
const now = new Date("2029-01-01T00:00:00Z"), later = "2030-01-01T00:00:00Z", past = "2028-01-01T00:00:00Z";

test("booking is blocked when sold out or started", () => {
  assert.equal(bookingBlock({ seats: 3, startsAt: later }, now), null);
  assert.equal(bookingBlock({ seats: 0, startsAt: later }, now), "Sold out");
  assert.equal(bookingBlock({ seats: 3, startsAt: past }, now), "Already started");
});
test("only confirmed bookings of future events can be cancelled", () => {
  assert.equal(canCancel({ status: "confirmed", startsAt: later }, now), true);
  assert.equal(canCancel({ status: "cancelled", startsAt: later }, now), false);
  assert.equal(canCancel({ status: "confirmed", startsAt: past }, now), false);
});
