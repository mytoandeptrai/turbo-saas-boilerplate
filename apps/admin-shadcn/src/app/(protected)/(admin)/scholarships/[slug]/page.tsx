import { ScholarshipDetailPage } from '@/features/scholarships/scholarship-detail-page'

export default async function Page({ params }: PageProps<'/scholarships/[slug]'>) {
  const { slug } = await params
  return <ScholarshipDetailPage slug={slug} />
}
