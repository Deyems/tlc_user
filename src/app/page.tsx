import Link from "next/link";
import { ArrowRight, CalendarClock, Gift, HandHeart, ShieldCheck, Sparkles, Users } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { formatDeadline } from "@/lib/deadline";
import { PACKAGES } from "@/lib/options";

const STEPS = [
  { title: "Tell us about you", body: "Your name, contact details and a little about yourself." },
  { title: "Choose how to serve", body: "Go on the outreach, offer your vehicle, counsel, follow up or give." },
  { title: "Pick your centre", body: "Choose a TLC package and the centre where you'll take part." },
];

export default function Home() {
  return (
    <>
      <section className="night-sky relative overflow-hidden text-white">
        <SiteHeader tone="dark" />
        <div className="mx-auto max-w-6xl px-5 pt-14 pb-24 sm:px-8 sm:pt-20 sm:pb-32">
          <p className="animate-rise inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium tracking-wide text-gold-300 backdrop-blur">
            <Sparkles className="size-3.5" aria-hidden />
            TLC 2026 · Registration is open
          </p>
          <h1 className="animate-rise mt-6 max-w-3xl font-display text-5xl leading-[1.05] font-semibold tracking-tight [animation-delay:60ms] sm:text-7xl">
            Touching Lives <span className="text-gold-400 italic">at Christmas</span>
          </h1>
          <p className="animate-rise mt-6 max-w-xl text-lg leading-relaxed text-white/75 [animation-delay:120ms]">
            Join thousands of volunteers across Africa and beyond bringing the joy of Christmas to
            communities that need it most. Register in about three minutes.
          </p>
          <div className="animate-rise mt-9 flex flex-col gap-4 [animation-delay:180ms] sm:flex-row sm:items-center">
            <Link
              href="/register"
              className="group inline-flex items-center justify-center gap-2 rounded-full bg-gold-400 px-7 py-3.5 text-base font-semibold text-pine-950 shadow-lg shadow-gold-500/20 transition hover:bg-gold-300 focus-visible:ring-4 focus-visible:ring-gold-300/50 focus-visible:outline-none"
            >
              Register now
              <ArrowRight className="size-4 transition group-hover:translate-x-0.5" aria-hidden />
            </Link>
            <p className="inline-flex items-center gap-2 text-sm text-white/65">
              <CalendarClock className="size-4" aria-hidden />
              Closes {formatDeadline()}
            </p>
          </div>
        </div>
      </section>

      <main className="flex-1">
        <section className="relative z-10 mx-auto -mt-14 max-w-6xl px-5 sm:px-8">
          <div className="grid gap-4 md:grid-cols-3">
            {PACKAGES.map((p, i) => (
              <article
                key={p.value}
                className="rounded-2xl border border-stone-200/80 bg-white p-6 shadow-xl shadow-pine-950/5"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex size-10 items-center justify-center rounded-xl bg-pine-50 text-pine-700">
                    {i === 0 ? <Gift className="size-5" /> : i === 1 ? <Users className="size-5" /> : <HandHeart className="size-5" />}
                  </span>
                  <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-600">
                    {p.size}
                  </span>
                </div>
                <h2 className="mt-4 font-display text-2xl font-semibold">{p.name}</h2>
                <p className="mt-2 text-[15px] leading-relaxed text-stone-600">{p.blurb}</p>
              </article>
            ))}
          </div>
          <p className="mt-4 text-sm text-stone-500">
            Full package details are in your brochure and on the{" "}
            <a
              className="font-medium text-pine-700 underline decoration-pine-300 underline-offset-2 hover:decoration-pine-700"
              href="https://touchinglivesatchristmas.com/tlc-packages/"
              target="_blank"
              rel="noreferrer"
            >
              TLC website
            </a>
            .
          </p>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
          <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">How registration works</h2>
          <ol className="mt-10 grid gap-8 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative pl-14">
                <span className="absolute top-0 left-0 inline-flex size-10 items-center justify-center rounded-full border border-pine-200 bg-white font-display text-lg font-semibold text-pine-700">
                  {i + 1}
                </span>
                <h3 className="font-semibold">{s.title}</h3>
                <p className="mt-1.5 text-[15px] leading-relaxed text-stone-600">{s.body}</p>
              </li>
            ))}
          </ol>

          <div className="mt-16 flex flex-col items-start justify-between gap-6 rounded-3xl bg-pine-900 p-8 text-white sm:flex-row sm:items-center sm:p-10">
            <div>
              <h2 className="font-display text-2xl font-semibold sm:text-3xl">Ready to touch a life this Christmas?</h2>
              <p className="mt-2 flex items-center gap-2 text-sm text-white/70">
                <ShieldCheck className="size-4 shrink-0" aria-hidden />
                Your information is confidential and used only to contact you about TLC.
              </p>
            </div>
            <Link
              href="/register"
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-6 py-3 font-semibold text-pine-900 transition hover:bg-pine-50"
            >
              Start registration <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-stone-200 py-8 text-center text-sm text-stone-500">
        © 2026 The Kingdom Projects (TKP) · Touching Lives at Christmas
      </footer>
    </>
  );
}
