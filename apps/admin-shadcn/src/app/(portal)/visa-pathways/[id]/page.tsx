import { VisaPathwayDetailPage } from '@/features/visa-pathways/visa-pathway-detail-page'

export default async function Page({ params }: PageProps<'/visa-pathways/[id]'>) {
  const { id } = await params
  return <VisaPathwayDetailPage id={id} />
}
