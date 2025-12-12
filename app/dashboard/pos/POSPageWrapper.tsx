import { getServerSession } from "next-auth/next"
import { redirect } from "next/navigation"
import { authOptions } from "@/lib/auth"
import POSPage from "./page"

export default async function POSPageWrapper() {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session) {
      return redirect('/auth/signin?callbackUrl=/dashboard/pos')
    }

    return <POSPage />
  } catch (error) {
    console.error('Error in POSPageWrapper:', error)
    return redirect('/auth/signin?error=SessionExpired')
  }
}
