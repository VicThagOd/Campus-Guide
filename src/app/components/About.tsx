import { Location01Icon } from "hugeicons-react";
import { SEO } from "./SEO";
import { PublicShell } from "./PublicShell";

const PRIMARY = "#2F4EA2";
const INK = "var(--cg-ink)";
const MUTED = "var(--cg-muted)";
const BORDER = "var(--cg-border)";
const SECTION_BG = "var(--cg-bg)";

export function About() {
  return (
    <PublicShell>
      <SEO
        title="About Campus Guide"
        description="Campus Guide is a student companion built in Port Harcourt for JAMB UTME prep, UNIPORT Post-UTME mocks, admission guidance, hostels, and campus life."
        canonical="https://campusguide.ng/about"
      />

      <div className="border-b" style={{ borderColor: BORDER, backgroundColor: SECTION_BG }}>
        <div className="mx-auto max-w-5xl px-4 py-14 md:py-16">
          <h1 className="max-w-2xl text-3xl font-bold tracking-tight md:text-4xl" style={{ color: INK }}>
            About Campus Guide
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed" style={{ color: MUTED }}>
            Campus Guide is an all-in-one student platform built in Port Harcourt to carry you from
            exam preparation through university admission, clearance, accommodation, and everyday
            campus life.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-5xl space-y-8 px-4 py-12">
        <section className="grid gap-6 md:grid-cols-2">
          <div className="rounded-xl border bg-white p-7" style={{ borderColor: BORDER }}>
            <h2 className="mb-3 text-lg font-bold tracking-tight" style={{ color: INK }}>
              Who we are
            </h2>
            <p className="text-sm leading-relaxed" style={{ color: MUTED }}>
              Campus Guide is based at the University of Port Harcourt, Choba. We built it so
              aspirants and university students have one reliable place for accurate academic prep,
              verified campus updates, and practical student services without relying on hearsay.
            </p>
          </div>
          <div className="rounded-xl border bg-white p-7" style={{ borderColor: BORDER }}>
            <h2 className="mb-3 text-lg font-bold tracking-tight" style={{ color: INK }}>
              What Campus Guide covers
            </h2>
            <p className="text-sm leading-relaxed" style={{ color: MUTED }}>
              Students nationwide can practice timed JAMB UTME CBT exams, review topic analytics,
              and study with Tammy AI. For UNIPORT aspirants and undergraduates, the platform also
              brings together Post-UTME mocks, admission guidance, fresher clearance checklists,
              verified hostel inspections, and campus event ticketing.
            </p>
          </div>
        </section>

        <section className="rounded-xl border bg-white p-7" style={{ borderColor: BORDER }}>
          <h2 className="mb-2 text-lg font-bold tracking-tight" style={{ color: INK }}>
            Where we are
          </h2>
          <p className="flex items-center gap-2 text-sm leading-relaxed" style={{ color: MUTED }}>
            <Location01Icon size={18} color={PRIMARY} className="shrink-0" />
            University of Port Harcourt, Choba, Rivers State, Nigeria
          </p>
        </section>

        <section className="flex flex-col items-start justify-between gap-4 rounded-xl border bg-white p-7 md:flex-row md:items-center" style={{ borderColor: BORDER }}>
          <div>
            <p className="text-base font-semibold" style={{ color: INK }}>
              Create your Campus Guide account
            </p>
            <p className="mt-1 text-sm" style={{ color: MUTED }}>
              Start with JAMB UTME prep or UNIPORT student tools from one account.
            </p>
          </div>
          <a
            href="/login"
            className="rounded-lg px-5 py-2.5 text-sm font-semibold text-white transition-opacity duration-150 hover:opacity-90"
            style={{ backgroundColor: PRIMARY }}
          >
            Get Started
          </a>
        </section>
      </div>
    </PublicShell>
  );
}
