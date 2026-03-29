"use client"

import { useEffect, useMemo, useState } from "react"

import type { CooperRow } from "@/lib/cooper-data"
import { getTeamPrimaryColor } from "@/lib/team-colors"

function TeamLogo({ team, sizeClass = "size-6" }: { team: string; sizeClass?: string }) {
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
      className={`${sizeClass} shrink-0 object-contain`}
      loading="lazy"
      src={src}
      onError={() => setSourceIndex((prev) => prev + 1)}
    />
  )
}

export function TeamRankings({ rows }: { rows: CooperRow[] }) {
  const allSeasons = useMemo(
    () => [...new Set(rows.map((row) => row.season))].sort((a, b) => a - b),
    [rows],
  )
  const minSeason = allSeasons[0] ?? null
  const maxSeason = allSeasons.at(-1) ?? null
  const [rangeIndices, setRangeIndices] = useState<[number, number]>([0, 0])

  useEffect(() => {
    const lastIndex = Math.max(0, allSeasons.length - 1)
    setRangeIndices([0, lastIndex])
  }, [allSeasons])

  const startSeason = allSeasons[rangeIndices[0]] ?? null
  const endSeason = allSeasons[rangeIndices[1]] ?? null

  const rangeStart = startSeason !== null && endSeason !== null ? Math.min(startSeason, endSeason) : null
  const rangeEnd = startSeason !== null && endSeason !== null ? Math.max(startSeason, endSeason) : null
  const rangeYearCount = rangeStart !== null && rangeEnd !== null ? rangeEnd - rangeStart + 1 : 0

  const teamSeasons = useMemo(() => {
    const byTeam = new Map<string, Map<number, number>>()

    for (const row of rows) {
      const seasonMap = byTeam.get(row.team) ?? new Map<number, number>()
      seasonMap.set(row.season, row.elo)
      byTeam.set(row.team, seasonMap)
    }

    return byTeam
  }, [rows])

  const topRankings = useMemo(() => {
    if (rangeStart === null || rangeEnd === null || rangeYearCount <= 0) return []

    return [...teamSeasons.entries()]
      .map(([team, seasonMap]) => {
        let total = 0

        // Keep parity with Team Explorer: missing seasons contribute 0.
        for (let season = rangeStart; season <= rangeEnd; season += 1) {
          total += seasonMap.get(season) ?? 0
        }

        const averageElo = total / rangeYearCount
        return { team, totalElo: total, averageElo }
      })
      .sort((a, b) => (b.averageElo === a.averageElo ? a.team.localeCompare(b.team) : b.averageElo - a.averageElo))
      .slice(0, 25)
  }, [rangeEnd, rangeStart, rangeYearCount, teamSeasons])

  const maxSeasonIndex = Math.max(0, allSeasons.length - 1)
  const [startIndex, endIndex] = rangeIndices

  function handleStartIndexChange(nextIndex: number) {
    setRangeIndices(([, currentEnd]) => [Math.min(nextIndex, currentEnd), currentEnd])
  }

  function handleEndIndexChange(nextIndex: number) {
    setRangeIndices(([currentStart]) => [currentStart, Math.max(nextIndex, currentStart)])
  }

  return (
    <div className="space-y-5">
      <div className="mx-auto w-full space-y-2 lg:max-w-2xl">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Season range</p>
        <div className="flex items-center justify-between text-sm">
          <p>
            Start: <span className="font-semibold tabular-nums">{startSeason ?? "--"}</span>
          </p>
          <p>
            End: <span className="font-semibold tabular-nums">{endSeason ?? "--"}</span>
          </p>
        </div>
        <div className="relative h-8">
          <div className="absolute top-1/2 h-1 w-full -translate-y-1/2 rounded-full bg-muted" />
          <div
            className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-primary"
            style={{
              left: `${maxSeasonIndex === 0 ? 0 : (startIndex / maxSeasonIndex) * 100}%`,
              right: `${maxSeasonIndex === 0 ? 0 : 100 - (endIndex / maxSeasonIndex) * 100}%`,
            }}
          />
          <input
            className="pointer-events-none absolute inset-0 h-8 w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border [&::-webkit-slider-thumb]:border-primary [&::-webkit-slider-thumb]:bg-background"
            max={maxSeasonIndex}
            min={0}
            step={1}
            type="range"
            value={startIndex}
            onChange={(event) => handleStartIndexChange(Number(event.target.value))}
          />
          <input
            className="pointer-events-none absolute inset-0 h-8 w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border [&::-webkit-slider-thumb]:border-primary [&::-webkit-slider-thumb]:bg-background"
            max={maxSeasonIndex}
            min={0}
            step={1}
            type="range"
            value={endIndex}
            onChange={(event) => handleEndIndexChange(Number(event.target.value))}
          />
        </div>
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>{minSeason ?? "--"}</span>
          <span>{maxSeason ?? "--"}</span>
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
        {topRankings.map((entry, index) => (
          <article key={entry.team} className="group h-40 [perspective:1000px]">
            <div
              className="relative h-full w-full rounded-lg border transition-transform duration-500 [transform-style:preserve-3d] group-hover:[transform:rotateY(180deg)]"
              style={{
                backgroundColor: `${getTeamPrimaryColor(entry.team)}1A`,
                borderColor: `${getTeamPrimaryColor(entry.team)}66`,
              }}
            >
              <div className="absolute inset-0 flex h-full w-full flex-col items-center justify-center gap-2 rounded-lg p-2.5 [backface-visibility:hidden]">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">#{index + 1}</p>
                <TeamLogo team={entry.team} sizeClass="size-12" />
                <p className="text-xl font-semibold tabular-nums">{entry.averageElo.toFixed(2)}</p>
              </div>

              <div className="absolute inset-0 flex h-full w-full flex-col justify-center rounded-lg p-2.5 [transform:rotateY(180deg)] [backface-visibility:hidden]">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">#{index + 1}</p>
                <div className="mt-1.5 flex items-center gap-1.5">
                  <TeamLogo team={entry.team} sizeClass="size-7" />
                  <p className="truncate text-xs font-semibold">{entry.team}</p>
                </div>
                <p className="mt-2 text-base font-semibold tabular-nums">{entry.averageElo.toFixed(2)}</p>
                <p className="text-xs text-muted-foreground">
                  Avg Elo ({rangeStart}-{rangeEnd})
                </p>
                <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                  {entry.totalElo.toFixed(2)} / {rangeYearCount} seasons
                </p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
