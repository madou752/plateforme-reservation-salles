const { isValidDate, isValidTime, toMinutes, overlaps } = require("./time");

class InvalidSearchError extends Error {}

function validateSearch({ date, start, end, capacity }) {
  if (!isValidDate(date)) {
    throw new InvalidSearchError("La date est obligatoire, au format AAAA-MM-JJ.");
  }
  if (!isValidTime(start) || !isValidTime(end)) {
    throw new InvalidSearchError("Les heures de debut et de fin sont obligatoires, au format HH:MM.");
  }
  if (toMinutes(start) >= toMinutes(end)) {
    throw new InvalidSearchError("L'heure de debut doit etre avant l'heure de fin.");
  }
  if (capacity !== undefined && (!Number.isSafeInteger(capacity) || capacity <= 0)) {
    throw new InvalidSearchError("La capacite doit etre un nombre entier superieur a 0.");
  }
}

function findAvailableRooms(rooms, reservations, { date, start, end, capacity }) {
  validateSearch({ date, start, end, capacity });

  const bookedRoomIds = new Set(
    reservations
      .filter(function(reservation) {
        return reservation.date === date
          && overlaps(reservation.start, reservation.end, start, end);
      })
      .map(function(reservation) { return reservation.roomId; })
  );

  return rooms
    .filter(function(room) {
      const isLargeEnough = capacity === undefined || room.capacity >= capacity;
      return isLargeEnough && !bookedRoomIds.has(room.id);
    })
    .sort(function(a, b) { return a.capacity - b.capacity; });
}

module.exports = { findAvailableRooms, InvalidSearchError };
