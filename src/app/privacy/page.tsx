"use client"

import Link from "next/link"
import { ArrowLeft } from "lucide-react"

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#faf8f5]">
      <div className="max-w-3xl mx-auto px-6 py-16">
        <Link href="/" className="inline-flex items-center gap-2 text-[#8b6f47] text-sm mb-10 hover:underline">
          <ArrowLeft size={16} /> Back to Shop
        </Link>

        <h1 className="text-3xl font-serif font-light text-[#2c2c2c] mb-2">Privacy Policy</h1>
        <p className="text-[#8b8178] text-sm mb-10">Last updated: April 2026</p>

        <div className="prose prose-stone max-w-none space-y-8 text-[#4a4540] text-[15px] leading-relaxed">
          <section>
            <h2 className="text-lg font-semibold text-[#2c2c2c] mb-3">1. Information We Collect</h2>
            <p>When you place an order or create an account, we collect your phone number, name, and delivery address. We do not collect financial information — payments are handled through mobile money providers or cash at our outlets.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#2c2c2c] mb-3">2. How We Use Your Information</h2>
            <p>Your information is used to process and deliver orders, send order confirmations and updates via SMS, and communicate about promotions if you opt in. We do not sell, rent, or share your personal information with third parties for marketing purposes.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#2c2c2c] mb-3">3. Data Storage &amp; Security</h2>
            <p>Your data is stored securely using industry-standard encryption. Our systems use secure authentication and access controls. We retain order data for accounting and customer service purposes.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#2c2c2c] mb-3">4. SMS &amp; WhatsApp Communications</h2>
            <p>By placing an order, you consent to receiving order-related SMS and WhatsApp messages. You can opt out of promotional messages at any time by contacting us.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#2c2c2c] mb-3">5. Cookies</h2>
            <p>Our website uses essential cookies to maintain your shopping cart and session. We do not use third-party tracking or advertising cookies.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#2c2c2c] mb-3">6. Your Rights</h2>
            <p>You have the right to request access to, correction, or deletion of your personal information. Contact us at 0973903923 or visit our Cairo Road outlet to exercise these rights.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#2c2c2c] mb-3">7. Changes to This Policy</h2>
            <p>We may update this policy from time to time. Changes will be posted on this page with an updated revision date.</p>
          </section>
        </div>
      </div>
    </div>
  )
}
