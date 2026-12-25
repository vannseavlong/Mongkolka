import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, LegalSection } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: "Privacy Policy | Mongkolka",
  description: "What Mongkolka collects, how it uses Google Drive, who can see it and how to have it deleted.",
};

// Google checks this page against what the app does. Change it together with DRIVE_SCOPES
// (apps/api/src/modules/couple-drive/couple-drive.core.ts) and with any new kind of personal data.
export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated="26 December 2026"
      intro="Mongkolka is a wedding planning service for couples in Cambodia, their guests and local wedding vendors. This page explains what information we handle and why."
    >
      <LegalSection title="Information we handle">
        <ul>
          <li><strong>Your account:</strong> your email address, and your password in a protected (hashed) form if you do not sign in with Google.</li>
          <li><strong>Your wedding (couples):</strong> what you enter, such as names, dates, places, your story, budget, checklist, and your guest list with contact details, replies and gifts.</li>
          <li><strong>Guests:</strong> the reply, wish, gift note, name and photos you choose to send on a couple&apos;s website.</li>
          <li><strong>Vendors:</strong> your business details, services and portfolio.</li>
          <li><strong>Messages to us:</strong> your name, email address and message when you use our contact form.</li>
          <li><strong>Technical information:</strong> your internet (IP) address, to limit misuse, and error logs. We do not use advertising or analytics trackers.</li>
        </ul>
        <p>We keep a sign-in token, or a random guest code, in your browser&apos;s storage so that the site remembers you.</p>
      </LegalSection>

      <LegalSection id="google" title="How we use your Google account">
        <p><strong>Signing in with Google.</strong> Google shares your basic profile (name, email address and picture) with us. We use your email address to find or create your account.</p>
        <p><strong>Google Drive, for couples who connect it.</strong> Connecting Drive is your choice, and it is needed before you or your guests can add photos. Google asks you to allow us to:</p>
        <ul>
          <li><strong>Create and manage the files Mongkolka makes.</strong> We save the photos you and your guests upload in a “Mongkolka” folder in your own Drive, show them on your website, and delete them when you delete them in Mongkolka.</li>
          <li><strong>View the files in your Drive.</strong> We ask for this only so that photos you saved through an earlier version of Mongkolka keep showing. We do not browse, use or copy your other files.</li>
        </ul>
        <p>We store the email address of the connected Google account and an encrypted key that lets our server open your photos. When someone visits your website, our server uses that key to fetch the photo and show it. Visitors never receive the key and do not need a Google account.</p>
        <p>We do not sell Google user data, use it for advertising, or use it to develop, improve or train AI or machine learning models. Our staff do not look at files in your Drive, except photos in your Mongkolka library when you ask us for help, when it is needed for security, or when the law requires it.</p>
        <p>
          Mongkolka&apos;s use and transfer of information received from Google APIs follows the{" "}
          <a href="https://developers.google.com/terms/api-services-user-data-policy">Google API Services User Data Policy</a>, including the Limited Use requirements.
        </p>
        <p>
          <strong>Stopping access.</strong> Choose Disconnect on the Storage page of the couple portal, or remove Mongkolka in your{" "}
          <a href="https://myaccount.google.com/connections">Google Account connections</a>. When you disconnect in Mongkolka we delete the key. Your photos stay in your Drive, but they stop showing on your website.
        </p>
      </LegalSection>

      <LegalSection title="Who can see your information">
        <ul>
          <li><strong>Visitors to a wedding website</strong> can see what the couple publishes there, including photos and approved wishes. Anyone with the link can open it.</li>
          <li><strong>The couple</strong> and the people they invite to plan with them can see their guest list, replies and photos.</li>
          <li><strong>Our team</strong> runs the service and can access stored information when needed to do so. We edit a couple&apos;s website only after they ask for help, for up to 7 days, and they can end it at any time.</li>
          <li><strong>Companies that run our systems:</strong> Google (sign-in, Drive, database and website hosting) and Render (server hosting). They process information for us, and it may be stored outside Cambodia.</li>
        </ul>
        <p>Some wedding websites include a video or a map from another company, such as YouTube or Google Maps. That company&apos;s own privacy policy applies to it. We do not sell personal information.</p>
      </LegalSection>

      <LegalSection title="Keeping and deleting information">
        <p>
          We keep your information while your account is open. You can change or delete most of it yourself in the portal. To have your account and its information deleted, or to ask for a copy, write to us through the{" "}
          <Link href="/contact">contact form</Link> from the email address of your account. Guests can ask the couple, or us, to remove a photo or wish.
        </p>
      </LegalSection>

      <LegalSection title="Security">
        <p>Connections to Mongkolka are encrypted, passwords are hashed and Google Drive keys are stored encrypted. No online service can promise perfect security.</p>
      </LegalSection>

      <LegalSection title="Changes and questions">
        <p>
          If we change how we use your information, we will update this page and its date, and tell you in the portal or by email before an important change to how we use Google data. For any question, use the <Link href="/contact">contact form</Link>.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
