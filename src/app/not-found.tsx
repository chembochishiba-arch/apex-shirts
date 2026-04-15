import Link from "next/link"

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#faf8f5] p-4">
      <div className="text-center max-w-md">
        <h1 className="text-6xl font-bold text-[#2c2c2c] mb-2">404</h1>
        <h2 className="text-xl font-semibold text-[#2c2c2c] mb-2">Page not found</h2>
        <p className="text-[#8b6f47] mb-6">The page you&apos;re looking for doesn&apos;t exist.</p>
        <Link
          href="/"
          className="px-6 py-2.5 bg-[#2c2c2c] text-white rounded-lg hover:bg-[#3c3c3c] transition-colors inline-block"
        >
          Go home
        </Link>
      </div>
    </div>
  )
}
