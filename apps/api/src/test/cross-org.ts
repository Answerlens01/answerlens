import { apiErrorSchema } from "@answerlens/shared";
import { expect } from "vitest";
import type { Response } from "supertest";

type CrossOrgCheck = {
  /** Creates a resource owned by `orgId` and returns its id. */
  createAs: (orgId: string) => Promise<string>;
  /** Requests that resource as `orgId`. */
  requestAs: (orgId: string, id: string) => Promise<Response>;
};

// Tenant-isolation helper (PLAN.md rule 10). Every new data route calls this:
// the owner gets the resource, another org gets 404 NOT_FOUND and none of its data.
export async function expectCrossOrgNotFound({
  createAs,
  requestAs,
}: CrossOrgCheck): Promise<void> {
  const orgA = "org-a";
  const orgB = "org-b";
  const id = await createAs(orgA);

  const own = await requestAs(orgA, id);
  expect(own.status).toBe(200);

  const other = await requestAs(orgB, id);
  expect(other.status).toBe(404);
  expect(apiErrorSchema.parse(other.body).error.code).toBe("NOT_FOUND");
  expect(JSON.stringify(other.body)).not.toContain(id);
}
