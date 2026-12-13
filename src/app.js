const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { findAvailableRooms, InvalidSearchError } = require("./availability");
const { readJson } = require("./storage");

const BASE_URL = "http://localhost";
const PUBLIC_DIR = path.join(__dirname, "..", "public");
const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8"
};

function sendJson(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(data, null, 2));
}

function decodePath(pathname) {
  try {
    return decodeURIComponent(pathname);
  } catch {
    return null;
  }
}

function findPublicFile(pathname) {
  const decodedPath = decodePath(pathname);
  if (decodedPath === null) {
    return null;
  }
  const file = path.join(PUBLIC_DIR, decodedPath === "/" ? "index.html" : decodedPath);
  const isInsidePublicDir = file.startsWith(PUBLIC_DIR + path.sep);
  const isServable = path.extname(file) in MIME_TYPES && fs.existsSync(file);
  return isInsidePublicDir && isServable ? file : null;
}

function serveFile(res, file) {
  res.writeHead(200, { "Content-Type": MIME_TYPES[path.extname(file)] });
  res.end(fs.readFileSync(file));
}

function parseCapacity(value) {
  if (value === null || value === "") {
    return undefined;
  }
  return /^\d+$/.test(value) ? Number(value) : NaN;
}

function searchAvailability(res, dataDir, params) {
  try {
    const rooms = findAvailableRooms(
      readJson(dataDir, "rooms.json"),
      readJson(dataDir, "reservations.json"),
      {
        date: params.get("date"),
        start: params.get("start"),
        end: params.get("end"),
        capacity: parseCapacity(params.get("capacity"))
      }
    );
    return sendJson(res, 200, rooms);
  } catch (error) {
    if (error instanceof InvalidSearchError) {
      return sendJson(res, 400, { error: error.message });
    }
    throw error;
  }
}

function createApp({ dataDir }) {
  return http.createServer(function(req, res) {
    if (!URL.canParse(req.url, BASE_URL)) {
      return sendJson(res, 400, { error: "URL invalide" });
    }
    const url = new URL(req.url, BASE_URL);

    if (req.method === "GET" && url.pathname === "/api/health") {
      return sendJson(res, 200, { status: "ok" });
    }

    if (req.method === "GET" && url.pathname === "/api/rooms") {
      return sendJson(res, 200, readJson(dataDir, "rooms.json"));
    }

    if (req.method === "GET" && url.pathname === "/api/reservations") {
      return sendJson(res, 200, readJson(dataDir, "reservations.json"));
    }

    if (req.method === "GET" && url.pathname === "/api/availability") {
      return searchAvailability(res, dataDir, url.searchParams);
    }

    if (url.pathname.startsWith("/api/reservations")) {
      return sendJson(res, 501, {
        error: "Fonctionnalite non implementee",
        message: "La gestion des reservations reste a developper."
      });
    }

    const publicFile = req.method === "GET" ? findPublicFile(url.pathname) : null;
    if (publicFile) {
      return serveFile(res, publicFile);
    }

    return sendJson(res, 404, { error: "Route inconnue" });
  });
}

module.exports = { createApp };
