const test = require("node:test");
const assert = require("node:assert/strict");
const {
  ValidationError,
  NotFoundError,
  ConflictError,
  findReservation,
  createReservation,
  updateReservation
} = require("../src/reservations");

const rooms = [{ id: 1 }, { id: 2 }];
const reservations = [
  { id: 4, roomId: 1, title: "Morning", date: "2026-11-10", start: "10:00", end: "12:00", contact: "a@example.fr" },
  { id: 7, roomId: 1, title: "Afternoon", date: "2026-11-10", start: "14:00", end: "16:00", contact: "b@example.fr" }
];
const validInput = {
  roomId: 1, title: "Meeting", date: "2026-11-10", start: "12:00", end: "14:00", contact: "team@example.fr"
};

function create(changes) {
  return createReservation(rooms, reservations, { ...validInput, ...changes });
}

function update(id, changes) {
  return updateReservation(rooms, reservations, id, { ...validInput, ...changes });
}

test("a created reservation gets the highest id plus one", function() {
  assert.deepEqual(create({}), { id: 8, ...validInput });
});

test("the first reservation gets id 1", function() {
  assert.equal(createReservation(rooms, [], validInput).id, 1);
});

test("title and contact are trimmed, unknown fields and the given id are ignored", function() {
  const created = create({ id: 99, title: "  Meeting ", contact: " team@example.fr ", admin: true });
  assert.deepEqual(created, { id: 8, ...validInput });
});

const invalidChanges = [
  { roomId: undefined }, { roomId: 99 }, { roomId: "1" },
  { title: undefined }, { title: "" }, { title: "   " }, { title: 42 },
  { date: undefined }, { date: "2026-02-30" }, { date: "10/11/2026" },
  { start: undefined }, { start: "9:00" }, { end: undefined }, { end: "24:00" },
  { start: "13:00", end: "13:00" }, { start: "14:00", end: "13:00" },
  { contact: undefined }, { contact: "team" }, { contact: "team@example" }, { contact: "a b@example.fr" }
];

for (const changes of invalidChanges) {
  test(`invalid reservation is rejected with 400: ${JSON.stringify(changes, (key, value) => value ?? null)}`, function() {
    assert.throws(function() { create(changes); }, function(error) {
      return error instanceof ValidationError && error.status === 400;
    });
    assert.throws(function() { update(4, changes); }, ValidationError);
  });
}

for (const input of [null, undefined, "text", 42, []]) {
  test(`input that is not a reservation object is rejected: ${JSON.stringify(input)}`, function() {
    assert.throws(function() { createReservation(rooms, reservations, input); }, ValidationError);
  });
}

const slotCases = [
  { name: "identical slot", changes: { start: "10:00", end: "12:00" }, conflict: true },
  { name: "overlap at the start", changes: { start: "09:00", end: "10:01" }, conflict: true },
  { name: "overlap at the end", changes: { start: "11:59", end: "13:00" }, conflict: true },
  { name: "slot inside a reservation", changes: { start: "10:30", end: "11:00" }, conflict: true },
  { name: "slot around a reservation", changes: { start: "09:00", end: "13:00" }, conflict: true },
  { name: "slot touching both neighbours", changes: { start: "12:00", end: "14:00" }, conflict: false },
  { name: "same slot in another room", changes: { start: "10:00", end: "12:00", roomId: 2 }, conflict: false },
  { name: "same slot on another day", changes: { start: "10:00", end: "12:00", date: "2026-11-11" }, conflict: false }
];

for (const { name, changes, conflict } of slotCases) {
  test(`creation is ${conflict ? "rejected with 409" : "accepted"} for ${name}`, function() {
    if (!conflict) {
      assert.equal(create(changes).id, 8);
      return;
    }
    assert.throws(function() { create(changes); }, function(error) {
      return error instanceof ConflictError && error.status === 409;
    });
  });
}

test("an update may keep or shift its own slot", function() {
  assert.equal(update(4, { start: "10:00", end: "12:00", title: "Renamed" }).title, "Renamed");
  assert.equal(update(4, { start: "11:00", end: "13:00" }).start, "11:00");
});

test("an update cannot overlap another reservation", function() {
  assert.throws(function() { update(4, { start: "13:00", end: "15:00" }); }, ConflictError);
});

test("an unknown reservation is rejected with 404", function() {
  assert.equal(findReservation(reservations, 7).title, "Afternoon");
  for (const action of [
    function() { findReservation(reservations, 99); },
    function() { update(99, {}); }
  ]) {
    assert.throws(action, function(error) {
      return error instanceof NotFoundError && error.status === 404;
    });
  }
});

test("business rules never change the given list", function() {
  const snapshot = structuredClone(reservations);
  create({});
  update(4, {});
  assert.deepEqual(reservations, snapshot);
});
