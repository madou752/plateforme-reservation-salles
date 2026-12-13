const test = require("node:test");
const assert = require("node:assert/strict");
const { findAvailableRooms, InvalidSearchError } = require("../src/availability");

const rooms = [
  { id: 1, name: "Large", capacity: 30 },
  { id: 2, name: "Small", capacity: 8 },
  { id: 3, name: "Medium", capacity: 12 }
];
const reservations = [
  { id: 1, roomId: 2, date: "2026-11-10", start: "10:00", end: "12:00" }
];

function search(criteria) {
  const defaults = { date: "2026-11-10", start: "10:00", end: "12:00" };
  return findAvailableRooms(rooms, reservations, { ...defaults, ...criteria })
    .map(function(room) { return room.name; });
}

const slotCases = [
  { name: "identical slot", start: "10:00", end: "12:00", available: false },
  { name: "overlap at the start", start: "09:00", end: "10:30", available: false },
  { name: "overlap at the end", start: "11:30", end: "13:00", available: false },
  { name: "search inside the reservation", start: "10:30", end: "11:00", available: false },
  { name: "reservation inside the search", start: "09:00", end: "13:00", available: false },
  { name: "slot ending when the reservation starts", start: "09:00", end: "10:00", available: true },
  { name: "slot starting when the reservation ends", start: "12:00", end: "13:00", available: true }
];

for (const { name, start, end, available } of slotCases) {
  test(`booked room is ${available ? "available" : "unavailable"} for ${name}`, function() {
    assert.equal(search({ start, end }).includes("Small"), available);
  });
}

test("a reservation on another day does not block the room", function() {
  assert.ok(search({ date: "2026-11-11" }).includes("Small"));
});

test("a reservation only blocks its own room", function() {
  assert.deepEqual(search({}), ["Medium", "Large"]);
});

test("rooms are sorted by capacity without changing the input", function() {
  const before = structuredClone(rooms);
  assert.deepEqual(search({ date: "2026-11-11" }), ["Small", "Medium", "Large"]);
  assert.deepEqual(rooms, before);
});

test("capacity keeps rooms that are exactly large enough", function() {
  assert.deepEqual(search({ capacity: 12 }), ["Medium", "Large"]);
  assert.deepEqual(search({ capacity: 13 }), ["Large"]);
});

test("no room is returned when the capacity is too high", function() {
  assert.deepEqual(search({ capacity: 31 }), []);
});

const invalidCriteria = [
  { date: undefined }, { date: "2026-02-30" }, { start: undefined }, { start: "9:00" },
  { end: "24:00" }, { start: "12:00", end: "12:00" }, { start: "13:00", end: "12:00" },
  { capacity: 0 }, { capacity: -1 }, { capacity: 1.5 }, { capacity: NaN }, { capacity: "12" }
];

for (const criteria of invalidCriteria) {
  test(`invalid search is rejected: ${Object.entries(criteria).join(" ")}`, function() {
    assert.throws(function() { search(criteria); }, InvalidSearchError);
  });
}
