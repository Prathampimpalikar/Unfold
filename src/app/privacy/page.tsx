import type { Metadata } from "next";
import { LegalPage, LegalSection } from "@/components/legal/legal-page";
import { theme } from "@/config/theme.config";

export const metadata: Metadata = { title: "Privacy Policy", alternates: { canonical: "/privacy" } };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" intro="The short version: we collect only what your UNFOLD registration needs, and we never sell it. Last updated December 2026.">
      <LegalSection title="What we collect">
        <p>Your name, email, phone, date of birth, occupation/interest and payment reference. If you are under 18, we also collect your guardian’s name, phone and consent. Payment card details go directly to Razorpay; UNFOLD does not store them.</p>
      </LegalSection>
      <LegalSection title="Why we use it">
        <p>To manage seat inventory, verify payment, prevent duplicate registrations, confirm your booking, send event updates and maintain our registration sheet. Age and guardian details help us keep the experience safe and appropriate.</p>
      </LegalSection>
      <LegalSection title="Service providers">
        <p>We use Razorpay for payments, our database host for reservations, Google Sheets for organizer records and Resend for confirmation email. Each provider processes data only to deliver its service to us.</p>
      </LegalSection>
      <LegalSection title="Retention and your choices">
        <p>We keep registration records only as long as needed for the event, safety, accounting and legal obligations. You may request access, correction or deletion by contacting us; some transaction records may need to be retained.</p>
        <p><a className="font-bold text-ink underline underline-offset-4" href={`mailto:${theme.contact.email}`}>{theme.contact.email}</a></p>
      </LegalSection>
    </LegalPage>
  );
}
