import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { getToken } from 'next-auth/jwt'

// Define role-based route access
const rolePermissions: Record<string, string[]> = {
  // Admin has access to all routes
  admin: ['*'],
  
  // Manager has access to everything except POS and employee management
  manager: [
    '/dashboard',
    '/dashboard/products',
    '/dashboard/inventory',
    '/dashboard/categories',
    '/dashboard/sales',
    '/dashboard/customers',
    '/dashboard/suppliers',
    '/dashboard/reports',
    '/dashboard/profit',
  ],
  
  // Cashier has limited access
  cashier: [
    '/dashboard',
    '/dashboard/pos',
    '/dashboard/sales',
  ],
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  
  // Skip middleware for API routes, auth routes, and static files
  if (
    pathname.startsWith('/api/') ||
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/static/') ||
    pathname.startsWith('/auth/') ||
    pathname === '/favicon.ico'
  ) {
    return NextResponse.next()
  }

  // Redirect to login if not authenticated
  const token = await getToken({ req: request })
  
  // If not logged in, redirect to signin
  if (!token) {
    const url = new URL('/auth/signin', request.url)
    url.searchParams.set('callbackUrl', pathname)
    return NextResponse.redirect(url)
  }

  // Get user role
  const userRole = token.role || 'cashier'
  
  // Check if the path is protected
  const isPathProtected = !pathname.startsWith('/_next') && 
                         !pathname.startsWith('/api') && 
                         !pathname.startsWith('/static') &&
                         pathname !== '/auth/signin' &&
                         pathname !== '/auth/error'

  if (isPathProtected) {
    // Get allowed paths for the user's role
    const allowedPaths = rolePermissions[userRole] || []
    
    // Check if the user has access to the current path
    const hasAccess = allowedPaths.some(path => 
      path === '*' || 
      pathname.startsWith(path) ||
      (path.endsWith('*') && pathname.startsWith(path.slice(0, -1)))
    )
    
    // If user doesn't have access, redirect to dashboard or appropriate page
    if (!hasAccess) {
      // If trying to access a restricted page, redirect to dashboard
      if (pathname !== '/dashboard') {
        return NextResponse.redirect(new URL('/dashboard', request.url))
      }
      
      // If even dashboard is not accessible (shouldn't happen), redirect to signin
      if (!allowedPaths.includes('/dashboard')) {
        const url = new URL('/auth/signin', request.url)
        url.searchParams.set('error', 'AccessDenied')
        return NextResponse.redirect(url)
      }
    }
  }

  return NextResponse.next()
}

// Configure which paths the middleware will run on
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - auth (authentication pages)
     */
    '/((?!api|_next/static|_next/image|favicon.ico|auth).*)',
  ],
}
