---
name: solidui-formisch
description: Build schema-validated forms in Solid 2.0 using solidUI's Formisch-style reactive form engine (src/components/_common/form), Valibot, ValidatedForm, ValidatedField (native inputs), and ValidatedCustomField (Select, MultiSelect, DatePicker, Switch, Checkbox). Use when adding form state, field-level errors, submit handling, or custom component validation.
---

# solidUI Forms (Formisch-Style API + Valibot)

## Operating Posture

Use `src/components/_common/form/index.tsx` + `valibot` for type-safe, fine-grained reactive form state built natively for Solid 2.0 (`createStore` drafts + `snapshot()` + `omit()`, avoiding Solid 1.x `splitProps`). Bind every native input and custom solidUI control to a single Valibot schema.

## Core Primitives (`src/components/_common/form/index.tsx`)

| Export | Purpose |
| --- | --- |
| `createForm({ schema, initialInput, validate })` | Creates the reactive Formisch store for a Valibot schema |
| `ValidatedForm` | Styled `<Form of={form} onSubmit={...}>` wrapper |
| `ValidatedField` | Connects `<Field>` to solidUI `InputField` (`Label`, `input`, `Error`, `aria-invalid`) |
| `ValidatedCustomField` | Connects `<Field>` to custom controlled components via `{ value, setValue, firstError, hasError }` |
| `setInput`, `reset`, `validate`, `getErrors` | Programmatic Formisch store helpers |

## Validating Native Inputs (`ValidatedField`)

```tsx
import {
  createForm,
  ValidatedField,
  ValidatedForm,
  v,
} from "../components/_common/form";

const ProfileSchema = v.object({
  fullName: v.pipe(v.string(), v.nonEmpty("Name is required"), v.minLength(2)),
  email: v.pipe(v.string(), v.email("Enter a valid email")),
});

export function ProfileForm() {
  const form = createForm({
    schema: ProfileSchema,
    initialInput: { fullName: "", email: "" },
  });

  return (
    <ValidatedForm of={form} onSubmit={(output) => console.log(output)}>
      <ValidatedField of={form} path={["fullName"]} label="Full Name" required />
      <ValidatedField of={form} path={["email"]} label="Email" type="email" required />
      <button type="submit">Save</button>
    </ValidatedForm>
  );
}
```

## Validating Custom Components (`ValidatedCustomField`)

Custom components (`MultiSelect`, `Select`, `DatePicker`, `TimePicker`, `Switch`, `Checkbox`, `UploadMedia`) do not emit native `onInput` DOM events. Wrap them with `<ValidatedCustomField>` and call `field.setValue(next)` on change:

```tsx
<ValidatedCustomField<typeof FormSchema, string[]>
  of={form}
  path={["tags"]}
  label="Capabilities"
  required
>
  {(field) => (
    <MultiSelect
      options={TAG_OPTIONS}
      value={field.value() ?? []}
      onChange={(next) => field.setValue(next)}
    />
  )}
</ValidatedCustomField>
```

## Hard Rules

1. **Always pass array paths** (`path={["email"]}` or `path={["address", "city"]}`)—Formisch validates paths at compile time against `v.InferInput<TSchema>`.
2. **Call `field.setValue(next)` for custom components** instead of mutating local signals so `isDirty`, `isTouched`, and Valibot re-validation stay synchronized.
3. **Never destructure `field` in `<Field>` render props.** Read `field.input`, `field.errors`, `field.isTouched` inside JSX or derived getters.
