"use client"

import { useEffect, useMemo, useState } from "react"
import { CartesianGrid, Line, LineChart, ReferenceArea, ReferenceDot, ReferenceLine, XAxis, YAxis } from "recharts"

import { ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { Input } from "@/components/ui/input"
import { getTeamPrimaryColor } from "@/lib/team-colors"

type TeamDataPoint = {
  team: string
  season: number
  elo: number
}

type DragHandle = "left" | "right" | null
const formatRounded = (value: number) => Math.round(value).toLocaleString()

function TeamLogo({ team }: { team: string }) {
  const logoSources = [`/images/logos/${encodeURIComponent(team)}.png`, `/images/logos/${encodeURIComponent(team)}.webp`]
  const [sourceIndex, setSourceIndex] = useState<number>(0)

  useEffect(() => {
    setSourceIndex(0)
  }, [team])

  const src = logoSources[sourceIndex]
  if (!src) return null

  return (
    <img
      alt=""
      aria-hidden="true"
      className="size-5 shrink-0 object-contain"
      loading="lazy"
      src={src}
      onError={() => setSourceIndex((prev) => prev + 1)}
    />
  )
}

function PeakLogoDot({
  team,
  season,
  elo,
  cx,
  cy,
  size = 18,
}: {
  team: string
  season: number
  elo: number
  cx?: number
  cy?: number
  size?: number
}) {
  const logoSources = [`/images/logos/${encodeURIComponent(team)}.png`, `/images/logos/${encodeURIComponent(team)}.webp`]
  const [sourceIndex, setSourceIndex] = useState<number>(0)

  useEffect(() => {
    setSourceIndex(0)
  }, [team])

  const src = logoSources[sourceIndex]
  if (!src || cx === undefined || cy === undefined) return null

  return (
    <g>
      <title>{`${team} peak: ${season} (${elo.toFixed(2)})`}</title>
      <circle cx={cx} cy={cy} r={size / 2 + 1.5} fill="var(--background)" stroke="var(--border)" strokeWidth={1} />
      <image
        href={src}
        x={cx - size / 2}
        y={cy - size / 2}
        width={size}
        height={size}
        preserveAspectRatio="xMidYMid meet"
        onError={() => setSourceIndex((prev) => prev + 1)}
      />
    </g>
  )
}

export function TeamExplorer({ rows, teams }: { rows: TeamDataPoint[]; teams: string[] }) {
  const [teamQuery, setTeamQuery] = useState<string>("")
  const [selectedTeams, setSelectedTeams] = useState<string[]>(() => {
    const duke = teams.find((team) => team.toLowerCase() === "duke")
    if (duke) return [duke]
    return teams[0] ? [teams[0]] : []
  })
  const [leftYear, setLeftYear] = useState<number | null>(null)
  const [rightYear, setRightYear] = useState<number | null>(null)
  const [activeDragHandle, setActiveDragHandle] = useState<DragHandle>(null)

  const normalizedTeams = useMemo(() => teams.map((team) => ({ original: team, lower: team.toLowerCase() })), [teams])
  const selectedTeamSet = useMemo(() => new Set(selectedTeams), [selectedTeams])

  const selectedRows = useMemo(() => rows.filter((row) => selectedTeamSet.has(row.team)), [rows, selectedTeamSet])

  const allSeasons = useMemo(
    () => [...new Set(selectedRows.map((row) => row.season))].sort((a, b) => a - b),
    [selectedRows],
  )

  const chartData = useMemo(() => {
    const bySeason = new Map<number, Record<string, number | string>>()

    for (const row of selectedRows) {
      const seasonPoint = bySeason.get(row.season) ?? { season: row.season }
      seasonPoint[row.team] = row.elo
      bySeason.set(row.season, seasonPoint)
    }

    return [...bySeason.values()].sort((a, b) => Number(a.season) - Number(b.season))
  }, [selectedRows])

  const latestSeason = chartData.at(-1)?.season ?? null

  const chartMinSeason = allSeasons[0] ?? null
  const chartMaxSeason = allSeasons.at(-1) ?? null

  function nearestSeason(rawYear: number): number | null {
    if (allSeasons.length === 0) return null
    return allSeasons.reduce((closest, season) => (Math.abs(season - rawYear) < Math.abs(closest - rawYear) ? season : closest))
  }

  const effectiveLeftYear = useMemo(() => {
    if (chartMinSeason === null) return null
    const resolved = leftYear ?? chartMinSeason
    return nearestSeason(resolved)
  }, [chartMinSeason, leftYear, allSeasons])

  const effectiveRightYear = useMemo(() => {
    if (chartMaxSeason === null) return null
    const resolved = rightYear ?? chartMaxSeason
    return nearestSeason(resolved)
  }, [chartMaxSeason, rightYear, allSeasons])

  const rangeStartYear =
    effectiveLeftYear !== null && effectiveRightYear !== null ? Math.min(effectiveLeftYear, effectiveRightYear) : null
  const rangeEndYear =
    effectiveLeftYear !== null && effectiveRightYear !== null ? Math.max(effectiveLeftYear, effectiveRightYear) : null
  const rangeYearCount = rangeStartYear !== null && rangeEndYear !== null ? rangeEndYear - rangeStartYear + 1 : 0

  const teamSeasons = useMemo(() => {
    const byTeam = new Map<string, Map<number, number>>()

    for (const row of selectedRows) {
      const seasonMap = byTeam.get(row.team) ?? new Map<number, number>()
      seasonMap.set(row.season, row.elo)
      byTeam.set(row.team, seasonMap)
    }

    return byTeam
  }, [selectedRows])

  const rankedAverages = useMemo(() => {
    if (rangeStartYear === null || rangeEndYear === null || rangeYearCount <= 0) return []

    return selectedTeams
      .map((team) => {
        const seasonMap = teamSeasons.get(team)
        let total = 0

        for (let season = rangeStartYear; season <= rangeEndYear; season += 1) {
          total += seasonMap?.get(season) ?? 0
        }

        return {
          team,
          averageElo: total / rangeYearCount,
        }
      })
      .sort((a, b) => (b.averageElo === a.averageElo ? a.team.localeCompare(b.team) : b.averageElo - a.averageElo))
  }, [rangeEndYear, rangeStartYear, rangeYearCount, selectedTeams, teamSeasons])

  const teamPeakPoints = useMemo(() => {
    const peaksByTeam = new Map<string, { team: string; season: number; elo: number }>()

    for (const row of selectedRows) {
      const existingPeak = peaksByTeam.get(row.team)
      const isHigherPeak = !existingPeak || row.elo > existingPeak.elo || (row.elo === existingPeak.elo && row.season > existingPeak.season)
      if (!isHigherPeak) continue
      peaksByTeam.set(row.team, { team: row.team, season: row.season, elo: row.elo })
    }

    return selectedTeams
      .map((team) => peaksByTeam.get(team))
      .filter((peak): peak is { team: string; season: number; elo: number } => Boolean(peak))
  }, [selectedRows, selectedTeams])

  const chartConfig = useMemo<ChartConfig>(
    () =>
      selectedTeams.reduce<ChartConfig>((acc, team) => {
        acc[team] = {
          label: team,
          color: getTeamPrimaryColor(team),
        }
        return acc
      }, {}),
    [selectedTeams],
  )

  function addTeam(rawTeam: string) {
    const normalized = rawTeam.trim().toLowerCase()
    if (!normalized) return

    const foundTeam = normalizedTeams.find((team) => team.lower === normalized)?.original
    if (!foundTeam) return

    setSelectedTeams((prev) => (prev.includes(foundTeam) ? prev : [...prev, foundTeam]))
    setTeamQuery("")
  }

  function removeTeam(teamToRemove: string) {
    setSelectedTeams((prev) => prev.filter((team) => team !== teamToRemove))
  }

  function getSeasonFromActiveLabel(activeLabel: unknown): number | null {
    if (activeLabel === null || activeLabel === undefined) return null
    const asNumber = Number(activeLabel)
    if (!Number.isFinite(asNumber)) return null
    return nearestSeason(asNumber)
  }

  function handleRangePointer(activeLabel: unknown) {
    const season = getSeasonFromActiveLabel(activeLabel)
    if (season === null || rangeStartYear === null || rangeEndYear === null || activeDragHandle === null) return

    if (activeDragHandle === "left") {
      setLeftYear(Math.min(season, rangeEndYear))
      return
    }

    setRightYear(Math.max(season, rangeStartYear))
  }

  return (
    <div className="space-y-4">
      <div className="max-w-xl space-y-2">
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            addTeam(teamQuery)
          }}
        >
          <Input
            className="flex-1"
            list="team-explorer-options"
            placeholder="Search team and press Enter..."
            value={teamQuery}
            onChange={(event) => setTeamQuery(event.target.value)}
          />
          <button className="rounded-md border px-3 py-2 text-sm font-medium" type="submit">
            Add team
          </button>
        </form>
        <datalist id="team-explorer-options">
          {teams.map((team) => (
            <option key={team} value={team} />
          ))}
        </datalist>
      </div>

      <div className="flex flex-wrap gap-2">
        {selectedTeams.length === 0 ? (
          <p className="text-sm text-muted-foreground">No teams selected yet.</p>
        ) : null}
        {selectedTeams.map((selectedTeam) => (
          <div key={selectedTeam} className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm">
            <span>{selectedTeam}</span>
            <button
              aria-label={`Remove ${selectedTeam}`}
              className="text-muted-foreground transition-colors hover:text-foreground"
              type="button"
              onClick={() => removeTeam(selectedTeam)}
            >
              X
            </button>
          </div>
        ))}
      </div>

      {latestSeason ? (
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border p-3">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Teams selected</p>
            <p className="text-lg font-semibold">{selectedTeams.length}</p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Latest season in view</p>
            <p className="text-lg font-semibold">{latestSeason}</p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Active year window</p>
            <p className="text-lg font-semibold">
              {rangeStartYear !== null && rangeEndYear !== null ? `${rangeStartYear}-${rangeEndYear} (${rangeYearCount})` : "--"}
            </p>
          </div>
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <ChartContainer className="h-[420px] w-full" config={chartConfig}>
          <LineChart
            data={chartData}
            margin={{ left: 8, right: 8, top: 8 }}
            onMouseDown={(event) => {
              const season = getSeasonFromActiveLabel(event?.activeLabel)
              if (season === null || rangeStartYear === null || rangeEndYear === null) return

              const leftDistance = Math.abs(season - rangeStartYear)
              const rightDistance = Math.abs(season - rangeEndYear)
              const nextHandle: DragHandle = leftDistance <= rightDistance ? "left" : "right"
              setActiveDragHandle(nextHandle)

              if (nextHandle === "left") {
                setLeftYear(Math.min(season, rangeEndYear))
                return
              }

              setRightYear(Math.max(season, rangeStartYear))
            }}
            onMouseMove={(event) => handleRangePointer(event?.activeLabel)}
            onMouseUp={() => setActiveDragHandle(null)}
            onMouseLeave={() => setActiveDragHandle(null)}
          >
            <CartesianGrid vertical={false} />
            <XAxis dataKey="season" tickLine={false} axisLine={false} />
            <YAxis
              yAxisId="elo"
              tickLine={false}
              axisLine={false}
              domain={["dataMin - 30", "dataMax + 30"]}
              tickFormatter={(value) => formatRounded(Number(value))}
            />
            <ChartTooltip
              content={({ content, ref, ...props }) => {
                const sortedPayload = [...(props.payload ?? [])].sort((left, right) => Number(right.value) - Number(left.value))
                return (
                  <ChartTooltipContent
                    {...props}
                    payload={sortedPayload}
                    labelFormatter={(_, payload) => {
                      const season = payload?.[0]?.payload?.season
                      return season !== undefined && season !== null ? String(season) : ""
                    }}
                    formatter={(value, name, item) => (
                      <div className="flex w-full flex-1 items-center justify-between leading-none">
                        <span className="flex items-center gap-1.5 text-muted-foreground">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
                            style={{ backgroundColor: item.color ?? "currentColor" }}
                          />
                          <span>{String(name)}</span>
                        </span>
                        <span className="font-mono font-medium text-foreground tabular-nums">
                          {formatRounded(Number(value))}
                        </span>
                      </div>
                    )}
                  />
                )
              }}
            />
            {rangeStartYear !== null && rangeEndYear !== null ? (
              <ReferenceArea
                x1={rangeStartYear}
                x2={rangeEndYear}
                fill="var(--muted)"
                fillOpacity={0.2}
                ifOverflow="extendDomain"
                yAxisId="elo"
              />
            ) : null}
            {rangeStartYear !== null ? (
              <ReferenceLine
                x={rangeStartYear}
                yAxisId="elo"
                stroke="var(--foreground)"
                strokeDasharray="4 4"
                ifOverflow="extendDomain"
              />
            ) : null}
            {rangeEndYear !== null ? (
              <ReferenceLine
                x={rangeEndYear}
                yAxisId="elo"
                stroke="var(--foreground)"
                strokeDasharray="4 4"
                ifOverflow="extendDomain"
              />
            ) : null}
            {selectedTeams.map((selectedTeam) => (
              <Line
                key={selectedTeam}
                yAxisId="elo"
                dataKey={selectedTeam}
                name={selectedTeam}
                type="monotone"
                stroke={getTeamPrimaryColor(selectedTeam)}
                strokeWidth={2.5}
                dot={false}
              />
            ))}
            {teamPeakPoints.map((peak) => (
              <ReferenceDot
                key={`${peak.team}-peak-logo`}
                x={peak.season}
                y={peak.elo}
                yAxisId="elo"
                r={0}
                ifOverflow="extendDomain"
                isFront
                shape={<PeakLogoDot team={peak.team} season={peak.season} elo={peak.elo} />}
              />
            ))}
          </LineChart>
        </ChartContainer>

        <aside className="h-[420px] overflow-auto rounded-lg border p-3">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Average Elo in selected range</p>
          <div className="mt-3 overflow-hidden rounded-md border">
            <div className="grid grid-cols-[56px_minmax(0,1fr)_120px] bg-muted/50 px-2 py-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              <p>Rank</p>
              <p>Team</p>
              <p className="text-right">Avg Elo</p>
            </div>
            <div className="divide-y">
              {rankedAverages.length === 0 ? (
                <p className="px-2 py-3 text-sm text-muted-foreground">Select teams to see ranking.</p>
              ) : (
                rankedAverages.map((entry, index) => (
                  <div key={entry.team} className="grid grid-cols-[56px_minmax(0,1fr)_120px] px-2 py-2 text-sm">
                    <p className="font-medium">{index + 1}</p>
                    <div className="flex min-w-0 items-center gap-2 pr-2">
                      <TeamLogo team={entry.team} />
                      <p className="truncate">{entry.team}</p>
                    </div>
                    <p className="text-right font-mono tabular-nums">{entry.averageElo.toFixed(2)}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
