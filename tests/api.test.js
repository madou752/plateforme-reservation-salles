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

test("GET /api/health returns ok", async function() {
  const response = await fetch(app.baseUrl + "/api/health");
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "ok" });
});

test("GET /api/rooms returns the rooms", async function() {
  const response = await fetch(app.baseUrl + "/api/rooms");
  const rooms = await response.json();
  assert.equal(response.status, 200);
  assert.deepEqual(rooms.map((room) => room.name), ["Atlas", "Horizon", "Pixel", "Agora"]);
});

const staticFiles = [
  { path: "/", type: "text/html", content: "<!DOCTYPE html>" },
  { path: "/app.js", type: "text/javascript", content: "loadRooms" },
  { path: "/style.css", type: "text/css", content: ".room" }
];

for (const { path, type, content } of staticFiles) {
  test(`GET ${path} is served as ${type}`, async function() {
    const response = await fetch(app.baseUrl + path);
    assert.equal(response.status, 200);
    assert.ok(response.headers.get("content-type").startsWith(type));
    assert.ok((await response.text()).includes(content));
  });
}

for (const path of ["/unknown", "/unknown.js", "/api/unknown", "/..%2fserver.js", "/%zz"]) {
  test(`GET ${path} returns 404`, async function() {
    const response = await fetch(app.baseUrl + path);
    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), { error: "Route inconnue" });
  });
}

test("a malformed URL returns 400 instead of crashing the server", async function() {
  const response = await fetch(app.baseUrl + "//");
  assert.equal(response.status, 400);
});
