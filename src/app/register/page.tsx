import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { Suspense } from "react";
import { CalendarClock } from "lucide-react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { formatDeadline, isRegistrationOpen } from "@/lib/deadline";
import { RegistrationForm } from "./registration-form";

export const metadata: Metadata = { title: "Register · TLC 2026" };

export default function RegisterPage() {
  return (
    <div className="flex-1 bg-[radial-gradient(80%_50%_at_50%_0%,rgba(58,134,98,0.10),transparent)]">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl px-4 pt-4 pb-20 sm:px-6">
        <div className="mb-8 text-center">
          <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">Register for TLC 2026</h1>
          <p className="mt-3 inline-flex items-center gap-2 text-sm text-stone-500">
            <CalendarClock className="size-4" aria-hidden />
            Registration closes {formatDeadline()}
          </p>
        </div>

        <Suspense fallback={<FormSkeleton />}>
          <RegistrationGate />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}

/** Checks the deadline per request (not at build time). */
async function RegistrationGate() {
  await connection();
  if (isRegistrationOpen()) return <RegistrationForm />;
  return (
    <div className="rounded-3xl border border-stone-200 bg-white p-10 text-center shadow-xl shadow-pine-950/5">
      <h2 className="font-display text-2xl font-semibold">Registration has closed</h2>
      <p className="mt-2 text-stone-600">
        Thank you for your interest in TLC 2026. Please contact your local centre coordinator.
      </p>
      <Link href="/" className="mt-6 inline-block rounded-full bg-pine-800 px-5 py-2.5 text-sm font-semibold text-white">
        Back to home
      </Link>
    </div>
  );
}

function FormSkeleton() {
  return (
    <div aria-hidden className="animate-pulse">
      <div className="mb-6 h-8 rounded-full bg-stone-200/70" />
      <div className="h-[520px] rounded-3xl border border-stone-200/80 bg-white" />
    </div>
  );
}
