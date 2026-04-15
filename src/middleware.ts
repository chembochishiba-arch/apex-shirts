import { NextRequest, NextResponse } from "next/server"
import { jwtVerify } from "jose"

const SESSION_COOKIE = "apex-session"

function getJwtSecret() {
  const secret = process.env.JWT_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!secret) {
    throw new Error("JWT_SECRET environment variable is required")
  }
  return new TextEncoder().encode(secret)
}

const SECRET = getJwtSecret()

// Routes that require staff authentication
const PROTECTED_ROUTES = ["/dashboard"]
// API routes that require staff authentication (mutating endpoints)
const PROTECTED_API_ROUTES = ["/api/inventory", "/api/payments", "/api/admin", "/api/notifications", "/api/finance"]
// Public routes (no auth needed)
const PUBLIC_ROUTES = ["/", "/customer", "/login", "/register", "/staff-login", "/api/auth"]

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Allow public routes
  if (PUBLIC_ROUTES.some(r => pathname === r || pathname.startsWith(r + "/"))) {
    // But block /api/orders POST/PATCH/DELETE without auth for POS orders
    if (pathname.startsWith("/api/orders") && request.method !== "GET") {
      // Allow customer retail orders (they include order_type: 'retail')
      // But require auth for POS/admin operations
      if (request.method === "PATCH" || request.method === "DELETE") {
        const session = await getSessionFromRequest(request)
        if (!session || !["admin", "cashier"].includes(session.role)) {
          return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }
      }
      // POST orders: check if it's a customer retail order or a POS order
      if (request.method === "POST") {
        try {
          const body = await request.clone().json()
          if (body.order_type === "pos") {
            const session = await getSessionFromRequest(request)
            if (!session || !["admin", "cashier"].includes(session.role)) {
              return NextResponse.json({ error: "Unauthorized — staff login required for POS" }, { status: 401 })
            }
          }
          // retail/wholesale orders from customer page are allowed
        } catch {
          // If we can't parse body, let the route handler deal with it
        }
      }
    }
    return NextResponse.next()
  }

  // Check protected dashboard routes
  if (PROTECTED_ROUTES.some(r => pathname.startsWith(r))) {
    const session = await getSessionFromRequest(request)
    if (!session) {
      const loginUrl = new URL("/staff-login", request.url)
      loginUrl.searchParams.set("redirect", pathname)
      return NextResponse.redirect(loginUrl)
    }
    // Only admin and cashier can access dashboard
    if (!["admin", "cashier"].includes(session.role)) {
      return NextResponse.redirect(new URL("/", request.url))
    }
    return NextResponse.next()
  }

  // Check protected API routes
  if (PROTECTED_API_ROUTES.some(r => pathname.startsWith(r))) {
    const session = await getSessionFromRequest(request)
    if (!session || !["admin", "cashier"].includes(session.role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    return NextResponse.next()
  }

  return NextResponse.next()
}

async function getSessionFromRequest(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, SECRET)
    return payload as { userId: string; role: string; phone: string; name: string }
  } catch {
    return null
  }
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/api/orders/:path*",
    "/api/inventory/:path*",
    "/api/payments/:path*",
    "/api/admin/:path*",
    "/api/notifications/:path*",
  ],
}
