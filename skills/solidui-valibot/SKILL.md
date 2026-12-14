---
name: solidui-valibot
description: Author composable, tree-shakable Valibot validation schemas for solidUI inputs, arrays, dates, files, and cross-field rules. Use when defining form schemas, custom validators, error messages, or async checks alongside @formisch/solid.
---

# solidUI Schema Validation with Valibot

## Operating Posture

**Valibot** (`valibot`) provides tiny, modular, type-inferred validation pipelines that pair directly with `@formisch/solid`. Keep schemas declarative, user-friendly, and colocated with your form or domain module.

## Common Field Recipes

```ts
import * as v from "valibot";

export const UserOnboardingSchema = v.pipe(
  v.object({
    fullName: v.pipe(
      v.string(),
      v.trim(),
      v.nonEmpty("Full name is required"),
      v.minLength(2, "Must be at least 2 characters")
    ),
    email: v.pipe(
      v.string(),
      v.trim(),
      v.nonEmpty("Email is required"),
      v.email("Please enter a valid email address")
    ),
    password: v.pipe(
      v.string(),
      v.minLength(8, "Password must be at least 8 characters")
    ),
    confirmPassword: v.string(),
    tags: v.pipe(
      v.array(v.string()),
      v.minLength(1, "Select at least 1 tag"),
      v.maxLength(4, "Select at most 4 tags")
    ),
    acceptedTerms: v.literal(true, "You must accept the terms to continue"),
  }),
  v.forward(
    v.partialCheck(
      [["password"], ["confirmPassword"]],
      (input) => input.password === input.confirmPassword,
      "Passwords do not match"
    ),
    ["confirmPassword"]
  )
);
```

## Custom Component Value Schemas

| Component | Recommended Valibot Schema |
| --- | --- |
| `InputField` (text/email) | `v.pipe(v.string(), v.trim(), v.nonEmpty("..."), v.email("..."))` |
| `MultiSelect` (`string[]`) | `v.pipe(v.array(v.string()), v.minLength(1, "Pick at least one"))` |
| `DatePicker` (`Date \| null`) | `v.nullable(v.date("Select a valid date"))` or `v.date("Date is required")` |
| `Switch` / `Checkbox` (required) | `v.literal(true, "Must be enabled")` |
| `Select` (enum) | `v.picklist(["admin", "editor", "viewer"], "Choose a role")` |

## Rules

1. **Always put `v.trim()` before `v.nonEmpty()`** so whitespace-only inputs are rejected cleanly.
2. **Use `v.forward(v.partialCheck(...), ["targetField"])`** for cross-field rules like password confirmation or date ranges so the error attaches to the exact field.
3. **Prefer `v.InferOutput<typeof Schema>`** for submit handler payloads so TypeScript guarantees post-transform types.

## File, Date Range & Async Validation Recipes

```ts
import * as v from "valibot";

// File upload validation (UploadMedia)
export const AssetSchema = v.pipe(
  v.file("Please upload a file"),
  v.mimeType(["image/png", "image/jpeg", "image/webp"], "Only PNG/JPG/WebP allowed"),
  v.maxSize(5 * 1024 * 1024, "Max file size is 5 MB")
);

// Date range validation (DatePicker mode="range")
export const DateRangeSchema = v.pipe(
  v.object({
    start: v.date("Start date is required"),
    end: v.date("End date is required"),
  }),
  v.forward(
    v.partialCheck(
      [["start"], ["end"]],
      (i) => i.end >= i.start,
      "End date must be on or after start date"
    ),
    ["end"]
  )
);
```
