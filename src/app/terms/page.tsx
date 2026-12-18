import type { Metadata } from "next";
import { LegalPage, LegalSection } from "@/components/legal/legal-page";
import { eventConfig } from "@/config/event.config";
import { theme } from "@/config/theme.config";

export const metadata: Metadata = { title: "Terms", alternates: { canonical: "/terms" } };

export default function TermsPage() {
  return (
    <LegalPage title="Terms" intro="A few clear agreements before you join us. Last updated December 2026.">
      <LegalSection title="Registration and payment">
        <p>A seat is reserved only after successful, server-verified payment through Razorpay. Adding your details or starting Checkout does not confirm a booking. Prices and event facts shown at Checkout are the ones that apply to your order.</p>
      </LegalSection>
      <LegalSection title="Age and guardians">
        <p>UNFOLD is for ages {eventConfig.ageRange.min}–{eventConfig.ageRange.max}. Participants under 18 must provide accurate guardian details and explicit guardian consent. We may refuse entry if eligibility or consent cannot be verified.</p>
      </LegalSection>
      <LegalSection title="Holds, changes and refunds">
        <p>Checkout holds are temporary and may expire. If a hold expires, submit again before paying. Duplicate registrations are not permitted. For cancellations, payment discrepancies or refund requests, contact us with your booking ID; applicable law and Razorpay’s processes govern refunds.</p>
      </LegalSection>
      <LegalSection title="Respect the space">
        <p>Bring curiosity and treat every participant with respect. Harassment, discrimination or unsafe behaviour may result in removal without a refund. Event details may change; registered participants will be notified using their registration email.</p>
        <p><a className="font-bold text-ink underline underline-offset-4" href={`mailto:${theme.contact.email}`}>{theme.contact.email}</a></p>
      </LegalSection>
    </LegalPage>
  );
}
