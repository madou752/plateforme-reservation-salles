const path = require("node:path");
const { createApp } = require("./src/app");

const PORT = process.env.PORT || 3000;

createApp({ dataDir: path.join(__dirname, "data") }).listen(PORT, function() {
  console.log("Application disponible sur http://localhost:" + PORT);
});
