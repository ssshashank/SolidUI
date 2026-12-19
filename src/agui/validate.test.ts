import { describe, expect, it } from "vitest";
import { dateError, fieldError } from "./validate";

describe("fieldError with checks (each rule has its own message)", () => {
  const checks = [
    { rule: "required", message: "Password is required" },
    { rule: "minLength", value: 8, message: "Password must be at least 8 characters" },
    { rule: "pattern", pattern: "(?=.*[0-9]).+", message: "Add a number" },
  ];
  it("the first failing rule shows its own message", () => {
    expect(fieldError("", { checks })).toBe("Password is required");
    expect(fieldError("abc", { checks })).toBe("Password must be at least 8 characters");
    expect(fieldError("abcdefgh", { checks })).toBe("Add a number");
    expect(fieldError("abcdefg1", { checks })).toBe("");
  });
  it("an empty field is fine unless a required rule is listed", () => {
    expect(fieldError("", { checks: [{ rule: "email", message: "Not an email" }] })).toBe("");
  });
  it("email, url, number range and the built-in text when a rule has no message", () => {
    expect(fieldError("nope", { checks: [{ rule: "email", message: "Enter a valid email address" }] })).toBe("Enter a valid email address");
    expect(fieldError("nope", { checks: [{ rule: "email" }] })).toMatch(/valid email/i);
    expect(fieldError("12", { checks: [{ rule: "number" }, { rule: "max", value: 10, message: "Too big" }] })).toBe("Too big");
    expect(fieldError("x", { checks: [{ rule: "url" }] })).toMatch(/web address/i);
  });
  it("the plain props still apply after the checks, and a bad entry is ignored", () => {
    expect(fieldError("ab", { checks: [{ rule: "required" }], minLength: 3 })).toMatch(/at least 3/);
    expect(fieldError("ab", { checks: [null as never, { rule: "minLength" }, { rule: "pattern", pattern: "(" }] })).toBe("");
  });
});

describe("fieldError", () => {
  it("an empty optional field is fine; a required one is not", () => {
    expect(fieldError("", {})).toBe("");
    expect(fieldError("", { type: "email" })).toBe("");
    expect(fieldError("", { required: true })).toMatch(/required/i);
    expect(fieldError(undefined, { required: true })).toMatch(/required/i);
  });
  it("email", () => {
    for (const ok of ["a@b.co", "first.last+tag@mail.example.com"]) expect(fieldError(ok, { type: "email" }), ok).toBe("");
    for (const bad of ["a", "a@b", "a@b.c", "a b@c.de", "@b.com", "a@@b.com"]) expect(fieldError(bad, { type: "email" }), bad).not.toBe("");
  });
  it("url accepts http and https with a dot in the host, nothing else", () => {
    expect(fieldError("https://example.com/x?y=1", { type: "url" })).toBe("");
    for (const bad of ["example.com", "javascript:alert(1)", "ftp://a.b", "https://localhost", "https://"]) expect(fieldError(bad, { type: "url" }), bad).not.toBe("");
  });
  it("tel", () => {
    expect(fieldError("+91 98765-43210", { type: "tel" })).toBe("");
    expect(fieldError("12", { type: "tel" })).not.toBe("");
    expect(fieldError("call me", { type: "tel" })).not.toBe("");
  });
  it("number with a range; junk is not a number", () => {
    const r = { type: "number", min: 18, max: 60 };
    expect(fieldError("30", r)).toBe("");
    expect(fieldError("18", r)).toBe("");
    expect(fieldError("17", r)).toMatch(/at least 18/);
    expect(fieldError("61", r)).toMatch(/at most 60/);
    expect(fieldError("abc", r)).toMatch(/number/i);
    expect(fieldError("Infinity", r)).toMatch(/number/i);
  });
  it("length", () => {
    expect(fieldError("abc", { minLength: 4 })).toMatch(/at least 4/);
    expect(fieldError("abcd", { minLength: 4 })).toBe("");
    expect(fieldError("abcde", { maxLength: 4 })).toMatch(/at most 4/);
  });
  it("pattern must match the whole value", () => {
    expect(fieldError("AB12", { pattern: "[A-Z]{2}[0-9]{2}" })).toBe("");
    expect(fieldError("AB123", { pattern: "[A-Z]{2}[0-9]{2}" })).not.toBe("");
    expect(fieldError("xAB12", { pattern: "[A-Z]{2}[0-9]{2}" })).not.toBe("");
    // password strength in one pattern: 8+ chars with upper, lower and digit
    const strong = "(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9]).{8,}";
    expect(fieldError("Passw0rdX", { pattern: strong })).toBe("");
    expect(fieldError("password1", { pattern: strong })).not.toBe("");
    expect(fieldError("Pass1", { pattern: strong })).not.toBe("");
  });
  it("a broken or huge pattern is ignored, never throws", () => {
    expect(fieldError("x", { pattern: "(" })).toBe("");
    expect(fieldError("x", { pattern: "a".repeat(201) })).toBe("");
  });
  it("a custom message replaces the built-in text", () => {
    expect(fieldError("", { required: true, message: "Tell us your email" })).toBe("Tell us your email");
    expect(fieldError("nope", { type: "email", message: "Not an email" })).toBe("Not an email");
  });
});

describe("dateError", () => {
  it("required, format and a real calendar day", () => {
    expect(dateError("", {})).toBe("");
    expect(dateError("", { required: true })).not.toBe("");
    expect(dateError("2026-02-30", {})).not.toBe("");
    expect(dateError("26-1-1", {})).not.toBe("");
    expect(dateError("2026-02-28", {})).toBe("");
  });
  it("min and max, including a max that comes from another field", () => {
    expect(dateError("2026-05-01", { min: "2026-05-02" })).toMatch(/2026-05-02 or later/);
    expect(dateError("2026-05-02", { min: "2026-05-02" })).toBe("");
    expect(dateError("2026-06-01", { max: "2026-05-31" })).toMatch(/or earlier/);
    expect(dateError("2026-05-01", { min: "" }), "an empty min (state not set yet) is ignored").toBe("");
    expect(dateError("2026-05-01", { min: "garbage" })).toBe("");
  });
});
