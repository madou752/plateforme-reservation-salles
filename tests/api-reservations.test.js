const { test, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const { writeFileSync } = require("node:fs");
const { readJson } = require("../src/storage");
const { startTestApp } = require("./helpers");

const validInput = {
  roomId: 4, title: "Meeting", date: "2026-11-10", start: "09:00", end: "10:00", contact: "team@example.fr"
};

let app;

beforeEach(async function() {
  app = await startTestApp();
});

afterEach(async function() {
  await app.stop();
});

function send(method, path, body) {
  return fetch(app.baseUrl + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body)
  });
}

function storedReservations() {
  return readJson(app.dataDir, "reservations.json");
}

test("POST /api/reservations creates and stores a reservation", async function() {
  const response = await send("POST", "/api/reservations", validInput);
  const created = await response.json();
  assert.equal(response.status, 201);
  assert.deepEqual(created, { id: 4, ...validInput });
  assert.deepEqual(storedReservations().at(-1), created);
});

test("GET /api/reservations/:id returns one reservation", async function() {
  const response = await fetch(app.baseUrl + "/api/reservations/2");
  assert.equal(response.status, 200);
  assert.equal((await response.json()).title, "Atelier architecture");
});

test("PUT /api/reservations/:id replaces and stores the reservation", async function() {
  const response = await send("PUT", "/api/reservations/1", validInput);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { id: 1, ...validInput });
  assert.deepEqual(storedReservations().map((reservation) => reservation.id), [1, 2, 3]);
  assert.equal(storedReservations()[0].title, "Meeting");
});

test("DELETE /api/reservations/:id removes the reservation", async function() {
  const response = await send("DELETE", "/api/reservations/1");
  assert.equal(response.status, 204);
  assert.equal(await response.text(), "");
  assert.deepEqual(storedReservations().map((reservation) => reservation.id), [2, 3]);
  assert.equal((await fetch(app.baseUrl + "/api/reservations/1")).status, 404);
});

const rejectedRequests = [
  { name: "invalid JSON", method: "POST", path: "/api/reservations", body: "{oops", status: 400 },
  { name: "empty body", method: "POST", path: "/api/reservations", body: "", status: 400 },
  { name: "missing fields", method: "POST", path: "/api/reservations", body: {}, status: 400 },
  { name: "invalid JSON on update", method: "PUT", path: "/api/reservations/1", body: "{oops", status: 400 },
  { name: "unknown id on read", method: "GET", path: "/api/reservations/99", status: 404 },
  { name: "unknown id on update", method: "PUT", path: "/api/reservations/99", body: validInput, status: 404 },
  { name: "unknown id on delete", method: "DELETE", path: "/api/reservations/99", status: 404 },
  { name: "id that is not a number", method: "GET", path: "/api/reservations/abc", status: 404 },
  {
    name: "overlapping slot", method: "POST", path: "/api/reservations",
    body: { ...validInput, roomId: 1, start: "11:00", end: "13:00" }, status: 409
  }
];

for (const { name, method, path, body, status } of rejectedRequests) {
  test(`${method} ${path} returns ${status} for ${name} and stores nothing`, async function() {
    const before = storedReservations();
    const response = await send(method, path, body);
    assert.equal(response.status, status);
    assert.equal(typeof (await response.json()).error, "string");
    assert.deepEqual(storedReservations(), before);
  });
}

test("two simultaneous requests for the same slot create only one reservation", async function() {
  const responses = await Promise.all([
    send("POST", "/api/reservations", validInput),
    send("POST", "/api/reservations", validInput)
  ]);
  assert.deepEqual(responses.map((response) => response.status).sort(), [201, 409]);
  assert.equal(storedReservations().length, 4);
});

test("an unexpected error returns 500 and keeps the server running", async function(t) {
  t.mock.method(console, "error", function() {});
  writeFileSync(app.dataDir + "/reservations.json", "broken");
  assert.equal((await fetch(app.baseUrl + "/api/reservations")).status, 500);
  assert.equal((await fetch(app.baseUrl + "/api/health")).status, 200);
});
