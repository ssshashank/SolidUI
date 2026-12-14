import { describe, expect, it, vi } from "vitest";
import { flush } from "solid-js";
import { render } from "@solidjs/web";
import {
  createForm,
  v,
  ValidatedCustomField,
  ValidatedField,
  ValidatedForm,
  validate,
} from "./index";
import { findSkillBySlug } from "../../../inspector/skills";

const TestSchema = v.object({
  fullName: v.pipe(
    v.string(),
    v.trim(),
    v.nonEmpty("Full name is required"),
    v.minLength(2, "At least 2 chars")
  ),
  email: v.pipe(
    v.string(),
    v.trim(),
    v.nonEmpty("Email is required"),
    v.email("Invalid email")
  ),
  tags: v.pipe(v.array(v.string()), v.minLength(1, "Select at least 1 tag")),
  accepted: v.literal(true, "Must accept terms"),
});

describe("<ValidatedForm />, <ValidatedField />, <ValidatedCustomField />", () => {
  it("registers solidui-formisch and solidui-valibot skills", () => {
    expect(findSkillBySlug("solidui-formisch")?.category).toBe("Forms");
    expect(findSkillBySlug("solidui-valibot")?.category).toBe("Validation");
  });

  it("validates native inputs and custom components with Formisch + Valibot without Solid diagnostics", async () => {
    const host = document.createElement("div");
    document.body.appendChild(host);

    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const onSubmit = vi.fn();

    const form = createForm({
      schema: TestSchema,
      initialInput: {
        fullName: "",
        email: "bad-email",
        tags: [] as string[],
        accepted: false as boolean,
      },
    });

    const dispose = render(
      () => (
        <ValidatedForm of={form} onSubmit={onSubmit}>
          <ValidatedField of={form} path={["fullName"]} label="Full Name" required />
          <ValidatedField of={form} path={["email"]} label="Email" type="email" required />
          <ValidatedCustomField<typeof TestSchema, string[]>
            of={form}
            path={["tags"]}
            label="Tags"
          >
            {(field) => (
              <button
                type="button"
                data-testid="pick-tag"
                onClick={() => field.setValue(["solid"])}
              >
                Pick Solid
              </button>
            )}
          </ValidatedCustomField>
          <ValidatedCustomField<typeof TestSchema, boolean>
            of={form}
            path={["accepted"]}
            label="Terms"
          >
            {(field) => (
              <button
                type="button"
                data-testid="accept-terms"
                onClick={() => field.setValue(true)}
              >
                Accept
              </button>
            )}
          </ValidatedCustomField>
          <button type="submit">Submit</button>
        </ValidatedForm>
      ),
      host
    );

    try {
      flush();

      // Trigger validation on invalid state
      const invalidRes = await validate(form);
      flush();
      expect(invalidRes.success).toBe(false);
      expect(host.textContent).toContain("Full name is required");
      expect(host.textContent).toContain("Invalid email");
      expect(host.textContent).toContain("Select at least 1 tag");
      expect(host.textContent).toContain("Must accept terms");

      // Fix native inputs
      const nameInput = host.querySelector<HTMLInputElement>("input[id='fullName']")!;
      nameInput.value = "Alex Chen";
      nameInput.dispatchEvent(new Event("input", { bubbles: true }));

      const emailInput = host.querySelector<HTMLInputElement>("input[id='email']")!;
      emailInput.value = "alex@solidui.dev";
      emailInput.dispatchEvent(new Event("input", { bubbles: true }));

      // Fix custom components
      host.querySelector<HTMLButtonElement>("[data-testid='pick-tag']")!.click();
      host.querySelector<HTMLButtonElement>("[data-testid='accept-terms']")!.click();
      flush();

      const validRes = await validate(form);
      flush();
      expect(validRes.success).toBe(true);
      expect(host.textContent).not.toContain("Full name is required");
      expect(host.textContent).not.toContain("Invalid email");
      expect(host.textContent).not.toContain("Select at least 1 tag");

      const diagnostics = [...warnSpy.mock.calls, ...errSpy.mock.calls]
        .flat()
        .map(String)
        .filter((msg) => msg.includes("[STRICT_") || msg.includes("[REACTIVE_"));
      expect(diagnostics).toEqual([]);
    } finally {
      dispose();
      host.remove();
      warnSpy.mockRestore();
      errSpy.mockRestore();
    }
  });
});
