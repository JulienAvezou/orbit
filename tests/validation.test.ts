import { describe, expect, it } from "vitest";
import { linkedinUrlSchema } from "@/lib/validation";

describe("LinkedIn URL validation", () => {
  it("accepts public profile URLs", () => {
    expect(linkedinUrlSchema.safeParse("https://www.linkedin.com/in/jane-doe").success).toBe(true);
    expect(linkedinUrlSchema.safeParse("https://linkedin.com/in/jane_doe-123/").success).toBe(true);
  });

  it("rejects non-profile and non-LinkedIn URLs", () => {
    expect(linkedinUrlSchema.safeParse("https://linkedin.com/company/orbit").success).toBe(false);
    expect(linkedinUrlSchema.safeParse("https://example.com/in/jane").success).toBe(false);
  });
});
