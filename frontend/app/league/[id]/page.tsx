import { redirect } from 'next/navigation'
import { staticIds } from '@/lib/staticParams'

export function generateStaticParams() {
  return staticIds(60)
}

export default function LeagueRedirect({ params }: { params: { id: string } }) {
  redirect(`/liga/${params.id}`)
}
