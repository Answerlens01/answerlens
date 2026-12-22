export type ReadinessChecks = { mongo: boolean; redis: boolean };
export type CheckReadiness = () => Promise<ReadinessChecks>;

export function isReady(checks: ReadinessChecks): boolean {
  return checks.mongo && checks.redis;
}
