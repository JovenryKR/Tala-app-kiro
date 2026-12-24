import test from 'node:test';
import assert from 'node:assert/strict';
import { addWorkingDays, dueDate, isDate, manilaDate, stamp, timeliness, workingDaysBetween, type Calendar } from '../../src/lib/time.ts';
// Expected dates were worked out by hand from a printed 2026 calendar.
const cal: Calendar = { workdays: [1, 2, 3, 4, 5], cutoff: '17:00', holidays: [{ date: '2026-12-25', name: 'Christmas' }, { date: '2026-12-30', name: 'Rizal Day' }, { date: '2026-12-31', name: 'Last day' }, { date: '2027-01-01', name: 'New Year' }] };
test('T13 due dates skip weekends and holidays', () => {
  assert.equal(dueDate(new Date('2026-12-23T09:00:00+08:00'), 1, cal), '2026-12-24');
  assert.equal(dueDate(new Date('2026-12-23T09:00:00+08:00'), 2, cal), '2026-12-28', 'Christmas, then a weekend');
  assert.equal(dueDate(new Date('2026-12-28T09:00:00+08:00'), 2, cal), '2027-01-04', 'three holidays and a weekend');
  assert.equal(dueDate(new Date('2026-12-23T17:30:00+08:00'), 1, cal), '2026-12-28', 'after the cutoff, counting starts the next day');
  assert.equal(dueDate(new Date('2026-12-26T09:00:00+08:00'), 1, cal), '2026-12-29', 'arrived on a Saturday');
  assert.equal(addWorkingDays('2026-12-25', 0, cal), '2026-12-28');
  assert.equal(workingDaysBetween('2026-12-23', '2027-01-04', cal), 4);
});
test('T13 the day changes at midnight in Manila', () => {
  assert.equal(manilaDate(new Date('2026-12-31T15:59:59Z')), '2026-12-31'); assert.equal(manilaDate(new Date('2026-12-31T16:00:00Z')), '2027-01-01');
  assert.equal(stamp(new Date('2026-12-31T16:05:00Z')), '1 Jan 2027, 12:05 AM');
});
test('timeliness is worked out, never typed', () => {
  assert.equal(timeliness('2026-12-22', '2026-12-23', cal), 'overdue'); assert.equal(timeliness('2026-12-23', '2026-12-23', cal), 'due_soon');
  assert.equal(timeliness('2026-12-28', '2026-12-23', cal), 'due_soon'); assert.equal(timeliness('2026-12-29', '2026-12-23', cal), 'on_track'); assert.equal(timeliness(null, '2026-12-23', cal), 'none');
  assert.equal(isDate('2026-02-30'), false); assert.equal(isDate('2026-02-28'), true);
});
