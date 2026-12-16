import { redirect } from 'next/navigation'

export default function LeagueRedirect({ params }: { params: { id: string } }) {
  redirect(`/liga/${params.id}`)
}
