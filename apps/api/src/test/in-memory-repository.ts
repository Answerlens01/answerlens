import { Types } from "mongoose";

import { toOrgId, type Repository, type WithId } from "@answerlens/db";

type TenantDoc = { orgId: string };

// Enforces the same org scoping as the real repository, without a database.
export function createInMemoryRepository<T extends TenantDoc>(): Repository<T> {
  const store = new Map<string, WithId<T>>();
  const own = (orgId: string, id: string): WithId<T> | null => {
    const doc = store.get(id);
    return doc && doc.orgId === toOrgId(orgId) ? doc : null;
  };

  return {
    async findById(orgId, id) {
      return own(orgId, id);
    },
    async find(orgId) {
      return [...store.values()].filter((doc) => doc.orgId === toOrgId(orgId));
    },
    async create(orgId, data) {
      const doc = {
        ...data,
        orgId: toOrgId(orgId),
        _id: new Types.ObjectId(),
      } as unknown as WithId<T>;
      store.set(String(doc._id), doc);
      return doc;
    },
    async updateById(orgId, id, patch) {
      const doc = own(orgId, id);
      if (!doc) return null;
      Object.assign(doc, patch);
      return doc;
    },
    async deleteById(orgId, id) {
      return own(orgId, id) ? store.delete(id) : false;
    },
  };
}
