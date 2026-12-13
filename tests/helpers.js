const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { once } = require("node:events");
const { createApp } = require("../src/app");

const SOURCE_DATA_DIR = path.join(__dirname, "..", "data");

async function startTestApp() {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "reservation-tests-"));
  fs.cpSync(SOURCE_DATA_DIR, dataDir, { recursive: true });

  const server = createApp({ dataDir }).listen(0);
  await once(server, "listening");

  async function stop() {
    server.close();
    server.closeAllConnections();
    await once(server, "close");
    fs.rmSync(dataDir, { recursive: true, force: true });
  }

  return { baseUrl: `http://localhost:${server.address().port}`, dataDir, stop };
}

module.exports = { startTestApp };
