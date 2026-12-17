import { redirect } from 'next/navigation'
import { mockLeagues } from '@/lib/mock/data'

export function generateStaticParams() {
  return mockLeagues.map((l) => ({ id: String(l.id) }))
}

export default function LeagueRedirect({ params }: { params: { id: string } }) {
  redirect(`/liga/${params.id}`)
}
