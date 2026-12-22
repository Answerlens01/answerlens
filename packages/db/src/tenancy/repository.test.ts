import type { Model } from "mongoose";
import { describe, expect, it, vi } from "vitest";

import { TenancyError, createRepository, toOrgId } from "./repository.js";

type Doc = { orgId: string; name: string };

function fakeModel() {
  const lean = vi.fn().mockResolvedValue(null);
  const query = { lean, limit: vi.fn().mockReturnThis() };
  const model = {
    findOne: vi.fn().mockReturnValue(query),
    find: vi.fn().mockReturnValue(query),
    findOneAndUpdate: vi.fn().mockReturnValue(query),
    deleteOne: vi.fn().mockResolvedValue({ deletedCount: 0 }),
    create: vi.fn().mockResolvedValue({ toObject: () => ({ orgId: "org-a", name: "x" }) }),
  };
  return { model, repo: createRepository<Doc>(model as unknown as Model<Doc>) };
}

describe("tenancy repository", () => {
  const orgA = toOrgId("org-a");

  it("rejects a missing or empty orgId at runtime", () => {
    expect(() => toOrgId("")).toThrow(TenancyError);
    expect(() => toOrgId(undefined)).toThrow(TenancyError);
  });

  it("always adds orgId to reads", async () => {
    const { model, repo } = fakeModel();
    await repo.findById(orgA, "64b7f0c2a1d3e4f5a6b7c8d9");
    await repo.find(orgA, { name: "x" });
    expect(model.findOne).toHaveBeenCalledWith({ _id: "64b7f0c2a1d3e4f5a6b7c8d9", orgId: "org-a" });
    expect(model.find).toHaveBeenCalledWith({ name: "x", orgId: "org-a" });
  });

  it("always adds orgId to updates and deletes", async () => {
    const { model, repo } = fakeModel();
    await repo.updateById(orgA, "64b7f0c2a1d3e4f5a6b7c8d9", { name: "y" });
    await repo.deleteById(orgA, "64b7f0c2a1d3e4f5a6b7c8d9");
    expect(model.findOneAndUpdate.mock.calls[0]?.[0]).toMatchObject({ orgId: "org-a" });
    expect(model.deleteOne).toHaveBeenCalledWith({
      _id: "64b7f0c2a1d3e4f5a6b7c8d9",
      orgId: "org-a",
    });
  });

  it("refuses a filter that targets another org", async () => {
    const { repo } = fakeModel();
    await expect(repo.find(orgA, { orgId: "org-b" })).rejects.toThrow(TenancyError);
  });

  it("cannot move a document to another org through an update", async () => {
    const { model, repo } = fakeModel();
    await repo.updateById(orgA, "64b7f0c2a1d3e4f5a6b7c8d9", { orgId: "org-b", name: "y" } as never);
    expect(model.findOneAndUpdate.mock.calls[0]?.[1]).toEqual({ name: "y" });
  });

  it("sets orgId from the argument on create, not from the data", async () => {
    const { model, repo } = fakeModel();
    await repo.create(orgA, { name: "x", orgId: "org-b" } as never);
    expect(model.create).toHaveBeenCalledWith({ name: "x", orgId: "org-a" });
  });
});
