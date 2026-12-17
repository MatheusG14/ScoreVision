import { redirect } from 'next/navigation'
import { mockMatchesHoje } from '@/lib/mock/data'

export function generateStaticParams() {
  return mockMatchesHoje.map((m) => ({ id: String(m.id) }))
}

export default function MatchRedirect({ params }: { params: { id: string } }) {
  redirect(`/jogo/${params.id}`)
}
