const test = require("node:test");
const assert = require("node:assert/strict");
const { isValidDate, isValidTime, toMinutes, overlaps } = require("../src/time");

test("isValidDate accepts real calendar dates", function() {
  for (const date of ["2026-11-10", "2026-12-31", "2028-02-29"]) {
    assert.equal(isValidDate(date), true, date);
  }
});

test("isValidDate rejects impossible dates, other formats and non strings", function() {
  const invalidDates = [
    "2026-02-30", "2026-02-29", "2026-13-01", "2026-00-10", "2026-11-00",
    "10/11/2026", "2026-1-5", "2026-11-10T00:00", "", null, undefined, 20261110
  ];
  for (const date of invalidDates) {
    assert.equal(isValidDate(date), false, String(date));
  }
});

test("isValidTime accepts times from 00:00 to 23:59", function() {
  for (const time of ["00:00", "09:05", "19:30", "23:59"]) {
    assert.equal(isValidTime(time), true, time);
  }
});

test("isValidTime rejects out of range times, other formats and non strings", function() {
  for (const time of ["24:00", "12:60", "9:00", "09:00:00", "0900", "", null, undefined, 900]) {
    assert.equal(isValidTime(time), false, String(time));
  }
});

test("toMinutes converts a time to minutes since midnight", function() {
  assert.equal(toMinutes("00:00"), 0);
  assert.equal(toMinutes("09:05"), 545);
  assert.equal(toMinutes("23:59"), 1439);
});

const overlapCases = [
  { name: "identical slots", a: ["10:00", "11:00"], b: ["10:00", "11:00"], expected: true },
  { name: "partial overlap", a: ["10:00", "11:00"], b: ["10:30", "11:30"], expected: true },
  { name: "one minute overlap", a: ["10:00", "11:00"], b: ["10:59", "12:00"], expected: true },
  { name: "slot inside another", a: ["09:00", "12:00"], b: ["10:00", "11:00"], expected: true },
  { name: "slot inside another with same start", a: ["09:00", "12:00"], b: ["09:00", "10:00"], expected: true },
  { name: "touching slots", a: ["10:00", "11:00"], b: ["11:00", "12:00"], expected: false },
  { name: "separate slots", a: ["08:00", "09:00"], b: ["14:00", "15:00"], expected: false }
];

for (const { name, a, b, expected } of overlapCases) {
  test(`overlaps returns ${expected} for ${name}, in both orders`, function() {
    assert.equal(overlaps(...a, ...b), expected);
    assert.equal(overlaps(...b, ...a), expected);
  });
}
