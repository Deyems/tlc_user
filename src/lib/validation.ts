import { z } from "zod";
import {
  AGE_BRACKETS,
  BORN_AGAIN,
  CENTER_NOT_FOUND,
  CENTERS,
  COUNTRIES,
  CURRENCIES,
  GENDERS,
  PACKAGES,
  TITLES,
} from "./options";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep this under ${max} characters`)
    .optional()
    .transform((v) => (v ? v : null));

const requiredText = (label: string, min = 2, max = 200) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(min, `${label} is required`)
    .max(max, `Keep this under ${max} characters`);

export const emailSchema = z
  .string({ error: "Email is required" })
  .trim()
  .toLowerCase()
  .min(1, "Email is required")
  .pipe(z.email({ error: "Enter a valid email address" }));

/** Step 1 — About you */
export const personalSchema = z.object({
  title: z
    .union([z.enum(TITLES), z.literal("")])
    .optional()
    .transform((v) => (v ? v : null)),
  fullName: requiredText("Full name", 3, 120).refine(
    (v) => v.split(/\s+/).filter(Boolean).length >= 2,
    "Please enter your full name (first and last name)",
  ),
  email: emailSchema,
  phone: z
    .string({ error: "Phone number is required" })
    .trim()
    .min(1, "Phone number is required")
    .regex(/^\+?[0-9\s\-()]+$/, "Use digits only, optionally starting with +")
    .refine((v) => {
      const digits = v.replace(/\D/g, "").length;
      return digits >= 7 && digits <= 15;
    }, "Enter a valid phone number"),
  gender: z.enum(GENDERS, { error: "Select your gender" }),
  ageBracket: z.enum(AGE_BRACKETS, { error: "Select your age bracket" }),
  profession: optionalText(120),
});

/** Step 2 — Faith & involvement */
export const involvementSchema = z
  .object({
    bornAgain: z.enum(BORN_AGAIN, { error: "Please choose an option" }),
    bornAgainWhen: optionalText(100),
    willParticipate: z.boolean().default(false),
    vehicleAvailable: z.boolean().default(false),
    counsellor: z.boolean().default(false),
    followUp: z.boolean().default(false),
    moreInfoTkp: z.boolean().default(false),
    financialSupport: z.boolean().default(false),
    supportCurrency: z
      .union([z.enum(CURRENCIES.map((c) => c.value) as [string, ...string[]]), z.literal("")])
      .optional()
      .transform((v) => (v ? v : null)),
    supportAmount: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v ? v.replace(/,/g, "") : null)),
  })
  .superRefine((d, ctx) => {
    if (!d.financialSupport) return;
    if (!d.supportCurrency) {
      ctx.addIssue({ code: "custom", path: ["supportCurrency"], message: "Choose a currency" });
    }
    const n = Number(d.supportAmount);
    if (!d.supportAmount || !Number.isFinite(n) || n <= 0) {
      ctx.addIssue({ code: "custom", path: ["supportAmount"], message: "Enter an amount greater than 0" });
    } else if (n > 999_999_999_999) {
      ctx.addIssue({ code: "custom", path: ["supportAmount"], message: "That amount is too large" });
    }
  })
  .transform((d) =>
    d.financialSupport ? d : { ...d, supportCurrency: null, supportAmount: null },
  );

/** Step 3 — Centre & location */
export const locationSchema = z
  .object({
    package: z.enum(PACKAGES.map((p) => p.value) as [string, ...string[]], {
      error: "Choose the TLC package you are registering for",
    }),
    center: z.enum(CENTERS, { error: "Select your TLC centre" }),
    centerOther: optionalText(120),
    city: requiredText("City"),
    stateRegion: requiredText("State / region"),
    country: z.enum(COUNTRIES, { error: "Select your country" }),
    contactAddress: requiredText("Contact address", 5, 300),
    church: requiredText("Church affiliation & address", 3, 300),
    additionalInfo: optionalText(1000),
  })
  .superRefine((d, ctx) => {
    if (d.center === CENTER_NOT_FOUND && !d.centerOther) {
      ctx.addIssue({
        code: "custom",
        path: ["centerOther"],
        message: "Tell us the city or centre you'd like to join",
      });
    }
  });

/** Step 4 — Review */
export const consentSchema = z.object({
  consent: z.literal(true, { error: "Please confirm to continue" }),
});

export const STEP_SCHEMAS = [personalSchema, involvementSchema, locationSchema, consentSchema] as const;

export type PersonalInput = z.input<typeof personalSchema>;
export type RegistrationInput = z.input<typeof personalSchema> &
  z.input<typeof involvementSchema> &
  z.input<typeof locationSchema> & { consent?: boolean; /** honeypot, must stay empty */ website?: string };

export type RegistrationData = z.output<typeof personalSchema> &
  z.output<typeof involvementSchema> &
  z.output<typeof locationSchema>;

export type FieldErrorMap = Partial<Record<string, string>>;

/**
 * Validate every step independently and merge the results. Each step's
 * cross-field rules run even when another step has errors.
 */
export function parseRegistration(
  input: unknown,
): { success: true; data: RegistrationData } | { success: false; errors: FieldErrorMap } {
  const errors: FieldErrorMap = {};
  const data: Record<string, unknown> = {};
  for (const schema of STEP_SCHEMAS) {
    const result = schema.safeParse(input);
    if (result.success) {
      Object.assign(data, result.data);
    } else {
      for (const issue of result.error.issues) {
        const key = issue.path.join(".");
        if (key && !errors[key]) errors[key] = issue.message;
      }
    }
  }
  if (Object.keys(errors).length) return { success: false, errors };
  delete data.consent;
  return { success: true, data: data as RegistrationData };
}
