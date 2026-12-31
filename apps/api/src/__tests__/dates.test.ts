import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  diffCalendarDays,
  getLocalDateString,
  getLocalWeekStartYmd,
  isValidIanaTimeZone,
  toYmdString,
} from "../services/dates";

describe("isValidIanaTimeZone", () => {
  it("accepts canonical IANA timezones and UTC", () => {
    assert.equal(isValidIanaTimeZone("UTC"), true);
    assert.equal(isValidIanaTimeZone("Asia/Kolkata"), true);
    assert.equal(isValidIanaTimeZone("America/New_York"), true);
    assert.equal(isValidIanaTimeZone("Europe/London"), true);
  });

  it("rejects empty, padded, or invalid timezones", () => {
    assert.equal(isValidIanaTimeZone(""), false);
    assert.equal(isValidIanaTimeZone("   "), false);
    assert.equal(isValidIanaTimeZone(" Asia/Kolkata"), false);
    assert.equal(isValidIanaTimeZone("Mars/Olympus"), false);
    assert.equal(isValidIanaTimeZone("IST"), false);
  });
});

describe("toYmdString", () => {
  it("normalizes YYYY-MM-DD strings and ISO timestamps", () => {
    assert.equal(toYmdString("2026-12-27"), "2026-12-27");
    assert.equal(toYmdString("2026-12-27T18:30:00.000Z"), "2026-12-27");
  });

  it("normalizes Date objects using local calendar parts", () => {
    const d = new Date(2026, 11, 27); // Dec 27, 2026 local midnight
    assert.equal(toYmdString(d), "2026-12-27");
  });
});

describe("getLocalDateString", () => {
  it("respects user timezone across UTC midnight boundary", () => {
    const utcInstant = new Date("2026-12-27T20:00:00.000Z");
    assert.equal(getLocalDateString("UTC", utcInstant), "2026-12-27");
    // 20:00 UTC + 5:30 = 01:30 next day in Asia/Kolkata
    assert.equal(getLocalDateString("Asia/Kolkata", utcInstant), "2026-12-28");
  });

  it("handles DST spring-forward cleanly", () => {
    const dstInstant = new Date("2026-03-08T07:30:00.000Z");
    assert.equal(getLocalDateString("America/New_York", dstInstant), "2026-03-08");
  });
});

describe("diffCalendarDays", () => {
  it("computes exact calendar-day differences", () => {
    assert.equal(diffCalendarDays("2026-12-27", "2026-12-27"), 0);
    assert.equal(diffCalendarDays("2026-12-26", "2026-12-27"), 1);
    assert.equal(diffCalendarDays("2026-12-20", "2026-12-27"), 7);
    assert.equal(diffCalendarDays("2026-12-31", "2027-01-01"), 1);
    assert.equal(diffCalendarDays("2024-02-28", "2024-03-01"), 2);
  });
});

describe("getLocalWeekStartYmd", () => {
  it("returns Monday of the ISO week across midweek, Sunday, and year boundaries", () => {
    assert.equal(getLocalWeekStartYmd("2026-12-28"), "2026-12-28"); // Monday
    assert.equal(getLocalWeekStartYmd("2026-12-31"), "2026-12-28"); // Thursday
    assert.equal(getLocalWeekStartYmd("2027-01-03"), "2026-12-28"); // Sunday across year boundary
  });
});
