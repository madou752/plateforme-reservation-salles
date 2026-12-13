const { isValidDate, isValidTime, toMinutes, overlaps } = require("./time");

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

class ReservationError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

class ValidationError extends ReservationError {
  constructor(message) {
    super(400, message);
  }
}

class NotFoundError extends ReservationError {
  constructor(message) {
    super(404, message);
  }
}

class ConflictError extends ReservationError {
  constructor(message) {
    super(409, message);
  }
}

function trimmed(value) {
  return typeof value === "string" ? value.trim() : "";
}

function parseReservation(rooms, input) {
  if (input === null || typeof input !== "object") {
    throw new ValidationError("La reservation doit etre un objet JSON.");
  }
  const { roomId, date, start, end } = input;
  const title = trimmed(input.title);
  const contact = trimmed(input.contact);

  if (!rooms.some(function(room) { return room.id === roomId; })) {
    throw new ValidationError("La salle est obligatoire et doit exister.");
  }
  if (title === "") {
    throw new ValidationError("Le titre est obligatoire.");
  }
  if (!isValidDate(date)) {
    throw new ValidationError("La date est obligatoire, au format AAAA-MM-JJ.");
  }
  if (!isValidTime(start) || !isValidTime(end)) {
    throw new ValidationError("Les heures de debut et de fin sont obligatoires, au format HH:MM.");
  }
  if (toMinutes(start) >= toMinutes(end)) {
    throw new ValidationError("L'heure de debut doit etre avant l'heure de fin.");
  }
  if (!EMAIL_PATTERN.test(contact)) {
    throw new ValidationError("Le contact doit etre une adresse email valide.");
  }
  return { roomId, title, date, start, end, contact };
}

function assertSlotIsFree(reservations, candidate) {
  const conflict = reservations.find(function(reservation) {
    return reservation.id !== candidate.id
      && reservation.roomId === candidate.roomId
      && reservation.date === candidate.date
      && overlaps(reservation.start, reservation.end, candidate.start, candidate.end);
  });
  if (conflict) {
    throw new ConflictError(
      `La salle est deja reservee de ${conflict.start} a ${conflict.end} (${conflict.title}).`
    );
  }
}

function nextId(reservations) {
  return Math.max(0, ...reservations.map(function(reservation) { return reservation.id; })) + 1;
}

function findReservation(reservations, id) {
  const found = reservations.find(function(reservation) { return reservation.id === id; });
  if (!found) {
    throw new NotFoundError("Reservation introuvable.");
  }
  return found;
}

function createReservation(rooms, reservations, input) {
  const created = { id: nextId(reservations), ...parseReservation(rooms, input) };
  assertSlotIsFree(reservations, created);
  return created;
}

function updateReservation(rooms, reservations, id, input) {
  findReservation(reservations, id);
  const updated = { id, ...parseReservation(rooms, input) };
  assertSlotIsFree(reservations, updated);
  return updated;
}

module.exports = {
  ReservationError,
  ValidationError,
  NotFoundError,
  ConflictError,
  findReservation,
  createReservation,
  updateReservation
};
