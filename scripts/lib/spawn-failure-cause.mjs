// spawn-failure-cause.mjs — S338 [S337 #6]: a reported failure must name its cause.
//
// The spawn wrappers in this repo return { out, err, code, signal, errorCode,
// errorMessage }. A child that times out or dies on a signal leaves stderr EMPTY and
// carries its reason in errorCode/errorMessage/signal. Printing only `r.err` logged,
// verbatim in the S337 closeout, `Control-plane cache refresh failed: ` with nothing
// after the colon: unactionable, and indistinguishable from an empty-but-real reason
// (the two-state collapse in an error path).
//
// Pure, spawn-free, import-safe under test.

/**
 * @param {{err?:string,out?:string,code?:number|null,signal?:string|null,errorCode?:string|null,errorMessage?:string|null}|null|undefined} r
 * @returns {string} never empty
 */
export function failureCause(r) {
  if (!r) return 'unknown-cause (no result)';
  const err = String(r.err ?? '').trim();
  if (err) return err;
  const parts = [];
  if (r.errorCode) parts.push(`errorCode=${r.errorCode}`);
  if (r.errorMessage) parts.push(String(r.errorMessage));
  if (r.signal) parts.push(`signal=${r.signal}`);
  if (r.code != null && r.code !== 0) parts.push(`exit=${r.code}`);
  const tail = String(r.out ?? '').trim().split(/\r?\n/).filter(Boolean).slice(-3).join(' | ');
  if (tail) parts.push(`stdout tail: ${tail}`);
  return parts.length
    ? `(stderr empty) ${parts.join(' · ')}`
    : 'unknown-cause (stderr empty, exit 0, no signal)';
}

export default { failureCause };
