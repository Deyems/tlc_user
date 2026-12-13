import { z } from "zod";
import {
  AGE_BRACKETS,
  BORN_AGAIN,
  CENTER_NOT_FOUND,
  CENTERS,
  COUNTRIES,
  CURRENCIES,
  GENDERS,
  isMinorAnswer,
  MAYBE_UNDER_18_BRACKET,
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

const phoneField = (label: string) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .regex(/^\+?[0-9\s\-()]+$/, "Use digits only, optionally starting with +")
    .refine((v) => {
      const digits = v.replace(/\D/g, "").length;
      return digits >= 7 && digits <= 15;
    }, "Enter a valid phone number");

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
  phone: phoneField("Phone number"),
  gender: z.enum(GENDERS, { error: "Select your gender" }),
  ageBracket: z.enum(AGE_BRACKETS, { error: "Select your age bracket" }),
  /** Asked only for the 16 – 21 bracket ("Below 16" is always under 18). */
  under18: z
    .union([z.enum(["Yes", "No"]), z.literal("")])
    .optional()
    .transform((v) => v || null),
  /** Required for under-18s (NDPA s.31: a parent or guardian must agree). */
  guardianName: z.string().trim().max(120, "Keep this under 120 characters").optional(),
  guardianPhone: z.string().trim().max(30, "That phone number is too long").optional(),
  profession: optionalText(120),
})
  .superRefine((d, ctx) => {
    if (d.ageBracket === MAYBE_UNDER_18_BRACKET && !d.under18) {
      ctx.addIssue({ code: "custom", path: ["under18"], message: "Tell us whether you're under 18" });
    }
    if (!isMinorAnswer(d.ageBracket, d.under18)) return;
    if (!d.guardianName || d.guardianName.split(/\s+/).filter(Boolean).length < 2) {
      ctx.addIssue({ code: "custom", path: ["guardianName"], message: "Enter your parent or guardian's full name" });
    }
    const phone = phoneField("Parent or guardian's phone").safeParse(d.guardianPhone ?? "");
    if (!phone.success) {
      ctx.addIssue({ code: "custom", path: ["guardianPhone"], message: phone.error.issues[0].message });
    }
  })
  .transform(({ under18, guardianName, guardianPhone, ...d }) => {
    const isMinor = isMinorAnswer(d.ageBracket, under18);
    return {
      ...d,
      isMinor,
      guardianName: isMinor ? guardianName || null : null,
      guardianPhone: isMinor ? guardianPhone || null : null,
    };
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

/**
 * Step 4 — Review. `consent` is the person's agreement to the privacy notice
 * (including explicit consent for the faith answers). Under-18s also need
 * `guardianConsent`; ageBracket/under18 are read here only to decide that.
 */
export const consentSchema = z
  .object({
    consent: z.boolean().optional(),
    guardianConsent: z.boolean().optional(),
    ageBracket: z.unknown().optional(),
    under18: z.unknown().optional(),
  })
  // Both checks live in one refinement so both errors show at once.
  .superRefine((d, ctx) => {
    if (d.consent !== true) {
      ctx.addIssue({ code: "custom", path: ["consent"], message: "Please tick this box to agree and continue" });
    }
    if (isMinorAnswer(d.ageBracket, d.under18) && d.guardianConsent !== true) {
      ctx.addIssue({
        code: "custom",
        path: ["guardianConsent"],
        message: "A parent or guardian must agree before someone under 18 can register",
      });
    }
  })
  .transform(() => ({}));

export const STEP_SCHEMAS = [personalSchema, involvementSchema, locationSchema, consentSchema] as const;

export type PersonalInput = z.input<typeof personalSchema>;
export type RegistrationInput = z.input<typeof personalSchema> &
  z.input<typeof involvementSchema> &
  z.input<typeof locationSchema> & {
    consent?: boolean;
    guardianConsent?: boolean;
    /** honeypot, must stay empty */
    website?: string;
  };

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
  return { success: true, data: data as RegistrationData };
}
