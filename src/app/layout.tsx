import type { Metadata } from "next"
import "./globals.css"

export const metadata: Metadata = {
  title: "Apex Shirts — Premium T-Shirts, Golf Shirts & Caps | Lusaka, Zambia",
  description: "Shop quality round neck shirts, golf polos, kids clothing & caps from Apex Shirts in Lusaka. Wholesale, custom branding & screen printing available. Two outlets on Cairo Road & Katondo Street.",
  keywords: ["apex shirts", "t-shirts zambia", "golf shirts lusaka", "wholesale shirts zambia", "caps lusaka", "custom branding zambia", "screen printing lusaka"],
  metadataBase: new URL("https://apexshirts.co.zm"),
  openGraph: {
    title: "Apex Shirts — Premium Clothing | Lusaka, Zambia",
    description: "Quality round necks, golf shirts, kids range & caps. Wholesale pricing & custom branding available.",
    url: "https://apexshirts.co.zm",
    siteName: "Apex Shirts",
    images: [{ url: "/images/apex-logo-main.png", width: 512, height: 512, alt: "Apex Shirts Logo" }],
    locale: "en_ZM",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Apex Shirts — Premium Clothing | Lusaka, Zambia",
    description: "Quality round necks, golf shirts, kids range & caps. Wholesale & custom branding.",
    images: ["/images/apex-logo-main.png"],
  },
  icons: {
    icon: "/images/apex-logo-main.png",
    apple: "/images/apex-logo-main.png",
  },
  robots: { index: true, follow: true },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <head>
        <meta name="theme-color" content="#2c2c2c" />
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=5" />
        <link rel="icon" href="/images/apex-logo-main.png" />
        <link rel="apple-touch-icon" href="/images/apex-logo-main.png" />
      </head>
      <body className="bg-apex-light">{children}</body>
    </html>
  )
}
