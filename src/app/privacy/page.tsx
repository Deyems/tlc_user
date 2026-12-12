import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { CONTROLLER, formatLongDate, PRIVACY_NOTICE_VERSION, privacyContact, retentionUntil } from "@/lib/privacy";

// This file is IDENTICAL in the registration and orientation repositories:
// one notice covers registration, orientation and outreach-day accreditation.
// Changed the meaning? Update PRIVACY_NOTICE_VERSION in src/lib/privacy.ts.

export const metadata: Metadata = { title: "Privacy notice · TLC 2026" };

export default function PrivacyPage() {
  const contact = privacyContact();
  const until = formatLongDate(retentionUntil());
  const updated = formatLongDate(new Date(`${PRIVACY_NOTICE_VERSION}T12:00:00+01:00`));
  const email = contact.email ? (
    <a href={`mailto:${contact.email}`} className="font-medium text-pine-700 underline decoration-pine-300 underline-offset-2">
      {contact.email}
    </a>
  ) : (
    <span className="font-medium">the TLC team through your centre coordinator</span>
  );

  return (
    <div className="flex-1 bg-[radial-gradient(80%_50%_at_50%_0%,rgba(58,134,98,0.10),transparent)]">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl px-4 pt-4 pb-16 sm:px-6">
        <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">Privacy notice</h1>
        <p className="mt-3 text-sm text-stone-500">
          Touching Lives at Christmas (TLC) 2026 · Last updated {updated} (version {PRIVACY_NOTICE_VERSION})
        </p>

        <div className="mt-8 space-y-8 rounded-3xl border border-stone-200/80 bg-white p-6 text-[15px] leading-relaxed text-stone-700 shadow-xl shadow-pine-950/5 sm:p-10">
          <Section title="Who we are">
            <p>
              {CONTROLLER} organises TLC 2026 and decides how the details you give us are used. Under the Nigeria Data
              Protection Act 2023 (NDPA) we are the <em>data controller</em>. This notice covers the TLC registration
              site, the orientation attendance site and the QR accreditation on outreach day.
            </p>
            <p>
              Questions or requests about your data: {email}
              {contact.address ? <>, or write to {contact.address}</> : null}.
            </p>
          </Section>

          <Section title="What we collect">
            <List
              items={[
                <>
                  <strong>When you register:</strong> your title, name, email, phone, gender, age bracket and profession;
                  whether you are born again and when (you can choose <em>Prefer not to say</em>); how you would like to
                  be involved, and any financial pledge; your package, TLC centre, city, state, country, contact address,
                  church and anything else you choose to tell us. If you are under 18: your parent or guardian&apos;s name
                  and phone number.
                </>,
                <>
                  <strong>At orientation:</strong> your name, email, phone and preferred unit; when a staff member confirmed
                  you were there; and when you were accredited on outreach day.
                </>,
                <>
                  <strong>A record of your agreement:</strong> the date and time you agreed to this notice, and which
                  version you agreed to.
                </>,
                <>
                  <strong>To protect the forms from abuse:</strong> a one-way scrambled (hashed) form of your network
                  address and email, kept for at most a day to limit repeated attempts, and an automated bot check by our
                  hosting provider. We do not use advertising or tracking cookies.
                </>,
              ]}
            />
          </Section>

          <Section title="Why we use it, and on what basis">
            <List
              items={[
                <>
                  To organise TLC 2026: plan for the people taking part at each centre, contact you about your
                  registration and orientation, confirm your attendance, issue your QR pass and accredit you on outreach
                  day. We do this <strong>with your consent</strong>, which you give when you submit a form.
                </>,
                <>
                  Your answers about your faith are <em>sensitive personal data</em> under the NDPA. We collect them only
                  with your <strong>explicit consent</strong>, use them only to plan counselling and follow-up for TLC, and
                  never publish them.
                </>,
                <>
                  We send you news about other TKP activities <strong>only if you ticked that option</strong>. You can ask us
                  to stop at any time.
                </>,
              ]}
            />
          </Section>

          <Section title="Children">
            <p>
              Anyone under 18 may take part only with the agreement of a parent or guardian. The registration form asks for
              their name and phone number, and for them (or you, with their permission) to agree on their behalf. We may
              contact them to confirm.
            </p>
          </Section>

          <Section title="Who can see it">
            <List
              items={[
                <>
                  The TLC organising team, through a private admin site with individual accounts, and the coordinator of
                  your TLC centre, so they can contact you.
                </>,
                <>Outreach-day volunteers who scan passes see only your name, preferred unit and pass code.</>,
                <>
                  Our service providers, who store and run the sites for us and may not use your data for anything else:
                  Vercel (website hosting) and Turso (database).
                </>,
              ]}
            />
            <p>We never sell your data or share it for advertising.</p>
          </Section>

          <Section title="Where it is stored">
            <p>
              Our providers&apos; servers are outside Nigeria (in the United Kingdom and the United States). Your data is
              encrypted when it travels between you, the sites and the database, and only authorised people can read it.
              By submitting a form you agree to it being stored there.
            </p>
          </Section>

          <Section title="How long we keep it">
            <List
              items={[
                <>
                  We delete TLC 2026 registration and orientation records by <strong>{until}</strong>, once follow-up after
                  the outreach is complete.
                </>,
                <>
                  If you asked for news about other TKP activities, we may keep your name, email and phone for that purpose
                  only, until you ask us to stop.
                </>,
                <>
                  If you start the registration form and don&apos;t submit it, your answers stay only on your own device,
                  for at most 12 hours.
                </>,
              ]}
            />
          </Section>

          <Section title="Your rights">
            <p>Under the NDPA you can ask us to:</p>
            <List
              items={[
                "give you a copy of the data we hold about you (including in a machine-readable form);",
                "correct anything that is wrong or incomplete;",
                "delete your data;",
                "stop or limit using it, or object to how it is used;",
                "withdraw your consent at any time. This doesn't affect what we did before, but we may no longer be able to include you in TLC.",
              ]}
            />
            <p>
              Contact {email}. We may ask you to confirm who you are, and we will respond within one month. If you are not
              satisfied, you can complain to the Nigeria Data Protection Commission (
              <a
                href="https://ndpc.gov.ng"
                target="_blank"
                rel="noreferrer"
                className="font-medium text-pine-700 underline decoration-pine-300 underline-offset-2"
              >
                ndpc.gov.ng
              </a>
              ).
            </p>
          </Section>

          <Section title="Keeping it safe">
            <p>
              The sites use encrypted connections; admin accounts have individual passwords that are stored only in
              scrambled form; each team member sees only what their role needs; and every sign-in expires after a few
              hours. If a breach puts your data at risk, we will tell the Nigeria Data Protection Commission within 72
              hours and tell you if it is likely to affect you.
            </p>
          </Section>

          <Section title="Changes to this notice">
            <p>
              If we change how we use your data, we will update this page and its date. If a change needs your agreement, we
              will ask for it.
            </p>
          </Section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="font-display text-xl font-semibold text-ink">{title}</h2>
      {children}
    </section>
  );
}

function List({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="list-disc space-y-2 pl-5 marker:text-pine-600">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}
