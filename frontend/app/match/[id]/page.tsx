import { redirect } from 'next/navigation'

export default function MatchRedirect({ params }: { params: { id: string } }) {
  redirect(`/jogo/${params.id}`)
}
