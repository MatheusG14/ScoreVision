import { redirect } from 'next/navigation'
import { staticIds } from '@/lib/staticParams'

export function generateStaticParams() {
  return staticIds(100)
}

export default function MatchRedirect({ params }: { params: { id: string } }) {
  redirect(`/jogo/${params.id}`)
}
