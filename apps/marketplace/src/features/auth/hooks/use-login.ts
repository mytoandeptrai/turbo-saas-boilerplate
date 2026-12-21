import { useRouter, useSearchParams } from 'next/navigation'

import { appPaths } from '@/config/app-paths'
import { $api } from '@/lib/api'
import { queryClient } from '@/lib/react-query'
import { setRefreshToken, setToken, setUser } from '@/lib/token'

export function useLogin() {
  const router = useRouter()
  const redirectTo = useSearchParams().get('redirectTo')

  return $api.useMutation('post', '/api/auth/login', {
    onSuccess: (data) => {
      queryClient.clear()
      setToken(data.accessToken)
      setRefreshToken(data.refreshToken)
      setUser(data.user)
      // Only follow same-site relative targets
      const target =
        redirectTo?.startsWith('/') && !redirectTo.startsWith('//')
          ? redirectTo
          : appPaths.home.href
      router.replace(target)
      // Re-read the user cookie in the root layout
      router.refresh()
    },
  })
}
