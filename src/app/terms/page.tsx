"use client"

import Link from "next/link"
import { ArrowLeft } from "lucide-react"

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#faf8f5]">
      <div className="max-w-3xl mx-auto px-6 py-16">
        <Link href="/" className="inline-flex items-center gap-2 text-[#8b6f47] text-sm mb-10 hover:underline">
          <ArrowLeft size={16} /> Back to Shop
        </Link>

        <h1 className="text-3xl font-serif font-light text-[#2c2c2c] mb-2">Terms &amp; Conditions</h1>
        <p className="text-[#8b8178] text-sm mb-10">Last updated: April 2026</p>

        <div className="prose prose-stone max-w-none space-y-8 text-[#4a4540] text-[15px] leading-relaxed">
          <section>
            <h2 className="text-lg font-semibold text-[#2c2c2c] mb-3">1. About Us</h2>
            <p>Apex Shirts is a Zambian clothing retail business operating from Cairo Road and Katondo Street, Lusaka. These terms govern your use of our website and purchases made through it.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#2c2c2c] mb-3">2. Orders &amp; Pricing</h2>
            <p>All prices are displayed in Zambian Kwacha (ZMW). Prices may change without notice. An order is only confirmed once we acknowledge it via SMS or WhatsApp. We reserve the right to decline any order due to stock availability or pricing errors.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#2c2c2c] mb-3">3. Payment</h2>
            <p>Payment is required before dispatch or at the time of collection from our outlets. We accept mobile money (Airtel Money, MTN MoMo), cash, and bank transfers as communicated at checkout.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#2c2c2c] mb-3">4. Delivery</h2>
            <p>Delivery within Lusaka is available and typically takes 1–2 business days. Delivery fees, if applicable, will be communicated before confirmation. Free collection is available at both our outlets.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#2c2c2c] mb-3">5. Returns &amp; Exchanges</h2>
            <p>Unused items in original condition may be exchanged within 7 days of purchase with a valid receipt. Custom-branded or printed items are non-returnable. Refunds are issued at our discretion.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#2c2c2c] mb-3">6. Wholesale &amp; Bulk Orders</h2>
            <p>Wholesale pricing applies to orders of 20 or more items. Custom branding (screen printing, embroidery) has a minimum order of 20 pieces. Contact us on WhatsApp for custom quotes.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#2c2c2c] mb-3">7. Limitation of Liability</h2>
            <p>Apex Shirts shall not be liable for any indirect or consequential loss arising from the use of this website. Product images are for illustration only; slight colour variations may occur.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#2c2c2c] mb-3">8. Contact</h2>
            <p>For any queries regarding these terms, contact us at 0973903923 or visit our Cairo Road outlet.</p>
          </section>
        </div>
      </div>
    </div>
  )
}
