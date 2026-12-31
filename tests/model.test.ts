import test from "node:test";
import assert from "node:assert/strict";
import { DateTime } from "luxon";
import {
  zone,
  day,
  check,
  credits,
  remaining,
  reserve,
  cancel,
  compare,
  calendar,
  restore,
} from "../src/model";
const date = (s: string) => DateTime.fromISO(s, { zone });
const time = date("2027-01-04"),
  sessions = day(time);
test("Booking consumes a spot and a credit, cancel restores both", () => {
  const s = sessions.find((s) => s.left)!;
  const list = reserve(s, [], time);
  assert.equal(credits(list), 7);
  assert.equal(remaining(s, list), s.left - 1);
  assert.throws(() => reserve(s, list, time), /Already/);
  const after = cancel(s.id, list);
  assert.equal(credits(after), 8);
  assert.equal(remaining(s, after), s.left);
});
test("Sold out sessions are waitlist only", () => {
  const s = { ...sessions[0], left: 0 };
  const list = reserve(s, [], time);
  assert.equal(list[0].wait, true);
  assert.equal(remaining(s, list), 0);
  assert.equal(credits(list), 8);
  assert.throws(() => reserve(s, list, time));
  assert.deepEqual(cancel(s.id, list), []);
});
test("Overlap both ways, adjacent days and expired sessions", () => {
  for (const [a, b] of [
    [5, 6],
    [6, 5],
  ]) {
    const list = reserve(sessions[a], [], time);
    assert.match(check(sessions[b], list, time), /overlaps/);
    assert.equal(check(day(time.plus({ days: 1 }))[a], list, time), "");
  }
  assert.throws(() => reserve(sessions[0], [], sessions[0].start), /started/);
});
test("Plans compare all visits including overage", () => {
  assert.deepEqual(compare(2), { costs: [56, 99, 169, 219], best: 0 });
  assert.deepEqual(compare(6), { costs: [168, 155, 169, 219], best: 1 });
  assert.equal(compare(8).best, 2);
  assert.equal(compare(9).best, 2);
  assert.equal(compare(10).best, 3);
});
test("Central time survives DST changes, year boundary and ICS export", () => {
  for (const [d, h] of [
    ["2027-03-14", "13"],
    ["2027-11-07", "14"],
    ["2028-01-01", "14"],
  ]) {
    const s = day(date(d))[0];
    assert.equal(s.start.hour, 8);
    assert.equal(restore(s.id).start.toISODate(), d);
    assert.ok(
      calendar(s).includes(
        "DTSTART:" + d.replaceAll("-", "") + "T" + h + "0000Z",
      ),
    );
  }
});
test("No coach assigned to concurrent sessions and every type appears", () => {
  for (let i = 0; i < 60; i++) {
    const all = day(time.plus({ days: i }));
    assert.equal(new Set(all.map((s) => s.t)).size, 5);
    for (const s of all)
      assert.ok(
        !all.some((o) => o.id > s.id && o.id < +s.end && o.coach === s.coach),
      );
  }
});
