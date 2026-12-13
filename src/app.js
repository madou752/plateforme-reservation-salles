const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { json } = require("node:stream/consumers");
const { findAvailableRooms, InvalidSearchError } = require("./availability");
const {
  ReservationError,
  ValidationError,
  findReservation,
  createReservation,
  updateReservation
} = require("./reservations");
const { readJson, writeJson } = require("./storage");

const BASE_URL = "http://localhost";
const RESERVATION_PATH = /^\/api\/reservations\/(\d+)$/;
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

async function readJsonBody(req) {
  try {
    return await json(req);
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new ValidationError("Le corps de la requete doit etre un JSON valide.");
    }
    throw error;
  }
}

async function postReservation(req, res, dataDir) {
  const input = await readJsonBody(req);
  const reservations = readJson(dataDir, "reservations.json");
  const created = createReservation(readJson(dataDir, "rooms.json"), reservations, input);
  writeJson(dataDir, "reservations.json", [...reservations, created]);
  return sendJson(res, 201, created);
}

function getReservation(res, dataDir, id) {
  return sendJson(res, 200, findReservation(readJson(dataDir, "reservations.json"), id));
}

async function putReservation(req, res, dataDir, id) {
  const input = await readJsonBody(req);
  const reservations = readJson(dataDir, "reservations.json");
  const updated = updateReservation(readJson(dataDir, "rooms.json"), reservations, id, input);
  writeJson(dataDir, "reservations.json", reservations.map(function(reservation) {
    return reservation.id === id ? updated : reservation;
  }));
  return sendJson(res, 200, updated);
}

function deleteReservation(res, dataDir, id) {
  const reservations = readJson(dataDir, "reservations.json");
  const deleted = findReservation(reservations, id);
  writeJson(dataDir, "reservations.json", reservations.filter(function(reservation) {
    return reservation !== deleted;
  }));
  res.writeHead(204);
  res.end();
}

function sendError(res, error) {
  if (error instanceof ReservationError) {
    return sendJson(res, error.status, { error: error.message });
  }
  console.error(error);
  return sendJson(res, 500, { error: "Erreur interne du serveur" });
}

function createApp({ dataDir }) {
  async function handleRequest(req, res) {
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

    if (req.method === "POST" && url.pathname === "/api/reservations") {
      return postReservation(req, res, dataDir);
    }

    const reservationId = Number(url.pathname.match(RESERVATION_PATH)?.[1]);
    if (req.method === "GET" && reservationId) {
      return getReservation(res, dataDir, reservationId);
    }
    if (req.method === "PUT" && reservationId) {
      return putReservation(req, res, dataDir, reservationId);
    }
    if (req.method === "DELETE" && reservationId) {
      return deleteReservation(res, dataDir, reservationId);
    }

    const publicFile = req.method === "GET" ? findPublicFile(url.pathname) : null;
    if (publicFile) {
      return serveFile(res, publicFile);
    }

    return sendJson(res, 404, { error: "Route inconnue" });
  }

  return http.createServer(function(req, res) {
    handleRequest(req, res).catch(function(error) { sendError(res, error); });
  });
}

module.exports = { createApp };
