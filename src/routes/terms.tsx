import { createFileRoute, Link } from "@tanstack/react-router";

import { ConfirmationNote, LegalPage, LegalSection } from "@/components/site/LegalPage";
import { POLICY_LAST_UPDATED, POLICY_VERSIONS } from "@/lib/policies";
import { BUSINESS } from "@/lib/site";

const LEGAL_EMAIL = "hello.iauramobile@gmail.com";

const SECTIONS = [
  { id: "who-we-are", title: "Who we are" },
  { id: "acceptance", title: "Acceptance" },
  { id: "accounts", title: "Accounts" },
  { id: "orders", title: "Orders" },
  { id: "pricing", title: "Pricing" },
  { id: "payment", title: "Payment" },
  { id: "delivery", title: "Delivery and pickup" },
  { id: "pre-orders", title: "Pre-orders and deposits" },
  { id: "returns", title: "Returns and refunds" },
  { id: "repairs", title: "Repairs and warranties" },
  { id: "trade-ins", title: "Trade-ins and sell-to-us" },
  { id: "responsibilities", title: "Your responsibilities" },
  { id: "intellectual-property", title: "Intellectual property" },
  { id: "third-party", title: "Third-party services" },
  { id: "liability", title: "Liability" },
  { id: "law", title: "Governing law" },
  { id: "changes", title: "Changes" },
  { id: "contact", title: "Contact" },
];

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms & Conditions — iAURA Mobile" },
      {
        name: "description",
        content:
          "Terms for iAURA Mobile orders, delivery, Mobile Money payment, pre-orders, repairs, warranties, trade-ins and website use.",
      },
      { property: "og:title", content: "Terms & Conditions — iAURA Mobile" },
      {
        property: "og:description",
        content:
          "The rules that apply to iAURA Mobile orders, repairs, pre-orders, trade-ins and website use in Sunyani, Ghana.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <LegalPage
      title="Terms & Conditions"
      description="These Terms govern your use of the iAURA Mobile website and the orders, repairs, pre-orders, trade-ins and related services offered through it."
      lastUpdated={POLICY_LAST_UPDATED}
      version={POLICY_VERSIONS.terms}
      sections={SECTIONS}
      otherPage={{ to: "/privacy", label: "Read our Privacy Policy" }}
    >
      <LegalSection id="who-we-are" title="1. Who we are">
        <p>
          This website is operated by the business trading as <strong>{BUSINESS.name}</strong> in{" "}
          {BUSINESS.city}, {BUSINESS.country}. Legal enquiries may be sent to{" "}
          <a href={`mailto:${LEGAL_EMAIL}`} className="break-all">
            {LEGAL_EMAIL}
          </a>
          .
        </p>
        <p>
          The registered legal entity name, registration details, registered address and any
          consumer-facing business details must be confirmed before these Terms are finalised.
        </p>
        <ConfirmationNote>
          Confirm the registered legal entity, registration number (if any), registered address,
          trading name, and the person authorised to handle legal correspondence.
        </ConfirmationNote>
      </LegalSection>

      <LegalSection id="acceptance" title="2. Acceptance and scope">
        <p>
          These Terms apply when you use this website, create an account, place an order, submit a
          repair or trade-in request, sell a device to us, or contact us through the website. If you
          do not agree with these Terms, do not use the website or place an order.
        </p>
        <p>
          Our <Link to="/privacy">Privacy Policy</Link> explains how we handle personal information.
          The account and checkout forms require you to tick an acceptance box before continuing.
          When you accept, we record the policy type, policy version, server timestamp and the
          associated account or order so that we can evidence the version you accepted.
        </p>
        <ConfirmationNote>
          Confirm whether this clickwrap wording and the recorded fields are sufficient evidence of
          acceptance before launch.
        </ConfirmationNote>
      </LegalSection>

      <LegalSection id="accounts" title="3. Accounts">
        <p>
          You must provide accurate account information and keep it up to date. You are responsible
          for activity carried out through your account and for keeping your password secure. Tell
          us promptly if you believe your account has been accessed without your permission.
        </p>
        <p>
          We may suspend or restrict an account where needed to protect the website, other
          customers, or the business, or where required by law.
        </p>
        <ConfirmationNote>
          Confirm the minimum age for account creation, whether guardian consent is required, and
          the grounds and process for account suspension or closure.
        </ConfirmationNote>
      </LegalSection>

      <LegalSection id="orders" title="4. Orders">
        <p>
          The website allows you to select products, choose pickup or delivery, and place an order.
          An order is not accepted merely because the website displays a confirmation page. The
          point at which an order becomes binding must be confirmed in the final Terms.
        </p>
        <p>
          We may decline or cancel an order if the item is unavailable, the price or description
          contains a material error, the order appears fraudulent, or we cannot fulfil the delivery.
          If we cancel an order after payment, any refund will follow the confirmed refund process
          and applicable law.
        </p>
        <ConfirmationNote>
          Confirm the order-acceptance trigger, the cancellation window, and the process for
          cancelling or amending an order.
        </ConfirmationNote>
      </LegalSection>

      <LegalSection id="pricing" title="5. Pricing and availability">
        <p>
          Prices are shown in Ghanaian cedis (GH₵). Product availability and prices can change. The
          checkout page states that final prices are confirmed from current stock when the order is
          placed. Delivery fees are added to the product subtotal.
        </p>
        <p>
          If a price or product description is materially wrong, we may correct it before accepting
          the order. If you have already paid, we will contact you to confirm whether you want to
          continue at the corrected price or receive a refund under the confirmed refund process.
        </p>
      </LegalSection>

      <LegalSection id="payment" title="6. Payment">
        <p>
          The website currently supports manual Mobile Money payment and, where offered, payment on
          delivery. Mobile Money is paid to the business recipient numbers shown at checkout. Your
          order remains unpaid until iAURA Mobile verifies the transfer.
        </p>
        <p>
          We do not collect card numbers or Mobile Money PINs through this website. Do not send your
          PIN, password, or one-time authentication code to anyone. Report a payment through the
          order page when instructed, and contact us if the payment status does not update.
        </p>
        <ConfirmationNote>
          Confirm the accepted payment methods, the payment-verification timeline, who may verify a
          payment, and what evidence a customer must provide if a Mobile Money payment is disputed.
        </ConfirmationNote>
      </LegalSection>

      <LegalSection id="delivery" title="7. Delivery and pickup">
        <p>
          The website currently offers store pickup, Sunyani delivery, Accra delivery and nationwide dispatch.
          Current website rates are:
        </p>
        <ul>
          <li>Store pickup — free.</li>
          <li>Sunyani delivery — GH₵20, free on orders from GH₵350.</li>
          <li>Accra delivery — GH₵20, free on orders from GH₵350.</li>
          <li>Nationwide dispatch — the fee is calculated and confirmed with you after you order.</li>
        </ul>
        <p>
          Delivery estimates shown on the website are not a guarantee. Risk and responsibility for
          an order pass according to the confirmed delivery terms and applicable law.
        </p>
        <ConfirmationNote>
          Confirm delivery areas, delivery timelines, courier arrangements, risk transfer, failed
          delivery handling, and whether delivery fees or thresholds may change.
        </ConfirmationNote>
      </LegalSection>

      <LegalSection id="pre-orders" title="8. Pre-orders and deposits">
        <p>
          Pre-order prices on the website are estimates that include shipping, duties and delivery
          to Sunyani where stated. Global prices can change before purchase, so the final landed
          price and deposit are confirmed with you on WhatsApp before sourcing begins.
        </p>
        <p>
          The website currently indicates a 30% deposit, rounded to the nearest GH₵50, after
          availability is confirmed. The published note states that the deposit is refundable if we
          cannot fulfil the order.
        </p>
        <p>
          Pre-orders are arranged through WhatsApp rather than an online payment flow. Other
          cancellation, delay and refund terms must be confirmed before launch.
        </p>
        <ConfirmationNote>
          Confirm the deposit percentage, rounding rule, refund method and timeline, what happens if
          the customer cancels, and what happens if the supplier or import is delayed.
        </ConfirmationNote>
      </LegalSection>

      <LegalSection id="returns" title="9. Returns, refunds and cancellations">
        <p>
          The website does not currently publish a complete returns, refunds or cancellation policy.
          Until a policy is confirmed, contact us before returning an item or cancelling an order so
          that we can review the specific circumstances.
        </p>
        <p>
          Nothing in these Terms creates a refund promise beyond what is required by applicable law
          or confirmed in writing by iAURA Mobile. Mandatory consumer rights are not excluded.
        </p>
        <ConfirmationNote>
          Publish a returns and refunds policy covering change-of-mind returns, faulty goods,
          delivery damage, wrong items, return windows, condition requirements, inspection, refund
          methods and timelines, and any exclusions.
        </ConfirmationNote>
      </LegalSection>

      <LegalSection id="repairs" title="10. Repairs and warranties">
        <p>
          Repair requests are submitted through the website or WhatsApp. We assess the device and
          explain the proposed work and cost before repair work begins. Nothing is repaired until
          you approve. No payment is taken online for a repair request.
        </p>
        <p>
          Please back up your device and remove or protect sensitive data before handing it in. The
          business's responsibility for data loss, device condition, parts, repair duration and
          warranty coverage must be confirmed in the final Terms.
        </p>
        <p>
          The website refers to a repair warranty, but no warranty duration, coverage or exclusion
          terms are currently published. Do not rely on a specific warranty period until it is
          confirmed in writing.
        </p>
        <ConfirmationNote>
          Confirm the repair warranty duration, what is covered, what is excluded, how repeat faults
          are handled, the data-loss position, and whether a written repair authorisation is used.
        </ConfirmationNote>
      </LegalSection>

      <LegalSection id="trade-ins" title="11. Trade-ins and sell-to-us">
        <p>
          You may submit a device for trade-in or sale through the website. We review the details
          and arrange an inspection at the shop. The final value is agreed in person after
          inspection; the website does not create a binding valuation.
        </p>
        <p>
          By submitting a device, you confirm that you own it or are otherwise entitled to sell or
          trade it, that it is not stolen or subject to a third-party claim, and that the
          information you provide is accurate. We may decline a device or adjust the offer after
          inspection.
        </p>
        <ConfirmationNote>
          Confirm ownership declarations, stolen/blacklisted-device checks, data-erasure
          requirements, inspection standards, payment timing, and what happens if a device is
          rejected or later found to be misdescribed.
        </ConfirmationNote>
      </LegalSection>

      <LegalSection id="responsibilities" title="12. Your responsibilities">
        <p>
          You agree to use the website lawfully and not to interfere with its security or operation.
          You must not submit false information, attempt to access another person's account or data,
          upload malicious files, or use the website to harass or defraud anyone.
        </p>
        <p>
          You are responsible for the content you submit, including photos, messages and chat text.
          Do not submit identity documents, payment records, passwords or other sensitive
          information that is not needed for the service.
        </p>
      </LegalSection>

      <LegalSection id="intellectual-property" title="13. Intellectual property">
        <p>
          The iAURA Mobile name, branding, website design, text and other content are owned by or
          licensed to the business. You may view the website for personal use, but you may not copy,
          reproduce or redistribute its content for commercial purposes without permission.
        </p>
        <p>
          Product names and third-party trademarks belong to their respective owners. Product images
          may come from suppliers, the business, or permitted external image sources.
        </p>
      </LegalSection>

      <LegalSection id="third-party" title="14. Third-party services">
        <p>
          The website uses or links to third-party services including WhatsApp, Google Fonts, Google
          Gemini, Supabase, Cloudflare and Unsplash. Those services have their own terms and privacy
          policies. We are not responsible for their independent practices or availability.
        </p>
        <p>
          The AI assistant provides general information only. It may be incomplete or inaccurate and
          must not be treated as a confirmed price, stock level, repair diagnosis, order status or
          legal or professional advice.
        </p>
      </LegalSection>

      <LegalSection id="liability" title="15. Liability">
        <p>
          To the maximum extent permitted by applicable law, iAURA Mobile is not liable for indirect
          or consequential loss, loss of profit, loss of opportunity, or loss of data arising from
          your use of the website or services. Nothing in these Terms excludes liability that cannot
          lawfully be excluded, including liability for fraud or for death or personal injury caused
          by negligence.
        </p>
        <p>
          Where liability cannot be excluded, the extent and any cap must be confirmed in the final
          Terms. This section should be reviewed by a Ghanaian lawyer before publication.
        </p>
        <ConfirmationNote>
          Confirm the liability cap (if any), the treatment of data loss and indirect loss, and the
          wording required under Ghanaian consumer law.
        </ConfirmationNote>
      </LegalSection>

      <LegalSection id="law" title="16. Governing law and disputes">
        <p>
          These Terms are intended to be governed by the laws of Ghana, with disputes subject to the
          courts or other competent dispute-resolution body in Ghana. This is subject to
          confirmation in the final legal review.
        </p>
        <p>Please contact us first so that we can try to resolve a dispute informally.</p>
        <ConfirmationNote>
          Confirm the governing-law clause, the competent courts or dispute forum, and whether any
          alternative dispute-resolution process applies.
        </ConfirmationNote>
      </LegalSection>

      <LegalSection id="changes" title="17. Changes to these Terms">
        <p>
          We may update these Terms as the website, services or law changes. The updated version
          will be posted on this page with a new version identifier and “Last updated” date. Where
          required, we will provide additional notice and request acceptance of the updated version.
          Continued use of the website after an update means the updated Terms apply to future use.
        </p>
      </LegalSection>

      <LegalSection id="contact" title="18. Contact">
        <p>
          For legal enquiries, order questions, returns, repair concerns or trade-in issues, email{" "}
          <a href={`mailto:${LEGAL_EMAIL}`} className="break-all">
            {LEGAL_EMAIL}
          </a>
          . You can also use the contact page or WhatsApp link on the website.
        </p>
        <p>
          For privacy requests and account deletion, use the process described in our{" "}
          <Link to="/privacy">Privacy Policy</Link>.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
