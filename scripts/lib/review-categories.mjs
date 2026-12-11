/**
 * review-categories.mjs — the independent-review vocabulary, with no dependencies.
 *
 * record-review.mjs propagates to every recipient repo (protocol-scripts manifest) so each
 * repo can write independent-review receipts into its OWN portfolio/ops/review-loop-receipts.ndjson.
 * It used to import this constant from sil-v4-s361.mjs, which drags the audit selector,
 * the Ark library and their closure along with it. A recipient must not receive the SIL v4
 * shadow scorer just to validate five category names, so the vocabulary lives here.
 *
 * The scorer that READS the judged scores (scripts/lib/sil-v4-s361.mjs) declares the same
 * list; tier2-record-review-recipient asserts the two stay identical.
 */
export const JUDGED_CATEGORIES = Object.freeze(['craft', 'judgement', 'honesty', 'efficiency', 'learning']);

export const REVIEW_VERDICTS = Object.freeze(['pass', 'fix', 'reject']);
