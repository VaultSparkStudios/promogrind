// Parallel batches are explicit, adjacent policy files. Each unlisted file is a
// serial barrier, and a batch must finish before the next barrier can start.
export function proofTestBatches(policy, tests = policy.tests) {
  const schedule = policy.schedule;
  if (schedule === undefined) return tests.map(spec => ({ tests: [spec], parallel: false }));
  if (!schedule || ![2, 3].includes(schedule.maxSlots) || !Number.isFinite(schedule.maxMemoryFullAvg10)
    || schedule.maxMemoryFullAvg10 < 0 || schedule.maxMemoryFullAvg10 > 5
    || !Array.isArray(schedule.parallelBatches) || schedule.parallelBatches.length === 0) {
    throw new Error('release proof schedule policy is malformed');
  }
  const batches = [];
  let cursor = 0;
  for (const files of schedule.parallelBatches) {
    const start = Array.isArray(files) ? tests.findIndex(spec => spec?.file === files[0]) : -1;
    if (start < cursor || files.length < 2 || files.length > schedule.maxSlots
      || !files.every((file, index) => typeof file === 'string' && tests[start + index]?.file === file)) {
      throw new Error('release proof parallel batches must name adjacent, disjoint files in policy order');
    }
    for (const spec of tests.slice(cursor, start)) batches.push({ tests: [spec], parallel: false });
    cursor = start + files.length;
    batches.push({ tests: tests.slice(start, cursor), parallel: true });
  }
  for (const spec of tests.slice(cursor)) batches.push({ tests: [spec], parallel: false });
  return batches;
}

export const validMemoryPressure = percent => Number.isFinite(percent) && percent >= 0 && percent <= 100;
export const allowedProofSlots = (schedule, pressure, batchSize) => (
  validMemoryPressure(pressure) && pressure <= schedule.maxMemoryFullAvg10 ? batchSize : 1
);

// A timestamp interval ends before a child starting at the same millisecond.
export function peakProofSlots(rows) {
  const intervals = rows.map(row => [Date.parse(row.startedAt), Date.parse(row.completedAt)]);
  return Math.max(1, ...intervals.map(([start]) => intervals.filter(([from, to]) => from <= start && start < to).length));
}

export function proofRowPassed(row, spec) {
  return row.exitCode === 0 && row.signal === null && row.passed === spec.assertions && row.total === spec.assertions;
}

const measuredCount = value => Number.isSafeInteger(value) && value >= 0;

function validRow(row, spec) {
  if (!spec || !row || row.file !== spec.file || row.expectedAssertions !== spec.assertions) return false;
  if (!(row.passed === null && row.total === null)
    && !(measuredCount(row.passed) && measuredCount(row.total) && row.passed <= row.total)) return false;
  if (row.exitCode !== null && (!measuredCount(row.exitCode) || row.exitCode > 255)) return false;
  if (row.signal !== null && (typeof row.signal !== 'string' || row.exitCode !== null)) return false;
  const start = Date.parse(row.startedAt), end = Date.parse(row.completedAt);
  return Number.isFinite(start) && Number.isFinite(end) && end >= start && row.ok === proofRowPassed(row, spec);
}

export function validProofRows(rows, tests) {
  return Array.isArray(rows) && rows.length === tests.length && tests.every((spec, index) => validRow(rows[index], spec));
}

export function summarizeProofRows(tests, results, minimumAssertions) {
  const filesPassed = results.filter(row => row.ok).length;
  const assertionsPassed = results.reduce((sum, row) => sum + (row.ok ? row.passed : 0), 0);
  return { filesPassed, filesTotal: tests.length, assertionsPassed,
    assertionsTotal: tests.reduce((sum, spec) => sum + spec.assertions, 0),
    ok: filesPassed === tests.length && assertionsPassed >= minimumAssertions };
}

// Call after validating the rows and before trusting totals. Evidence length and
// order follow the exact candidate policy. Runtime chronology enforces barriers.
export function validProofSchedule(evidence, rows, policy) {
  if (policy.schedule === undefined) return evidence === undefined;
  if (!Array.isArray(evidence?.batches)) return false;
  let cursor = 0;
  let group = 0;
  let previousEnd = -Infinity;
  for (const batch of proofTestBatches(policy)) {
    const results = rows.slice(cursor, cursor + batch.tests.length);
    cursor += results.length;
    if (results.some(row => Date.parse(row.startedAt) < previousEnd)) return false;
    previousEnd = Math.max(...results.map(row => Date.parse(row.completedAt)));
    if (!batch.parallel) continue;
    const observed = evidence.batches[group++];
    const pressure = observed?.memoryFullAvg10;
    if (pressure !== null && !validMemoryPressure(pressure)) return false;
    const slots = allowedProofSlots(policy.schedule, pressure, results.length);
    const peak = peakProofSlots(results);
    if (observed.slots !== slots || observed.peakConcurrentFiles !== peak || peak > slots) return false;
    if (slots === 1 && results.some((row, index) => index > 0
      && Date.parse(row.startedAt) < Date.parse(results[index - 1].completedAt))) return false;
  }
  return group === evidence.batches.length;
}
