import { describe, expect, it } from "vitest";

import { isPublicPath } from "./auth-cookie";

describe("isPublicPath", () => {
  it("treats auth pages as public and app pages as protected", () => {
    expect(isPublicPath("/login")).toBe(true);
    expect(isPublicPath("/reset-password/abc")).toBe(true);
    expect(isPublicPath("/dashboard")).toBe(false);
    expect(isPublicPath("/brands/1")).toBe(false);
    expect(isPublicPath("/loginx")).toBe(false);
  });
});
