import { createFileRoute, Link } from "@tanstack/react-router";

import { ConfirmationNote, LegalPage, LegalSection } from "@/components/site/LegalPage";
import { POLICY_LAST_UPDATED, POLICY_VERSIONS } from "@/lib/policies";
import { BUSINESS } from "@/lib/site";

const PRIVACY_EMAIL = "hello.iauramobile@gmail.com";

const SECTIONS = [
  { id: "who-we-are", title: "Who we are" },
  { id: "scope", title: "Scope" },
  { id: "data-we-collect", title: "Data we collect" },
  { id: "how-we-use", title: "How we use data" },
  { id: "legal-bases", title: "Legal bases" },
  { id: "sharing", title: "Sharing and providers" },
  { id: "transfers", title: "International transfers" },
  { id: "retention", title: "Retention and deletion" },
  { id: "security", title: "Security" },
  { id: "your-rights", title: "Your rights" },
  { id: "deletion", title: "Account deletion" },
  { id: "children", title: "Children" },
  { id: "storage", title: "Cookies and local storage" },
  { id: "changes", title: "Changes" },
  { id: "complaints", title: "Complaints" },
];

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — iAURA Mobile" },
      {
        name: "description",
        content:
          "How iAURA Mobile collects, uses, stores and shares personal information for orders, repairs, trade-ins, photos and AI chat.",
      },
      { property: "og:title", content: "Privacy Policy — iAURA Mobile" },
      {
        property: "og:description",
        content:
          "Privacy information for iAURA Mobile customers in Sunyani, Ghana, including data categories, providers and your rights.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      description="This policy explains what information iAURA Mobile collects through this website, why we collect it, who processes it, and the choices available to you."
      lastUpdated={POLICY_LAST_UPDATED}
      version={POLICY_VERSIONS.privacy}
      sections={SECTIONS}
      otherPage={{ to: "/terms", label: "Read our Terms & Conditions" }}
    >
      <LegalSection id="who-we-are" title="1. Who we are">
        <p>
          This website is operated by the business trading as <strong>{BUSINESS.name}</strong> in{" "}
          {BUSINESS.city}, {BUSINESS.country}. For privacy questions, requests or complaints,
          contact{" "}
          <a href={`mailto:${PRIVACY_EMAIL}`} className="break-all">
            {PRIVACY_EMAIL}
          </a>
          .
        </p>
        <p>
          The data controller is the business operating this website. The registered legal entity
          name, registration details and registered business address must be confirmed before this
          policy is finalised.
        </p>
        <ConfirmationNote>
          Confirm the registered legal entity, registration number (if any), registered address, and
          whether a separate privacy officer or representative must be named.
        </ConfirmationNote>
      </LegalSection>

      <LegalSection id="scope" title="2. Scope">
        <p>
          This policy applies to personal information collected through the iAURA Mobile website,
          including account registration, orders, repairs, trade-in and sell requests, contact
          messages, wishlists and the AI assistant. It does not apply to third-party websites or
          services that we do not control, including WhatsApp and Google services.
        </p>
        <p>
          Our <Link to="/terms">Terms &amp; Conditions</Link> explain the rules for orders, repairs,
          pre-orders, deposits, trade-ins and other services.
        </p>
      </LegalSection>

      <LegalSection id="data-we-collect" title="3. Data we collect">
        <h3>Account information</h3>
        <p>
          When you create an account, we collect your full name, phone number and email address.
          Authentication is provided by Supabase. Passwords are handled by Supabase Auth and are not
          stored by our application code. Your account profile may contain your name, email, phone
          number and related profile fields.
        </p>
        <p>
          When you accept our Privacy Policy and Terms, we record the policy type, policy version,
          server timestamp, and the associated account or order. We use this record to evidence the
          version you accepted and to apply any later changes correctly.
        </p>

        <h3>Orders and delivery</h3>
        <p>
          When you place an order, we collect your contact name, phone number, delivery or pickup
          details, region, city or town, area, street address, landmark, delivery instructions,
          order notes, ordered items, quantities, prices, delivery fee, total, payment method,
          payment status and order status. We also record when you report a Mobile Money payment.
        </p>
        <p>
          We do not collect card numbers or Mobile Money PINs through this website. Mobile Money
          payments are checked manually using the business recipient numbers shown at checkout.
        </p>

        <h3>Repair, trade-in and sell requests</h3>
        <p>
          We collect the name, phone number and optional email address you provide, together with
          device details such as brand, model, storage, condition, faults or repair issue,
          accessories, description, preferred date, asking price where applicable, any photos you
          upload, a tracking code, request status and internal staff notes.
        </p>

        <h3>Customer photos</h3>
        <p>
          Photos are uploaded to Supabase Storage in the <strong>request-attachments</strong>{" "}
          bucket. The current configuration makes that bucket public and allows uploads without an
          account. Files can therefore be retrieved by anyone who has the file URL. We do not
          publish a customer photo gallery on the website, but public storage is not a
          confidentiality control.
        </p>
        <p>
          Please do not upload identity documents, payment records, passwords, or other sensitive
          information. Upload only photos that are needed to describe the device or repair.
        </p>
        <ConfirmationNote>
          Confirm whether the request-attachments bucket will be made private before launch, how
          existing files will be migrated, and who is responsible for deleting orphaned uploads.
        </ConfirmationNote>

        <h3>Contact messages and AI chat</h3>
        <p>
          When you use the contact form, we collect your name, phone number and message. If you use
          the AI assistant, the text you enter is sent through our Supabase edge function to the
          Google Gemini API so that a reply can be generated. Chat messages are held in the chat
          window for the current session and are not saved by our application database in this
          implementation. Do not enter sensitive personal information in the chat.
        </p>

        <h3>Wishlist and local storage</h3>
        <p>
          If you sign in and save items, we store the link between your account and the products you
          have saved. Your browser may also store your cart and authentication session in local
          storage. Staff accounts may have local settings stored in the browser.
        </p>

        <h3>Technical information</h3>
        <p>
          Our hosting, database and content providers may process technical information such as IP
          address, browser or device information, requested pages and timestamps as part of normal
          request handling, security and troubleshooting. The website does not currently include a
          production analytics, advertising or error-monitoring SDK.
        </p>
      </LegalSection>

      <LegalSection id="how-we-use" title="4. How we use data">
        <ul>
          <li>Create, authenticate and manage customer accounts.</li>
          <li>Process orders, pickup, delivery and payment verification.</li>
          <li>Respond to repair, trade-in, sell and contact requests.</li>
          <li>Arrange inspections, assessments, repairs and follow-up contact.</li>
          <li>Operate wishlists and keep your cart available on your device.</li>
          <li>Provide the AI assistant and respond to your questions.</li>
          <li>Protect the website, prevent fraud or abuse, and troubleshoot faults.</li>
          <li>Record and evidence acceptance of the current Privacy Policy and Terms.</li>
          <li>Meet legal, accounting, tax and dispute-resolution obligations.</li>
        </ul>
        <p>
          We do not sell personal information. The website does not currently use advertising
          trackers or a marketing newsletter signup.
        </p>
      </LegalSection>

      <LegalSection id="legal-bases" title="5. Legal bases">
        <p>
          Where Ghanaian data protection law applies, we rely on one or more of the following: your
          consent; performance of a contract with you; compliance with a legal obligation;
          protection of vital interests; or legitimate interests that do not override your rights.
          The legal basis for each processing activity should be confirmed in the final policy.
        </p>
        <ConfirmationNote>
          Have a Ghanaian lawyer confirm the legal-basis wording and any consent records required
          for account creation, photos, AI chat and optional communications.
        </ConfirmationNote>
      </LegalSection>

      <LegalSection id="sharing" title="6. Sharing and providers">
        <p>
          We share information only as needed to operate the website and provide the services you
          request. The current verified providers are:
        </p>
        <ul>
          <li>
            <strong>Supabase</strong> — authentication, database, file storage and edge functions.
          </li>
          <li>
            <strong>Google Gemini</strong> — processing the text you submit to the AI assistant.
            Google receives the message content through the Gemini API.
          </li>
          <li>
            <strong>Google Fonts</strong> — font delivery. Your browser requests fonts from Google,
            which may receive your IP address and device information.
          </li>
          <li>
            <strong>WhatsApp / Meta</strong> — if you choose a WhatsApp link, WhatsApp opens with a
            prepared message. We do not send that message until you choose to send it in WhatsApp.
          </li>
          <li>
            <strong>Cloudflare</strong> — website hosting and edge delivery. Request logs may
            include IP address, requested pages and timestamps.
          </li>
          <li>
            <strong>Unsplash</strong> — some sample or placeholder images may load from Unsplash,
            which may receive your IP address and device information.
          </li>
          <li>
            <strong>Lovable</strong> — editor preview telemetry may process error details and route
            paths when the app is used inside the Lovable editor or preview. It is not used as
            production analytics.
          </li>
        </ul>
        <p>
          We may also disclose information where required by law, to protect rights or safety, or as
          part of a business transfer. We do not use a card payment processor, Firebase, advertising
          network, or production error-monitoring service in the current codebase.
        </p>
        <ConfirmationNote>
          Confirm the production hosting provider, whether Lovable telemetry is active in the
          published app, and whether any additional processors will be added before launch.
        </ConfirmationNote>
      </LegalSection>

      <LegalSection id="transfers" title="7. International transfers">
        <p>
          Some providers may process personal information outside Ghana. The specific hosting
          regions and transfer safeguards for Supabase, Google, Cloudflare and Unsplash have not
          been confirmed in the repository. We will use appropriate safeguards where required by
          applicable law.
        </p>
        <ConfirmationNote>
          Confirm the storage regions and international transfer mechanism for each provider, and
          update this section with the verified details.
        </ConfirmationNote>
      </LegalSection>

      <LegalSection id="retention" title="8. Retention and deletion">
        <p>
          We keep personal information only for as long as needed for the purposes described in this
          policy, including providing services, resolving disputes, preventing abuse and meeting
          legal or accounting requirements. Specific retention periods are not yet fixed in the
          codebase or a published policy.
        </p>
        <ul>
          <li>
            Account information is kept while your account is active and while needed to handle
            deletion or legal obligations.
          </li>
          <li>
            Order and request records are kept as long as needed to provide the service, handle
            disputes and meet legal or accounting requirements.
          </li>
          <li>
            Contact messages are kept as long as needed to handle the enquiry and related follow-up.
          </li>
          <li>
            AI chat messages are not saved in our application database in this implementation.
          </li>
          <li>
            Uploaded photos are kept with the related request. Removing a photo from the form does
            not necessarily delete the uploaded object, and an abandoned form may leave an orphaned
            upload in storage.
          </li>
          <li>Browser local storage remains until you clear it or the application replaces it.</li>
        </ul>
        <p>
          To request deletion, see the account deletion section below. We may need to verify your
          identity before acting on a request.
        </p>
        <ConfirmationNote>
          Approve specific retention periods for accounts, orders, repairs, trade-ins, contact
          messages and photos, and confirm the clean-up process for orphaned storage objects.
        </ConfirmationNote>
      </LegalSection>

      <LegalSection id="security" title="9. Security">
        <p>
          We use Supabase authentication, row-level security on core tables, HTTPS, and security
          headers on the website. No method of transmission or storage is completely secure, and we
          cannot guarantee absolute security.
        </p>
        <p>
          The current public request-photo bucket is a material limitation. Do not upload sensitive
          images until that configuration is changed and confirmed.
        </p>
      </LegalSection>

      <LegalSection id="your-rights" title="10. Your rights">
        <p>
          Depending on applicable law, you may have the right to access, correct, delete, restrict
          or object to the processing of your personal information, to request portability, and to
          withdraw consent where processing is based on consent. These rights are not absolute and
          may be limited by legal obligations.
        </p>
        <p>
          To exercise a right, email{" "}
          <a href={`mailto:${PRIVACY_EMAIL}?subject=Privacy%20request`} className="break-all">
            {PRIVACY_EMAIL}
          </a>{" "}
          with the subject “Privacy request”. Tell us what you want and which account, order, repair
          or request it concerns. We may ask for information to verify your identity before acting.
        </p>
        <ConfirmationNote>
          Confirm the internal request-handling process, response timeline, identity-verification
          method, and any records that must be kept after a deletion request.
        </ConfirmationNote>
      </LegalSection>

      <LegalSection id="deletion" title="11. Account deletion and privacy requests">
        <p>
          You can delete your account in the app. Sign in, open your{" "}
          <Link to="/dashboard">account dashboard</Link>, select <strong>Delete Account</strong> in
          the “Danger Zone”, verify your password, and type <strong>DELETE</strong> to confirm. The
          account is permanently deleted and you will be signed out.
        </p>
        <p>
          If you cannot sign in or no longer have access to your account, you can request deletion
          through our public <Link to="/account-deletion">account deletion page</Link>. You can also
          email{" "}
          <a
            href={`mailto:${PRIVACY_EMAIL}?subject=Account%20deletion%20request`}
            className="break-all"
          >
            {PRIVACY_EMAIL}
          </a>{" "}
          from the email address associated with your account, using the subject “Account deletion
          request”. That page explains what information to include and how we verify requests.
        </p>
        <p>
          We will delete or anonymise account and profile information and associated content that we
          are not required to keep. Some order, payment, repair, trade-in or accounting records may
          be retained where required by law or for dispute resolution. Photos and other uploaded
          files may require a separate deletion step.
        </p>
        <ConfirmationNote>
          Confirm the exact deletion scope, how orders and financial records will be retained, how
          storage objects will be deleted, and the response target for deletion requests.
        </ConfirmationNote>
      </LegalSection>

      <LegalSection id="children" title="12. Children">
        <p>
          The website is intended for general customers and is not directed at children. We do not
          knowingly collect personal information from children. If you believe a child has provided
          personal information, contact us so that we can review and remove it.
        </p>
        <ConfirmationNote>
          Confirm the minimum age for account creation, whether parental or guardian consent is
          required, and whether any child-safety statement must be added for the app stores.
        </ConfirmationNote>
      </LegalSection>

      <LegalSection id="storage" title="13. Cookies and local storage">
        <p>
          The website does not currently set advertising cookies. We use browser local storage for
          the cart, the Supabase authentication session, and staff-side settings. Google Fonts and
          Unsplash may receive network requests when their resources load.
        </p>
        <p>
          If analytics, advertising, or non-essential cookies are added later, this policy and any
          required consent controls must be updated before those features are enabled.
        </p>
      </LegalSection>

      <LegalSection id="changes" title="14. Changes to this policy">
        <p>
          We may update this policy as the website or the law changes. The updated version will be
          posted on this page with a new version identifier and “Last updated” date. Where required,
          we will provide additional notice and request acceptance of the updated version.
        </p>
      </LegalSection>

      <LegalSection id="complaints" title="15. Complaints">
        <p>
          Please contact us first so that we can try to resolve your concern. You may also complain
          to the Data Protection Commission of Ghana or another competent supervisory authority.
          Contact details for the Commission should be confirmed before publication.
        </p>
        <ConfirmationNote>
          Confirm the current complaint contact details and any internal escalation route to include
          here.
        </ConfirmationNote>
      </LegalSection>
    </LegalPage>
  );
}
