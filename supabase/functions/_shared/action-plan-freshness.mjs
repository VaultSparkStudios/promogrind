const MAX_OBSERVATION_AGE_MS = 7 * 86_400_000;
const FUTURE_SKEW_MS = 5 * 60_000;

export function isCurrentActionPlanObservation(observedAt, now) {
  const age = now - observedAt;
  return Number.isFinite(age) && age >= -FUTURE_SKEW_MS && age <= MAX_OBSERVATION_AGE_MS;
}
