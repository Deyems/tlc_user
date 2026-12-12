"use client";

import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronDown,
  Car,
  CircleAlert,
  CircleCheck,
  Copy,
  Footprints,
  HandCoins,
  HeartHandshake,
  LoaderCircle,
  MessagesSquare,
  Pencil,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Controller, useForm, type FieldErrors, type Resolver, type UseFormRegisterReturn } from "react-hook-form";
import { Combobox } from "@/components/form/combobox";
import { RadioCards, RadioPills, ToggleCard } from "@/components/form/choice";
import { describedBy, Field } from "@/components/form/field";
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
} from "@/lib/options";
import { emailSchema, parseRegistration, type RegistrationInput } from "@/lib/validation";
import { checkEmailAvailable, submitRegistration, type SubmitResult } from "./actions";

type FieldName = keyof RegistrationInput;

const STEPS: { title: string; subtitle: string; fields: FieldName[] }[] = [
  {
    title: "About you",
    subtitle: "So we know who you are and how to reach you.",
    fields: ["title", "fullName", "email", "phone", "gender", "ageBracket", "under18", "guardianName", "guardianPhone", "profession"],
  },
  {
    title: "Faith & service",
    subtitle: "Tell us how you'd like to be part of TLC this year.",
    fields: [
      "bornAgain",
      "bornAgainWhen",
      "willParticipate",
      "vehicleAvailable",
      "counsellor",
      "followUp",
      "moreInfoTkp",
      "financialSupport",
      "supportCurrency",
      "supportAmount",
    ],
  },
  {
    title: "Centre & location",
    subtitle: "Choose your package and where you'll take part.",
    fields: ["package", "center", "centerOther", "city", "stateRegion", "country", "contactAddress", "church", "additionalInfo"],
  },
  {
    title: "Review",
    subtitle: "Check your answers, then submit.",
    fields: ["consent", "guardianConsent"],
  },
];

const DEFAULTS: RegistrationInput = {
  title: "",
  fullName: "",
  email: "",
  phone: "",
  gender: undefined as unknown as RegistrationInput["gender"],
  ageBracket: undefined as unknown as RegistrationInput["ageBracket"],
  under18: "",
  guardianName: "",
  guardianPhone: "",
  profession: "",
  bornAgain: undefined as unknown as RegistrationInput["bornAgain"],
  bornAgainWhen: "",
  willParticipate: false,
  vehicleAvailable: false,
  counsellor: false,
  followUp: false,
  moreInfoTkp: false,
  financialSupport: false,
  supportCurrency: "",
  supportAmount: "",
  package: undefined as unknown as RegistrationInput["package"],
  center: undefined as unknown as RegistrationInput["center"],
  centerOther: "",
  city: "",
  stateRegion: "",
  country: undefined as unknown as RegistrationInput["country"],
  contactAddress: "",
  church: "",
  additionalInfo: "",
  consent: false,
  guardianConsent: false,
  website: "",
};

const DRAFT_KEY = "tlc26-registration-draft";
/** Drafts older than this are discarded, so details don't linger on shared computers. */
const DRAFT_MAX_AGE_MS = 12 * 60 * 60 * 1000;

const resolver: Resolver<RegistrationInput> = async (values) => {
  const result = parseRegistration(values);
  if (result.success) return { values, errors: {} };
  const errors = Object.fromEntries(
    Object.entries(result.errors).map(([k, message]) => [k, { type: "validation", message }]),
  ) as FieldErrors<RegistrationInput>;
  return { values: {}, errors };
};

type EmailStatus = { email: string; state: "checking" | "available" | "taken" } | null;

export function RegistrationForm() {
  const [step, setStep] = useState(0);
  const [serverError, setServerError] = useState<string | null>(null);
  const [success, setSuccess] = useState<Extract<SubmitResult, { ok: true }> | null>(null);
  const [emailStatus, setEmailStatus] = useState<EmailStatus>(null);
  const [draftRestored, setDraftRestored] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  const {
    register,
    control,
    handleSubmit,
    trigger,
    getValues,
    getFieldState,
    setError,
    setFocus,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<RegistrationInput>({ resolver, mode: "onSubmit", defaultValues: DEFAULTS });

  // Errors appear when the user presses Continue (never on blur: a blur-time error
  // shifts the layout between mousedown and mouseup and swallows the user's click).
  // Once a field shows an error, re-check it as they edit so it clears immediately.
  useEffect(() => {
    const sub = watch((_values, { name, type }) => {
      if (type === "change" && name && getFieldState(name).error) void trigger(name);
    });
    return () => sub.unsubscribe();
  }, [watch, trigger, getFieldState]);

  // ---- Draft autosave (this device only) ----
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const draft = JSON.parse(raw) as { values: Partial<RegistrationInput>; step: number; savedAt?: number };
        if (!draft.savedAt || Date.now() - draft.savedAt > DRAFT_MAX_AGE_MS) {
          localStorage.removeItem(DRAFT_KEY);
          return;
        }
        // Agreement boxes are never restored: people tick them again before submitting.
        reset({ ...DEFAULTS, ...draft.values, consent: false, guardianConsent: false, website: "" });
        setStep(Math.min(Math.max(draft.step ?? 0, 0), STEPS.length - 1));
        setDraftRestored(true);
      }
    } catch {
      localStorage.removeItem(DRAFT_KEY);
    }
  }, [reset]);

  const stepRef = useRef(step);
  stepRef.current = step;
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const sub = watch((values) => {
      clearTimeout(t);
      t = setTimeout(() => {
        const { consent: _consent, guardianConsent: _guardianConsent, website: _website, ...rest } = values;
        void _consent;
        void _guardianConsent;
        void _website;
        localStorage.setItem(DRAFT_KEY, JSON.stringify({ values: rest, step: stepRef.current, savedAt: Date.now() }));
      }, 400);
    });
    return () => {
      clearTimeout(t);
      sub.unsubscribe();
    };
  }, [watch]);

  const startOver = () => {
    localStorage.removeItem(DRAFT_KEY);
    reset(DEFAULTS);
    setStep(0);
    setDraftRestored(false);
    setEmailStatus(null);
  };

  // ---- Email duplicate check (runs on blur; its message replaces a same-height hint, so no layout shift) ----
  const email = watch("email");
  const normalizedEmail = (email ?? "").trim().toLowerCase();
  const currentEmailStatus = emailStatus?.email === normalizedEmail ? emailStatus.state : null;

  const verifyEmail = useCallback(async (raw: string): Promise<boolean> => {
    const parsed = emailSchema.safeParse(raw);
    if (!parsed.success) return true;
    setEmailStatus({ email: parsed.data, state: "checking" });
    const { available } = await checkEmailAvailable(parsed.data);
    setEmailStatus({ email: parsed.data, state: available ? "available" : "taken" });
    return available;
  }, []);

  const emailError =
    errors.email?.message ??
    (currentEmailStatus === "taken" ? "This email is already registered for TLC 2026." : undefined);

  // ---- Navigation ----
  const goTo = (i: number) => {
    setStep(i);
    setServerError(null);
    requestAnimationFrame(() => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const [advancing, setAdvancing] = useState(false);
  const next = async () => {
    if (advancing) return;
    setAdvancing(true);
    try {
      await advance();
    } finally {
      setAdvancing(false);
    }
  };
  const advance = async () => {
    const ok = await trigger(STEPS[step].fields, { shouldFocus: true });
    if (!ok) return;
    if (step === 0) {
      const available =
        currentEmailStatus === "available" ? true : await verifyEmail(getValues("email"));
      if (!available) {
        setFocus("email");
        return;
      }
    }
    goTo(step + 1);
  };

  const firstStepWithError = (names: string[]) => {
    const idx = STEPS.findIndex((s) => s.fields.some((f) => names.includes(f)));
    return idx === -1 ? step : idx;
  };

  const onSubmit = handleSubmit(
    async () => {
      setServerError(null);
      const res = await submitRegistration(getValues());
      if (res.ok) {
        localStorage.removeItem(DRAFT_KEY);
        setSuccess(res);
        requestAnimationFrame(() => topRef.current?.scrollIntoView({ behavior: "smooth" }));
        return;
      }
      if (res.code === "DUPLICATE_EMAIL") {
        setEmailStatus({ email: normalizedEmail, state: "taken" });
      }
      if (res.fieldErrors) {
        for (const [name, message] of Object.entries(res.fieldErrors)) {
          if (message && name !== "email") setError(name as FieldName, { type: "server", message });
        }
        goTo(firstStepWithError(Object.keys(res.fieldErrors)));
      }
      setServerError(res.message);
    },
    (errs) => {
      const target = firstStepWithError(Object.keys(errs));
      if (target !== step) goTo(target);
    },
  );

  if (success) {
    return (
      <SuccessPanel
        result={success}
        onAnother={() => {
          startOver();
          setSuccess(null);
        }}
      />
    );
  }

  const values = getValues();
  const financial = watch("financialSupport");
  const bornAgain = watch("bornAgain");
  const ageBracket = watch("ageBracket");
  const isMinor = isMinorAnswer(ageBracket, watch("under18"));
  const center = watch("center");
  const progress = ((step + 1) / STEPS.length) * 100;

  return (
    <div ref={topRef} className="scroll-mt-6">
      {/* Stepper */}
      <nav aria-label="Registration progress" className="mb-6">
        <ol className="flex items-center gap-2">
          {STEPS.map((s, i) => {
            const done = i < step;
            const current = i === step;
            return (
              <li key={s.title} className="flex flex-1 items-center gap-2">
                <button
                  type="button"
                  disabled={!done}
                  onClick={() => goTo(i)}
                  aria-current={current ? "step" : undefined}
                  className="group flex min-w-0 items-center gap-2 disabled:cursor-default"
                >
                  <span
                    className={`inline-flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold transition ${
                      current
                        ? "bg-pine-800 text-white ring-4 ring-pine-800/15"
                        : done
                          ? "bg-pine-100 text-pine-800 group-hover:bg-pine-200"
                          : "border border-stone-300 bg-white text-stone-400"
                    }`}
                  >
                    {done ? <CircleCheck className="size-4" aria-hidden /> : i + 1}
                  </span>
                  <span
                    className={`truncate text-sm font-medium ${current ? "text-ink" : "text-stone-500"} ${
                      current ? "" : "hidden md:inline"
                    }`}
                  >
                    {s.title}
                  </span>
                </button>
                {i < STEPS.length - 1 && (
                  <span className={`h-px flex-1 ${done ? "bg-pine-300" : "bg-stone-200"}`} aria-hidden />
                )}
              </li>
            );
          })}
        </ol>
        <div className="mt-4 h-1 overflow-hidden rounded-full bg-stone-200 md:hidden" aria-hidden>
          <div className="h-full rounded-full bg-pine-700 transition-all" style={{ width: `${progress}%` }} />
        </div>
      </nav>

      {draftRestored && step === 0 && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gold-300 bg-gold-300/20 px-4 py-3 text-sm">
          <span>We restored the answers you started earlier on this device.</span>
          <button type="button" onClick={startOver} className="font-medium text-pine-800 underline underline-offset-2">
            Start over
          </button>
        </div>
      )}

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (step < STEPS.length - 1) void next();
          else void onSubmit();
        }}
        className="relative rounded-3xl border border-stone-200/80 bg-white shadow-xl shadow-pine-950/5"
      >
        {/* Honeypot: hidden from people and assistive tech; bots tend to fill it. */}
        <div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
          <label>
            Website
            <input type="text" tabIndex={-1} autoComplete="off" {...register("website")} />
          </label>
        </div>
        <div className="border-b border-stone-100 px-5 pt-6 pb-5 sm:px-8">
          <p className="text-xs font-semibold tracking-wider text-pine-600 uppercase">
            Step {step + 1} of {STEPS.length}
          </p>
          <h2 className="mt-1 font-display text-2xl font-semibold sm:text-[28px]">{STEPS[step].title}</h2>
          <p className="mt-1 text-[15px] text-stone-500">{STEPS[step].subtitle}</p>
        </div>

        <div key={step} className="animate-rise space-y-6 px-5 py-6 sm:px-8 sm:py-8">
          {serverError && (
            <div role="alert" className="flex items-start gap-3 rounded-xl border border-berry-500/30 bg-berry-50 px-4 py-3 text-sm text-berry-600">
              <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>{serverError}</span>
            </div>
          )}

          {step === 0 && (
            <>
              <div className="grid gap-5 sm:grid-cols-[150px_1fr]">
                <Field id="title" label="Title" error={errors.title?.message}>
                  {/* Side by side (sm and up), Full name has a one-line hint under its label: an
                      invisible line of the same size keeps the two boxes level. */}
                  <p aria-hidden className="-mt-0.5 mb-2 hidden text-[13px] sm:block">
                    &nbsp;
                  </p>
                  <SelectWrap>
                    <select id="title" {...register("title")} className="input-base appearance-none pr-10">
                      <option value="">Select…</option>
                      {TITLES.map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                  </SelectWrap>
                </Field>
                <Field
                  id="fullName"
                  label="Full name"
                  required
                  hint="First name, middle name, surname"
                  error={errors.fullName?.message}
                >
                  <input
                    id="fullName"
                    autoComplete="name"
                    placeholder="e.g. Adaeze Grace Okonkwo"
                    aria-invalid={!!errors.fullName}
                    aria-describedby={describedBy("fullName", { hint: 1, error: errors.fullName })}
                    {...register("fullName")}
                    className="input-base"
                  />
                </Field>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <Field id="email" label="Email address" required error={emailError}>
                  <div className="relative">
                    <input
                      id="email"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      aria-invalid={!!emailError}
                      aria-describedby={describedBy("email", { error: emailError })}
                      {...register("email", { onBlur: (e) => void verifyEmail(e.target.value) })}
                      className="input-base pr-10"
                    />
                    <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2">
                      {currentEmailStatus === "checking" && (
                        <LoaderCircle className="size-4 animate-spin text-stone-400" aria-label="Checking email" />
                      )}
                      {currentEmailStatus === "available" && !errors.email && (
                        <CircleCheck className="size-4 text-pine-600" aria-label="Email is available" />
                      )}
                    </span>
                  </div>
                  {!emailError && (
                    <p className="mt-1.5 text-[13px] text-stone-500">Each email can be used to register only once.</p>
                  )}
                </Field>
                <Field id="phone" label="Phone number" required hint={undefined} error={errors.phone?.message}>
                  <input
                    id="phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="+234 801 234 5678"
                    aria-invalid={!!errors.phone}
                    aria-describedby={describedBy("phone", { error: errors.phone })}
                    {...register("phone")}
                    className="input-base"
                  />
                </Field>
              </div>

              <Field as="fieldset" id="gender" label="Gender" required error={errors.gender?.message}>
                <Controller
                  control={control}
                  name="gender"
                  render={({ field }) => (
                    <RadioPills
                      name={field.name}
                      options={GENDERS}
                      value={field.value}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      invalid={!!errors.gender}
                      columns="grid-cols-2"
                    />
                  )}
                />
              </Field>

              <Field
                as="fieldset"
                id="ageBracket"
                label="Age bracket"
                required
                hint="This helps us prepare adequately for your comfort."
                error={errors.ageBracket?.message}
              >
                <Controller
                  control={control}
                  name="ageBracket"
                  render={({ field }) => (
                    <RadioPills
                      name={field.name}
                      options={AGE_BRACKETS}
                      value={field.value}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      invalid={!!errors.ageBracket}
                      columns="grid-cols-2 sm:grid-cols-4"
                    />
                  )}
                />
              </Field>

              {ageBracket === MAYBE_UNDER_18_BRACKET && (
                <Field as="fieldset" id="under18" label="Are you under 18?" required error={errors.under18?.message}>
                  <Controller
                    control={control}
                    name="under18"
                    render={({ field }) => (
                      <RadioPills
                        name={field.name}
                        options={["Yes", "No"]}
                        value={field.value ?? ""}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        invalid={!!errors.under18}
                        columns="grid-cols-2"
                      />
                    )}
                  />
                </Field>
              )}

              {isMinor && (
                <div className="space-y-4 rounded-2xl border border-gold-400/50 bg-gold-300/15 p-4 sm:p-5">
                  <div>
                    <p className="text-sm font-semibold text-ink">Parent or guardian</p>
                    <p className="mt-1 text-[13px] leading-relaxed text-stone-600">
                      Because you&apos;re under 18, a parent or guardian must agree to this registration. We may call them
                      to confirm.
                    </p>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field id="guardianName" label="Their full name" required error={errors.guardianName?.message}>
                      <input
                        id="guardianName"
                        autoComplete="off"
                        aria-invalid={!!errors.guardianName}
                        aria-describedby={describedBy("guardianName", { error: errors.guardianName })}
                        {...register("guardianName")}
                        className="input-base"
                      />
                    </Field>
                    <Field id="guardianPhone" label="Their phone number" required error={errors.guardianPhone?.message}>
                      <input
                        id="guardianPhone"
                        type="tel"
                        inputMode="tel"
                        autoComplete="off"
                        placeholder="+234 801 234 5678"
                        aria-invalid={!!errors.guardianPhone}
                        aria-describedby={describedBy("guardianPhone", { error: errors.guardianPhone })}
                        {...register("guardianPhone")}
                        className="input-base"
                      />
                    </Field>
                  </div>
                </div>
              )}

              <Field id="profession" label="Profession / vocation" error={errors.profession?.message}>
                <input
                  id="profession"
                  autoComplete="organization-title"
                  placeholder="e.g. Teacher, Nurse, Student"
                  {...register("profession")}
                  className="input-base"
                />
              </Field>
            </>
          )}

          {step === 1 && (
            <>
              <Field
                as="fieldset"
                id="bornAgain"
                label="Are you born again?"
                required
                hint="Helps us plan counselling and follow-up. Choose “Prefer not to say” if you'd rather not answer."
                error={errors.bornAgain?.message}
              >
                <Controller
                  control={control}
                  name="bornAgain"
                  render={({ field }) => (
                    <RadioPills
                      name={field.name}
                      options={BORN_AGAIN}
                      value={field.value}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      invalid={!!errors.bornAgain}
                      columns="grid-cols-2 sm:grid-cols-4"
                    />
                  )}
                />
              </Field>

              {bornAgain === "Yes" && (
                <Field
                  id="bornAgainWhen"
                  label="When did you give your life to Christ?"
                  hint="A year or an occasion is fine — e.g. 2015, or at a youth camp."
                  error={errors.bornAgainWhen?.message}
                >
                  <input id="bornAgainWhen" {...register("bornAgainWhen")} className="input-base" />
                </Field>
              )}

              <fieldset>
                <legend className="mb-1 text-sm font-medium">How would you like to be involved?</legend>
                <p className="mb-3 text-[13px] text-stone-500">Select all that apply.</p>
                <div className="grid gap-3">
                  <Controller
                    control={control}
                    name="willParticipate"
                    render={({ field }) => (
                      <ToggleCard
                        checked={!!field.value}
                        onChange={field.onChange}
                        icon={<Footprints className="size-5" />}
                        title="I will go with TKP for TLC this December"
                        description="Join the outreach team in your centre."
                      />
                    )}
                  />
                  <Controller
                    control={control}
                    name="vehicleAvailable"
                    render={({ field }) => (
                      <ToggleCard
                        checked={!!field.value}
                        onChange={field.onChange}
                        icon={<Car className="size-5" />}
                        title="My vehicle will be available for the outreach"
                        description="Help move volunteers and gifts during TLC."
                      />
                    )}
                  />
                  <Controller
                    control={control}
                    name="counsellor"
                    render={({ field }) => (
                      <ToggleCard
                        checked={!!field.value}
                        onChange={field.onChange}
                        icon={<MessagesSquare className="size-5" />}
                        title="I'd like to be a counsellor"
                        description="Pray with and counsel people during the outreach."
                      />
                    )}
                  />
                  <Controller
                    control={control}
                    name="followUp"
                    render={({ field }) => (
                      <ToggleCard
                        checked={!!field.value}
                        onChange={field.onChange}
                        icon={<HeartHandshake className="size-5" />}
                        title="I'd like to help follow up new converts"
                        description="Stay in touch with people after TLC."
                      />
                    )}
                  />
                  <Controller
                    control={control}
                    name="moreInfoTkp"
                    render={({ field }) => (
                      <ToggleCard
                        checked={!!field.value}
                        onChange={field.onChange}
                        icon={<BookOpen className="size-5" />}
                        title="Tell me about other TKP missionary activities"
                        description="Hear about The Kingdom Projects' work all year round."
                      />
                    )}
                  />
                  <Controller
                    control={control}
                    name="financialSupport"
                    render={({ field }) => (
                      <ToggleCard
                        checked={!!field.value}
                        onChange={field.onChange}
                        icon={<HandCoins className="size-5" />}
                        title="I will support TLC financially"
                        description="Pledge an amount in the currency you prefer."
                      >
                        {financial && (
                          <div className="grid gap-4 sm:grid-cols-[180px_1fr]">
                            <Field id="supportCurrency" label="Currency" required error={errors.supportCurrency?.message}>
                              <SelectWrap>
<select
                                id="supportCurrency"
                                aria-invalid={!!errors.supportCurrency}
                                {...register("supportCurrency")}
                                className="input-base appearance-none pr-10"
                              >
                                <option value="">Select…</option>
                                {CURRENCIES.map((c) => (
                                  <option key={c.value} value={c.value}>
                                    {c.label}
                                  </option>
                                ))}
                              </select>
                              </SelectWrap>
                            </Field>
                            <Field id="supportAmount" label="Amount" required error={errors.supportAmount?.message}>
                              <input
                                id="supportAmount"
                                inputMode="decimal"
                                placeholder="e.g. 20,000"
                                aria-invalid={!!errors.supportAmount}
                                {...register("supportAmount")}
                                className="input-base"
                              />
                            </Field>
                          </div>
                        )}
                      </ToggleCard>
                    )}
                  />
                </div>
              </fieldset>
            </>
          )}

          {step === 2 && (
            <>
              <Field
                as="fieldset"
                id="package"
                label="Which TLC package are you registering for?"
                required
                error={errors.package?.message}
              >
                <Controller
                  control={control}
                  name="package"
                  render={({ field }) => (
                    <RadioCards
                      name={field.name}
                      value={field.value}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      invalid={!!errors.package}
                      options={PACKAGES.map((p) => ({
                        value: p.value,
                        title: p.name,
                        meta: p.size,
                        description: p.blurb,
                      }))}
                    />
                  )}
                />
              </Field>

              <Field id="center" label="TLC centre" required error={errors.center?.message}>
                <Controller
                  control={control}
                  name="center"
                  render={({ field }) => (
                    <Combobox
                      id="center"
                      value={field.value}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      options={CENTERS}
                      pinned={CENTER_NOT_FOUND}
                      placeholder="Select your TLC centre"
                      searchPlaceholder="Search 240+ centres…"
                      invalid={!!errors.center}
                      describedBy={describedBy("center", { error: errors.center })}
                    />
                  )}
                />
              </Field>

              {center === CENTER_NOT_FOUND && (
                <Field
                  id="centerOther"
                  label="Which city or centre would you like to join?"
                  required
                  error={errors.centerOther?.message}
                >
                  <input id="centerOther" aria-invalid={!!errors.centerOther} {...register("centerOther")} className="input-base" />
                </Field>
              )}

              <div className="grid gap-5 sm:grid-cols-2">
                <Field id="city" label="City where you'll participate" required error={errors.city?.message}>
                  <input id="city" autoComplete="address-level2" aria-invalid={!!errors.city} {...register("city")} className="input-base" />
                </Field>
                <Field id="stateRegion" label="State / region" required error={errors.stateRegion?.message}>
                  <input
                    id="stateRegion"
                    autoComplete="address-level1"
                    aria-invalid={!!errors.stateRegion}
                    {...register("stateRegion")}
                    className="input-base"
                  />
                </Field>
              </div>

              <Field id="country" label="Country" required error={errors.country?.message}>
                <Controller
                  control={control}
                  name="country"
                  render={({ field }) => (
                    <Combobox
                      id="country"
                      value={field.value}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      options={COUNTRIES}
                      placeholder="Select your country"
                      searchPlaceholder="Search countries…"
                      invalid={!!errors.country}
                    />
                  )}
                />
              </Field>

              <Field id="contactAddress" label="Contact address" required error={errors.contactAddress?.message}>
                <textarea
                  id="contactAddress"
                  rows={2}
                  autoComplete="street-address"
                  aria-invalid={!!errors.contactAddress}
                  {...register("contactAddress")}
                  className="input-base resize-y"
                />
              </Field>

              <Field
                id="church"
                label="Church affiliation & address"
                hint="Your place of worship"
                required
                error={errors.church?.message}
              >
                <textarea id="church" rows={2} aria-invalid={!!errors.church} {...register("church")} className="input-base resize-y" />
              </Field>

              <Field
                id="additionalInfo"
                label="Anything else you'd like us to know?"
                error={errors.additionalInfo?.message}
              >
                <textarea id="additionalInfo" rows={3} {...register("additionalInfo")} className="input-base resize-y" />
              </Field>
            </>
          )}

          {step === 3 && (
            <>
              <ReviewSection title="About you" onEdit={() => goTo(0)}>
                <Row label="Name" value={[values.title, values.fullName].filter(Boolean).join(" ")} />
                <Row label="Email" value={values.email} />
                <Row label="Phone" value={values.phone} />
                <Row label="Gender" value={values.gender} />
                <Row label="Age bracket" value={values.ageBracket} />
                {isMinor && (
                  <Row label="Parent / guardian" value={[values.guardianName, values.guardianPhone].filter(Boolean).join(" · ")} />
                )}
                <Row label="Profession" value={values.profession} />
              </ReviewSection>
              <ReviewSection title="Faith & service" onEdit={() => goTo(1)}>
                <Row
                  label="Born again"
                  value={[values.bornAgain, values.bornAgain === "Yes" && values.bornAgainWhen ? `(${values.bornAgainWhen})` : ""]
                    .filter(Boolean)
                    .join(" ")}
                />
                <Row
                  label="Involvement"
                  value={
                    [
                      values.willParticipate && "Going on the outreach",
                      values.vehicleAvailable && "Vehicle available",
                      values.counsellor && "Counsellor",
                      values.followUp && "Follow-up",
                      values.moreInfoTkp && "Wants TKP updates",
                    ]
                      .filter(Boolean)
                      .join(" · ") || "None selected"
                  }
                />
                <Row
                  label="Financial support"
                  value={
                    values.financialSupport
                      ? `${CURRENCIES.find((c) => c.value === values.supportCurrency)?.label ?? ""} ${values.supportAmount ?? ""}`
                      : "No"
                  }
                />
              </ReviewSection>
              <ReviewSection title="Centre & location" onEdit={() => goTo(2)}>
                <Row label="Package" value={PACKAGES.find((p) => p.value === values.package)?.name} />
                <Row
                  label="Centre"
                  value={values.center === CENTER_NOT_FOUND ? `Not listed — ${values.centerOther}` : values.center}
                />
                <Row label="Participating in" value={[values.city, values.stateRegion, values.country].filter(Boolean).join(", ")} />
                <Row label="Contact address" value={values.contactAddress} />
                <Row label="Church" value={values.church} />
                <Row label="Additional info" value={values.additionalInfo} />
              </ReviewSection>

              <div className="space-y-3">
                <Agreement
                  id="consent"
                  checked={!!watch("consent")}
                  error={errors.consent?.message}
                  input={register("consent")}
                >
                  I confirm these details are correct, and I agree to The Kingdom Projects using them, including my answers
                  about my faith, to organise TLC 2026 and storing them with its providers outside Nigeria, as explained in
                  the{" "}
                  <PrivacyLink />. If I&apos;m registering someone else, they have agreed to this.
                </Agreement>
                {isMinor && (
                  <Agreement
                    id="guardianConsent"
                    checked={!!watch("guardianConsent")}
                    error={errors.guardianConsent?.message}
                    input={register("guardianConsent")}
                  >
                    I am the parent or guardian named above (or they have given permission), and I agree to this person
                    taking part in TLC 2026 and to their details being used as described in the <PrivacyLink />.
                  </Agreement>
                )}
                <p className="px-1 text-[13px] leading-relaxed text-stone-500">
                  News about other TKP activities is sent only if you ticked that option in <em>Faith &amp; service</em>.
                  You can withdraw your agreement or ask for your data to be deleted at any time.
                </p>
              </div>
            </>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 rounded-b-3xl border-t border-stone-100 bg-stone-50/60 px-5 py-4 sm:px-8">
          {step > 0 ? (
            <button
              type="button"
              onClick={() => goTo(step - 1)}
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-medium text-stone-600 transition hover:bg-stone-200/60 hover:text-ink"
            >
              <ArrowLeft className="size-4" aria-hidden /> Back
            </button>
          ) : (
            <Link href="/" className="rounded-full px-4 py-2.5 text-sm font-medium text-stone-600 hover:bg-stone-200/60">
              Cancel
            </Link>
          )}
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 rounded-full bg-pine-800 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-pine-900 focus-visible:ring-4 focus-visible:ring-pine-700/30 focus-visible:outline-none disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <LoaderCircle className="size-4 animate-spin" aria-hidden /> Submitting…
              </>
            ) : advancing && step === 0 ? (
              <>
                <LoaderCircle className="size-4 animate-spin" aria-hidden /> Checking…
              </>
            ) : step < STEPS.length - 1 ? (
              <>
                Continue <ArrowRight className="size-4" aria-hidden />
              </>
            ) : (
              <>Submit registration</>
            )}
          </button>
        </div>
      </form>

      <p className="mt-5 flex items-center justify-center gap-2 text-center text-[13px] text-stone-500">
        <ShieldCheck className="size-4 shrink-0" aria-hidden />
        <span>
          Your answers are saved on this device for up to 12 hours as you go.{" "}
          <PrivacyLink>How we use your details</PrivacyLink>
        </span>
      </p>
    </div>
  );
}

/** Opens the privacy notice in a new tab, so the form (and its draft) stays open. */
function PrivacyLink({ children = "privacy notice" }: { children?: React.ReactNode }) {
  return (
    <Link
      href="/privacy"
      target="_blank"
      className="font-medium text-pine-700 underline decoration-pine-300 underline-offset-2 hover:text-pine-900"
    >
      {children}
    </Link>
  );
}

function Agreement({
  id,
  checked,
  error,
  input,
  children,
}: {
  id: string;
  checked: boolean;
  error?: string;
  input: UseFormRegisterReturn;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label
        className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-pine-600/20 ${
          checked ? "border-pine-300 bg-pine-50/60" : error ? "border-berry-500/40 bg-berry-50" : "border-stone-200 bg-stone-50"
        }`}
      >
        <input
          type="checkbox"
          {...input}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          className="mt-0.5 size-5 shrink-0 accent-pine-700"
        />
        <span className="text-sm leading-relaxed text-stone-700">{children}</span>
      </label>
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1.5 flex items-center gap-1.5 text-[13px] font-medium text-berry-600">
          <CircleAlert className="size-3.5" aria-hidden />
          {error}
        </p>
      )}
    </div>
  );
}

function SelectWrap({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative">
      {children}
      <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-stone-500" aria-hidden />
    </div>
  );
}

function ReviewSection({ title, onEdit, children }: { title: string; onEdit: () => void; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-stone-200">
      <header className="flex items-center justify-between border-b border-stone-100 px-4 py-3">
        <h3 className="font-semibold">{title}</h3>
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[13px] font-medium text-pine-700 hover:bg-pine-50"
        >
          <Pencil className="size-3.5" aria-hidden /> Edit
        </button>
      </header>
      <dl className="divide-y divide-stone-100">{children}</dl>
    </section>
  );
}

function Row({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="grid gap-1 px-4 py-2.5 text-sm sm:grid-cols-[160px_1fr] sm:gap-4">
      <dt className="text-stone-500">{label}</dt>
      <dd className="break-words text-ink">{value || <span className="text-stone-400">—</span>}</dd>
    </div>
  );
}

function SuccessPanel({
  result,
  onAnother,
}: {
  result: Extract<SubmitResult, { ok: true }>;
  onAnother: () => void;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="animate-rise overflow-hidden rounded-3xl border border-stone-200/80 bg-white text-center shadow-xl shadow-pine-950/5">
      <div className="night-sky px-6 py-12 text-white">
        <span className="mx-auto inline-flex size-16 items-center justify-center rounded-full bg-gold-400 text-pine-950">
          <CircleCheck className="size-8" aria-hidden />
        </span>
        <h2 className="mt-5 font-display text-3xl font-semibold sm:text-4xl">You&apos;re registered, {result.firstName}!</h2>
        <p className="mx-auto mt-3 max-w-md text-white/75">
          Thank you for joining Touching Lives at Christmas 2026. Your centre coordinator will be in touch at{" "}
          <span className="font-medium text-white">{result.email}</span>.
        </p>
      </div>
      <div className="px-6 py-8">
        <p className="text-sm text-stone-500">Your registration reference</p>
        <div className="mt-2 inline-flex items-center gap-3 rounded-2xl border border-dashed border-pine-300 bg-pine-50 px-5 py-3">
          <span className="font-mono text-2xl font-semibold tracking-wider text-pine-900">{result.reference}</span>
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(result.reference);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[13px] font-medium text-pine-700 hover:bg-pine-100"
          >
            <Copy className="size-3.5" aria-hidden /> {copied ? "Copied" : "Copy"}
          </button>
        </div>
        <p className="mt-3 text-[13px] text-stone-500">Keep this reference — quote it when you contact the TLC team.</p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onAnother}
            className="rounded-full border border-stone-300 px-5 py-2.5 text-sm font-medium hover:bg-stone-50"
          >
            Register someone else
          </button>
          <Link href="/" className="rounded-full bg-pine-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-pine-900">
            Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}
