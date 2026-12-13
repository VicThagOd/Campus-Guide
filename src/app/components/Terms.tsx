import { SEO } from "./SEO";
import { PublicShell } from "./PublicShell";

export function Terms() {
  return (
    <PublicShell>
      <SEO
        title="Terms of Service | Campus Guide"
        description="Terms of Use, Refund Policy, Acceptable Use, and Disclaimers for Campus Guide."
        canonical="https://campusguide.ng/terms"
      />

      <div className="border-b border-[#E6E4DC] bg-[#FAF9F5]">
        <div className="mx-auto max-w-3xl px-5 py-12 md:py-16">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-[#181A19]">
            Terms of Use
          </h1>
          <p className="mt-2 text-sm text-[#5C5C57]">Effective: December 2026</p>
        </div>
      </div>

      <article className="mx-auto max-w-3xl px-5 py-12 space-y-8 text-sm sm:text-[15px] text-[#181A19] leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-lg font-bold">1. Acceptance of Terms &amp; Eligibility</h2>
          <p className="text-[#5C5C57]">
            Campus Guide (&quot;campusguide.ng&quot;) provides JAMB UTME CBT practice, UNIPORT Post-UTME preparation,
            Tammy AI study assistance, accommodation listings, and campus event updates. By accessing or using Campus
            Guide, you agree to be bound by these Terms of Use and our Privacy Policy.
          </p>
          <p className="text-[#5C5C57]">
            You must be at least 14 years old (or use the platform with parent/guardian consent), provide truthful
            registration details, and keep your account strictly for personal use. You are responsible for all activity
            under your account and may not share, transfer, or sell your login credentials.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold">2. Scope of Services</h2>
          <p className="text-[#5C5C57]">
            JAMB UTME mocks and Tammy AI are available to candidates across Nigeria. UNIPORT Post-UTME CBT mocks,
            faculty PDFs, and fresher clearance guides apply strictly to University of Port Harcourt (UNIPORT)
            applicants and students.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold">3. Fees, Access Codes &amp; Refund Policy</h2>
          <p className="text-[#5C5C57]">
            Paid passes (1 to 4 month JAMB UTME Pro plans, 30-day UNIPORT Post-UTME CBT access, and one-time PDF
            unlocks) are one-time purchases processed via Flutterwave or official access codes, with no automatic
            recurring charges.
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-[#5C5C57]">
            <li>
              <span className="font-semibold text-[#181A19]">All sales are final (no refunds):</span> We do not offer
              refunds under any circumstances for access codes, digital PDFs, or CBT passes once purchased.
            </li>
            <li>
              <span className="font-semibold text-[#181A19]">Referrals:</span> Referral rewards (+30 days per 5 referred
              friends who complete a paid Flutterwave or access-code unlock, scoped separately to JAMB and Post-UTME)
              apply only to genuine accounts. Self-referrals or abusive accounts will be disqualified.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold">4. Acceptable Use &amp; Prohibited Conduct</h2>
          <p className="text-[#5C5C57]">
            Campus Guide is for personal educational use only. You may not:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-[#5C5C57]">
            <li>Scrape, copy, mirror, resell, or redistribute our question banks, solutions, or PDFs.</li>
            <li>Use automated bots, scripts, or crawlers to extract data or manipulate leaderboards.</li>
            <li>Attempt to jailbreak, abuse, or submit offensive/illegal material to Tammy AI (repeated misuse is logged and may result in suspension).</li>
            <li>Impersonate another student, post false hostel/event information, or harass other members.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold">5. Intellectual Property</h2>
          <p className="text-[#5C5C57]">
            All software, branding, curated question banks, step-by-step solutions, and study PDFs on Campus Guide
            remain the proprietary property of Campus Guide and its licensors. Except as expressly permitted for your
            personal study, you may not copy, modify, publish, distribute, or sell any content from the platform.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold">6. Disclaimers &amp; Limitation of Liability</h2>
          <p className="text-[#5C5C57]">
            Campus Guide is provided &quot;AS-IS&quot; without warranties of any kind. Tammy AI explanations are study
            aids and can occasionally contain errors; always verify critical formulas and official JAMB or UNIPORT
            announcements. Campus Guide does not guarantee specific exam scores or university admission.
          </p>
          <p className="text-[#5C5C57]">
            To the maximum extent permitted by law, Campus Guide shall not be liable for indirect, incidental, or
            consequential damages, and our total liability for any claim shall not exceed the amount you paid to Campus
            Guide during your active access period.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold">7. Termination &amp; Governing Law</h2>
          <p className="text-[#5C5C57]">
            We reserve the right to suspend or terminate accounts that violate these Terms without refund of unused
            access. These Terms are governed by the laws of the Federal Republic of Nigeria.
          </p>
          <p className="text-[#5C5C57]">
            Questions? Contact{" "}
            <a href="mailto:talktocampusguide@gmail.com" className="text-[#2F4EA2] underline">
              talktocampusguide@gmail.com
            </a>
            .
          </p>
        </section>
      </article>
    </PublicShell>
  );
}
