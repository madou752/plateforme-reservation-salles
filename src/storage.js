const fs = require("node:fs");
const path = require("node:path");

function readJson(dataDir, file) {
  return JSON.parse(fs.readFileSync(path.join(dataDir, file), "utf8"));
}

function writeJson(dataDir, file, data) {
  const target = path.join(dataDir, file);
  const temporary = target + ".tmp";
  fs.writeFileSync(temporary, JSON.stringify(data, null, 2) + "\n");
  fs.renameSync(temporary, target);
}

module.exports = { readJson, writeJson };
