import { CallIcon, Location01Icon, Mail01Icon } from "hugeicons-react";
import { SiFacebook, SiTiktok, SiWhatsapp } from "react-icons/si";
import { useAuth } from "../../context/AuthContext";
import { SEO } from "./SEO";
import { BackButton } from "./BackButton";
import { whatsappLink, whatsappMessages } from "../../lib/whatsapp";

export function Contact() {
  const { user } = useAuth();
  const backTarget = user ? "/dashboard" : "/";
  const backLabel = user ? "Back to Dashboard" : "Back to Home";

  return (
    <div className="min-h-screen bg-white">
      <SEO
        title="Contact Us"
        description="Reach the Campus Guide team via email, phone, WhatsApp, Facebook or TikTok. We're here to help you prepare for your UNIPORT Post UTME."
        canonical="https://campusguide.ng/contact"
      />
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="mb-6">
          <BackButton to={backTarget} label={backLabel} />
        </div>
        <div className="text-center mb-12">
          <h1 className="mb-4" style={{ fontSize: '2rem', fontWeight: 600, color: "var(--cg-accent-text)" }}>
            Contact Us
          </h1>
          <p style={{ fontSize: '1.125rem', color: "var(--cg-ink)", opacity: 0.7 }}>
            Get in touch with us through any of these channels
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
          <div className="bg-white rounded-lg p-6 border">
            <div className="flex items-start gap-3">
              <Mail01Icon size={22} color="#2F4EA2" className="mt-0.5 shrink-0" />
              <div>
                <h3 className="mb-2" style={{ fontSize: '1.125rem', fontWeight: 600, color: "var(--cg-ink)" }}>
                  Email
                </h3>
                <a
                  href="mailto:talktocampusguide@gmail.com"
                  className="hover:opacity-70 transition-opacity"
                  style={{ color: "var(--cg-accent-text)" }}
                >
                  talktocampusguide@gmail.com
                </a>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg p-6 border">
            <div className="flex items-start gap-3">
              <CallIcon size={22} color="#2F4EA2" className="mt-0.5 shrink-0" />
              <div>
                <h3 className="mb-2" style={{ fontSize: '1.125rem', fontWeight: 600, color: "var(--cg-ink)" }}>
                  Phone
                </h3>
                <a
                  href="tel:+2348109030024"
                  className="hover:opacity-70 transition-opacity block"
                  style={{ color: "var(--cg-accent-text)" }}
                >
                  +234 810 903 0024
                </a>
                <a
                  href="tel:+2349155856826"
                  className="hover:opacity-70 transition-opacity block text-xs mt-1"
                  style={{ color: "var(--cg-muted)" }}
                >
                  Alt: +234 915 585 6826
                </a>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg p-6 border">
            <div className="flex items-start gap-3">
              <Location01Icon size={22} color="#2F4EA2" className="mt-0.5 shrink-0" />
              <div>
                <h3 className="mb-2" style={{ fontSize: '1.125rem', fontWeight: 600, color: "var(--cg-ink)" }}>
                  Address
                </h3>
                <p style={{ color: "var(--cg-ink)", opacity: 0.7 }}>
                  University of  Port Harcourt, Choba, Rivers State, Nigeria
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg p-6 border">
            <div className="flex items-start gap-3">
              <SiWhatsapp size={22} color="#25D366" className="mt-0.5 shrink-0" />
              <div>
                <h3 className="mb-2" style={{ fontSize: '1.125rem', fontWeight: 600, color: "var(--cg-ink)" }}>
                  WhatsApp
                </h3>
                <a
                  href={whatsappLink(whatsappMessages.generalInquiry())}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:opacity-70 transition-opacity font-medium"
                  style={{ color: '#25D366' }}
                >
                  Chat with us (+234 810 903 0024)
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg p-8 border mb-12">
          <h2 className="mb-8 text-center" style={{ fontSize: '1.5rem', fontWeight: 600, color: "var(--cg-ink)" }}>
            Follow Us on Social Media
          </h2>
          <div className="flex flex-wrap items-center justify-center gap-12 sm:gap-20">
            <a
              href="https://whatsapp.com/channel/0029Vb8O43vJ93webh9WiA2t"
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-col items-center gap-2 hover:opacity-70 transition-opacity"
            >
              <SiWhatsapp size={28} color="#25D366" />
              <span style={{ color: "var(--cg-ink)", fontWeight: 500 }}>WhatsApp Channel</span>
            </a>

            <a
              href="https://www.facebook.com/profile.php?id=61555729226768"
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-col items-center gap-2 hover:opacity-70 transition-opacity"
            >
              <SiFacebook size={28} color="#1877F2" />
              <span style={{ color: "var(--cg-ink)", fontWeight: 500 }}>Facebook</span>
            </a>

            <a
              href="https://www.tiktok.com/@campus.guide?_r=1&_t=ZS-95tEylhdaOT"
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-col items-center gap-2 hover:opacity-70 transition-opacity"
            >
              <SiTiktok size={28} color="#000000" />
              <span style={{ color: "var(--cg-ink)", fontWeight: 500 }}>TikTok</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
