import { ProgramDetailPage } from '@/features/scholarships/program-detail-page'

export default async function Page({ params }: PageProps<'/programs/[id]'>) {
  const { id } = await params
  return <ProgramDetailPage id={id} />
}
