import { redirect } from 'next/navigation'

export default function TeamRedirect({ params }: { params: { id: string } }) {
  redirect(`/time/${params.id}`)
}
