import type { RequestHandler } from "express";

export const DEV_ORG_HEADER = "x-dev-org-id";

// Stand-in until auth exists (ANS-13): dev routes read the org from a header.
// Real routes must take orgId from the authenticated user, never from the client.
export const devOrg: RequestHandler = (req, res, next) => {
  res.locals.orgId = req.header(DEV_ORG_HEADER) ?? "dev";
  next();
};
