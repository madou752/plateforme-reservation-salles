const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { startTestApp } = require("./helpers");

let app;

before(async function() {
  app = await startTestApp();
});

after(async function() {
  await app.stop();
});

async function search(query) {
  const response = await fetch(app.baseUrl + "/api/availability?" + query);
  return { status: response.status, body: await response.json() };
}

test("GET /api/availability returns the free rooms, smallest first", async function() {
  const { status, body } = await search("date=2026-11-10&start=10:00&end=11:00&capacity=8");
  assert.equal(status, 200);
  assert.deepEqual(body.map(function(room) { return room.name; }), ["Pixel", "Horizon", "Agora"]);
});

test("GET /api/availability does not filter by capacity when it is missing or empty", async function() {
  const slot = "date=2026-12-01&start=10:00&end=11:00";
  assert.equal((await search(slot)).body.length, 4);
  assert.equal((await search(slot + "&capacity=")).body.length, 4);
});

test("GET /api/availability returns an empty list when no room matches", async function() {
  const { status, body } = await search("date=2026-12-01&start=10:00&end=11:00&capacity=100");
  assert.equal(status, 200);
  assert.deepEqual(body, []);
});

const invalidQueries = [
  "",
  "date=2026-11-10&start=11:00&end=10:00",
  "date=2026-11-10&start=10:00&end=11:00&capacity=abc",
  "date=2026-11-10&start=10:00&end=11:00&capacity=1.5",
  "date=2026-11-10&start=10:00&end=11:00&capacity=0"
];

for (const query of invalidQueries) {
  test(`GET /api/availability returns 400 for "${query}"`, async function() {
    const { status, body } = await search(query);
    assert.equal(status, 400);
    assert.equal(typeof body.error, "string");
  });
}
