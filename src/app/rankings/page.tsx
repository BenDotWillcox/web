import { PageShell } from "@/components/cooper/page-shell"
import { TeamRankings } from "@/components/cooper/team-rankings"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { loadCooperRows } from "@/lib/cooper-data"

export default async function RankingsPage() {
  const rows = await loadCooperRows()

  return (
    <PageShell
      title="Team Rankings"
      description="Top 25 teams by average Elo across a selected start/end season window."
    >
      <Card>
        <CardHeader>
          <CardTitle>Season range rankings</CardTitle>
        </CardHeader>
        <CardContent>
          <TeamRankings rows={rows} />
        </CardContent>
      </Card>
    </PageShell>
  )
}
