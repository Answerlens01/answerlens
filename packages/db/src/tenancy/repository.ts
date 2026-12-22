import type { Model, QueryFilter, Types } from "mongoose";

declare const orgIdBrand: unique symbol;

/** An organization id that has been validated. Repositories only accept this type. */
export type OrgId = string & { readonly [orgIdBrand]: true };

export class TenancyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TenancyError";
  }
}

export function toOrgId(value: unknown): OrgId {
  if (typeof value !== "string" || value.trim() === "") {
    throw new TenancyError("orgId is required for every data access");
  }
  return value as OrgId;
}

export type WithId<T> = T & { _id: Types.ObjectId };

export type Repository<T> = {
  findById(orgId: OrgId, id: string): Promise<WithId<T> | null>;
  find(orgId: OrgId, filter?: QueryFilter<T>, limit?: number): Promise<WithId<T>[]>;
  create(orgId: OrgId, data: Omit<T, "orgId" | "createdAt" | "updatedAt">): Promise<WithId<T>>;
  updateById(orgId: OrgId, id: string, patch: Partial<Omit<T, "orgId">>): Promise<WithId<T> | null>;
  deleteById(orgId: OrgId, id: string): Promise<boolean>;
};

type TenantDoc = { orgId: string };

// Every query is built here with orgId forced into the filter, so a caller can never
// read or change another organization's data. A filter that tries to set its own
// orgId is rejected instead of silently overridden.
function scoped<T extends TenantDoc>(orgId: OrgId, filter: QueryFilter<T> = {}): QueryFilter<T> {
  const requested = (filter as { orgId?: unknown }).orgId;
  if (requested !== undefined && requested !== orgId) {
    throw new TenancyError("filter must not set a different orgId");
  }
  return { ...filter, orgId } as QueryFilter<T>;
}

export function createRepository<T extends TenantDoc>(model: Model<T>): Repository<T> {
  return {
    async findById(orgId, id) {
      return (await model
        .findOne(scoped<T>(toOrgId(orgId), { _id: id } as QueryFilter<T>))
        .lean()) as WithId<T> | null;
    },

    async find(orgId, filter, limit = 100) {
      return (await model
        .find(scoped<T>(toOrgId(orgId), filter))
        .limit(limit)
        .lean()) as WithId<T>[];
    },

    async create(orgId, data) {
      const doc = await model.create({ ...data, orgId: toOrgId(orgId) } as unknown as T);
      return doc.toObject() as WithId<T>;
    },

    async updateById(orgId, id, patch) {
      // orgId can never be changed through an update.
      const safePatch: Record<string, unknown> = { ...patch };
      delete safePatch.orgId;
      const filter = scoped<T>(toOrgId(orgId), { _id: id } as QueryFilter<T>);
      return (await model
        .findOneAndUpdate(filter as never, safePatch as never, { new: true })
        .lean()) as WithId<T> | null;
    },

    async deleteById(orgId, id) {
      const filter = scoped<T>(toOrgId(orgId), { _id: id } as QueryFilter<T>);
      const result = await model.deleteOne(filter as never);
      return result.deletedCount === 1;
    },
  };
}
