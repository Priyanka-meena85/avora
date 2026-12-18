import { describe, it, expect } from "vitest";
import { signupSchema } from "./route";

describe("signupSchema", () => {
  it("accepts a valid signup payload", () => {
    const result = signupSchema.safeParse({
      name: "Jane Traveller",
      email: "jane@example.com",
      password: "password1",
    });
    expect(result.success).toBe(true);
  });

  it("rejects a name shorter than 2 characters", () => {
    const result = signupSchema.safeParse({
      name: "J",
      email: "jane@example.com",
      password: "password1",
    });
    expect(result.success).toBe(false);
  });

  it("rejects an invalid email", () => {
    const result = signupSchema.safeParse({
      name: "Jane Traveller",
      email: "not-an-email",
      password: "password1",
    });
    expect(result.success).toBe(false);
  });

  it("rejects a password shorter than 8 characters", () => {
    const result = signupSchema.safeParse({
      name: "Jane Traveller",
      email: "jane@example.com",
      password: "pass1",
    });
    expect(result.success).toBe(false);
  });

  it("rejects a password with no digit", () => {
    const result = signupSchema.safeParse({
      name: "Jane Traveller",
      email: "jane@example.com",
      password: "passwordonly",
    });
    expect(result.success).toBe(false);
  });

  it("rejects a password with no letter", () => {
    const result = signupSchema.safeParse({
      name: "Jane Traveller",
      email: "jane@example.com",
      password: "12345678",
    });
    expect(result.success).toBe(false);
  });
});
