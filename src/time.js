const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const MINUTES_PER_HOUR = 60;

function isValidDate(str) {
  if (typeof str !== "string" || !DATE_PATTERN.test(str)) {
    return false;
  }
  const date = new Date(str + "T00:00:00Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(str);
}

function isValidTime(str) {
  return typeof str === "string" && TIME_PATTERN.test(str);
}

function toMinutes(time) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * MINUTES_PER_HOUR + minutes;
}

function overlaps(startA, endA, startB, endB) {
  return toMinutes(startA) <= toMinutes(endB) && toMinutes(startB) < toMinutes(endA);
}

module.exports = { isValidDate, isValidTime, toMinutes, overlaps };
