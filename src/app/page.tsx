import { OpeningTable } from "@/components/cooper/opening-table"
import { PageShell } from "@/components/cooper/page-shell"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { loadCooperRows } from "@/lib/cooper-data"

export default async function HomePage() {
  const rows = await loadCooperRows()

  return (
    <PageShell
      title="Cooper Elo Visualization"
      description="Starter dashboard over your CSV data."
    >
      <Card>
        <CardHeader>
          <CardTitle className="text-3xl font-semibold tracking-tight">Cooper Ratings</CardTitle>
          <CardDescription>All D1 teams from 1949-1950 season on.</CardDescription>
        </CardHeader>
        <CardContent>
          <OpeningTable rows={rows} />
        </CardContent>
      </Card>
    </PageShell>
  )
}
