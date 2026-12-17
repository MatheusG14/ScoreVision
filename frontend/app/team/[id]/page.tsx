import { redirect } from 'next/navigation'
import { mockTeams } from '@/lib/mock/data'

export function generateStaticParams() {
  return Object.keys(mockTeams).map((id) => ({ id }))
}

export default function TeamRedirect({ params }: { params: { id: string } }) {
  redirect(`/time/${params.id}`)
}
