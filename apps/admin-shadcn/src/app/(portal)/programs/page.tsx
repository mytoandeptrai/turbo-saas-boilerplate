import { redirect } from 'next/navigation'

import { appPaths } from '@/config/app-paths'

export default function Page() {
  redirect(appPaths.programs.href)
}
