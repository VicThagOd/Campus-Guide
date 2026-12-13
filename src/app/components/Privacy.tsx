import { SEO } from "./SEO";
import { PublicShell } from "./PublicShell";

export function Privacy() {
  return (
    <PublicShell>
      <SEO
        title="Privacy Policy | Campus Guide"
        description="How Campus Guide collects, uses, secures, and deletes your personal data under Nigeria's NDPA 2023."
        canonical="https://campusguide.ng/privacy"
      />

      <div className="border-b border-[#E6E4DC] bg-[#FAF9F5]">
        <div className="mx-auto max-w-3xl px-5 py-12 md:py-16">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-[#181A19]">
            Privacy Policy
          </h1>
          <p className="mt-2 text-sm text-[#5C5C57]">Effective: December 2026</p>
        </div>
      </div>

      <article className="mx-auto max-w-3xl px-5 py-12 space-y-8 text-sm sm:text-[15px] text-[#181A19] leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-lg font-bold">1. Overview</h2>
          <p className="text-[#5C5C57]">
            Campus Guide (&quot;campusguide.ng&quot;) respects your privacy and handles personal data in accordance with
            the Nigeria Data Protection Act (NDPA) 2023. This policy explains what information we collect, why we
            collect it, and how you can manage or delete it.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold">2. Information We Collect</h2>
          <ul className="list-disc pl-5 space-y-1.5 text-[#5C5C57]">
            <li>
              <span className="font-semibold text-[#181A19]">Account &amp; profile details:</span> Name, username, email
              address, role (aspirant or student), target course, and UTME subject combination.
            </li>
            <li>
              <span className="font-semibold text-[#181A19]">Study &amp; AI tutor activity:</span> Practice exam scores,
              topic analytics, leaderboard rankings, question error reports, and text or photos you submit to Tammy AI.
            </li>
            <li>
              <span className="font-semibold text-[#181A19]">Payments &amp; referrals:</span> Transaction confirmation
              references from Flutterwave (we never store your card or bank PINs), redeemed access codes, and referral
              attribution.
            </li>
            <li>
              <span className="font-semibold text-[#181A19]">Usage &amp; notifications:</span> Basic usage metrics to
              keep the platform reliable, plus optional push notifications if you opt in.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold">3. How We Use &amp; Share Information</h2>
          <p className="text-[#5C5C57]">
            We use your data strictly to authenticate your account, run timed mocks, track weak topics, generate Tammy
            AI study explanations, confirm payments, credit referral rewards, and prevent abuse.
          </p>
          <p className="text-[#5C5C57]">
            We do not sell your personal information or serve third-party ad cookies. We only share data with essential
            hosting, payment, and AI service partners needed to operate the platform, or when required by Nigerian law.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold">4. Security</h2>
          <p className="text-[#5C5C57]">
            Your account is protected with encrypted connections, encrypted storage, hashed passwords, and strict access
            controls. While no online system can guarantee 100% security, we restrict data access strictly to what is
            needed to operate Campus Guide.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold">5. Your Rights &amp; Account Deletion</h2>
          <p className="text-[#5C5C57]">
            Under NDPA 2023, you may request access to your data, correct inaccurate profile details, opt out of
            optional emails/push alerts, or request permanent deletion of your account and associated records at any
            time by emailing{" "}
            <a href="mailto:talktocampusguide@gmail.com" className="text-[#2F4EA2] underline">
              talktocampusguide@gmail.com
            </a>
            .
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold">6. Changes &amp; Contact</h2>
          <p className="text-[#5C5C57]">
            Updates to this Privacy Policy will be posted on this page with a revised effective date. For privacy
            questions, email{" "}
            <a href="mailto:talktocampusguide@gmail.com" className="text-[#2F4EA2] underline">
              talktocampusguide@gmail.com
            </a>{" "}
            or message us on WhatsApp at +234 810 903 0024.
          </p>
        </section>
      </article>
    </PublicShell>
  );
}
