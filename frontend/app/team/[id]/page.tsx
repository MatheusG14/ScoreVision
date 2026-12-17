import { redirect } from 'next/navigation'
import { staticIds } from '@/lib/staticParams'

export function generateStaticParams() {
  return staticIds(100)
}

export default function TeamRedirect({ params }: { params: { id: string } }) {
  redirect(`/time/${params.id}`)
}
