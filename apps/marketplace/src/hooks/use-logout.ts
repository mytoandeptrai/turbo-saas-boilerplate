'use client'

import { useRouter } from 'next/navigation'

import { appPaths } from '@/config/app-paths'
import { queryClient } from '@/lib/react-query'
import { removeRefreshToken, removeToken, removeUser } from '@/lib/token'

export function useLogout() {
  const router = useRouter()

  return () => {
    removeToken()
    removeRefreshToken()
    removeUser()
    queryClient.clear()
    router.push(appPaths.home.href)
    // Re-read the (now missing) user cookie in the root layout
    router.refresh()
  }
}
