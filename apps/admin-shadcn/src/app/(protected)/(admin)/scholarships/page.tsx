import { ScholarshipsPage } from '@/features/scholarships/scholarships-page'

export default async function Page({ searchParams }: PageProps<'/scholarships'>) {
  const { view } = await searchParams
  return <ScholarshipsPage initialView={view === 'programs' ? 'programs' : 'scholarships'} />
}
