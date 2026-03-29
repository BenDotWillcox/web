import { PageShell } from "@/components/cooper/page-shell"
import { TeamExplorer } from "@/components/cooper/team-explorer"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { getAllTeams, loadCooperRows } from "@/lib/cooper-data"

export default async function TeamsPage() {
  const rows = await loadCooperRows()
  const teams = getAllTeams(rows)

  return (
    <PageShell
      title="Team Explorer"
      description="Compare team Elo over time with a draggable year-range ranking view."
    >
      <Card>
        <CardHeader>
          <CardTitle>Team trend viewer</CardTitle>
        </CardHeader>
        <CardContent>
          <TeamExplorer rows={rows} teams={teams} />
        </CardContent>
      </Card>
    </PageShell>
  )
}
