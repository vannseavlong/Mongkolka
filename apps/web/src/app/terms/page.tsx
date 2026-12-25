import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, LegalSection } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: "Terms of Use | Mongkolka",
  description: "The rules for using Mongkolka's planning tools, wedding websites and vendor marketplace.",
};

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Use"
      updated="26 December 2026"
      intro="These terms apply when you use Mongkolka as a couple, a guest or a vendor. By using it, you agree to them."
    >
      <LegalSection title="Your account">
        <p>Give correct information and keep your password safe. We review new couple and vendor accounts before they open, and may decline one.</p>
      </LegalSection>

      <LegalSection title="What is free and what is paid">
        <p>
          The planning tools and the standard wedding website are free. A custom design or your own domain costs extra. We send a quote first, and you pay only if you accept it. See <Link href="/pricing">pricing</Link>.
        </p>
      </LegalSection>

      <LegalSection title="Your content">
        <ul>
          <li>Your text, photos and guest list stay yours. You allow us to store and show them only to run Mongkolka for you.</li>
          <li>Upload only what you have the right to share, and add guests&apos; details only for your wedding.</li>
          <li>Couples decide which guest photos and wishes appear on their website.</li>
          <li>Photos are saved in the couple&apos;s own Google Drive. If the couple disconnects it, deletes the files or runs out of space there, photos stop showing or new ones cannot be added.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Not allowed">
        <p>Do not use Mongkolka for anything illegal, hateful, sexual or misleading, to send spam, to copy other people&apos;s data, or to break or overload the service. We may remove such content or close the account.</p>
      </LegalSection>

      <LegalSection title="Vendors">
        <p>Vendors are responsible for their listings and services. Any agreement between a couple and a vendor is between the two of them; Mongkolka is not part of it.</p>
      </LegalSection>

      <LegalSection title="The service">
        <p>We work to keep Mongkolka available, but it is provided as it is and may sometimes be slow or unavailable. Keep your own copy of anything important, such as your guest list. As far as the law allows, we are not responsible for indirect losses from using the service.</p>
      </LegalSection>

      <LegalSection title="Ending and changes">
        <p>
          You can stop using Mongkolka at any time and ask us to delete your account through the <Link href="/contact">contact form</Link>. If we change these terms, we will update this page and its date. Our <Link href="/privacy">Privacy Policy</Link> explains how we handle your information.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
