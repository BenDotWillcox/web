"use client"

import { useEffect, useMemo, useState } from "react"

import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { CooperRow } from "@/lib/cooper-data"
import { getTeamPrimaryColor } from "@/lib/team-colors"

type SortKey = "team" | "season" | "elo" | "netRating" | "pppg" | "ppag"
type SortDirection = "asc" | "desc"
const PAGE_SIZE_OPTIONS = [25, 50, 75, 100]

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

export function OpeningTable({ rows }: { rows: CooperRow[] }) {
  const [sortKey, setSortKey] = useState<SortKey>("elo")
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc")
  const [seasonFilter, setSeasonFilter] = useState<string>("all")
  const [teamQuery, setTeamQuery] = useState<string>("")
  const [pageSize, setPageSize] = useState<string>("25")
  const [currentPage, setCurrentPage] = useState<number>(1)

  const seasons = useMemo(
    () => [...new Set(rows.map((row) => row.season))].sort((a, b) => b - a),
    [rows],
  )
  const latestSeason = seasons[0]
  const teams = useMemo(
    () => [...new Set(rows.map((row) => row.team))].sort((a, b) => a.localeCompare(b)),
    [rows],
  )

  const filteredAndSortedRows = useMemo(() => {
    const normalizedTeamQuery = teamQuery.trim().toLowerCase()

    const filteredRows = rows.filter((row) => {
      const matchesSeason = seasonFilter === "all" || row.season === Number(seasonFilter)
      const matchesTeam = normalizedTeamQuery === "" || row.team.toLowerCase().includes(normalizedTeamQuery)
      return matchesSeason && matchesTeam
    })

    const sortedRows = [...filteredRows].sort((a, b) => {
      if (sortKey === "team") {
        return sortDirection === "asc" ? a.team.localeCompare(b.team) : b.team.localeCompare(a.team)
      }

      const left = a[sortKey]
      const right = b[sortKey]
      return sortDirection === "asc" ? left - right : right - left
    })

    return sortedRows
  }, [rows, seasonFilter, sortKey, sortDirection, teamQuery])

  const numericPageSize = Number(pageSize)
  const totalPages = Math.max(1, Math.ceil(filteredAndSortedRows.length / numericPageSize))
  const activePage = Math.min(currentPage, totalPages)

  const paginatedRows = useMemo(() => {
    const start = (activePage - 1) * numericPageSize
    return filteredAndSortedRows.slice(start, start + numericPageSize)
  }, [activePage, filteredAndSortedRows, numericPageSize])

  const startRow = filteredAndSortedRows.length === 0 ? 0 : (activePage - 1) * numericPageSize + 1
  const endRow = Math.min(activePage * numericPageSize, filteredAndSortedRows.length)

  function handleSortClick(nextKey: SortKey) {
    if (nextKey === sortKey) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"))
      setCurrentPage(1)
      return
    }

    setSortKey(nextKey)
    setSortDirection("desc")
    setCurrentPage(1)
  }

  function getSortIndicator(column: SortKey) {
    if (column !== sortKey) return " "
    return sortDirection === "asc" ? "↑" : "↓"
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-end gap-3">
        <div className="w-full space-y-1 sm:w-[180px]">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Filter by Season</p>
          <Select
            value={seasonFilter}
            onValueChange={(value) => {
              setSeasonFilter(value ?? "all")
              setCurrentPage(1)
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Filter by season" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All seasons</SelectItem>
              {seasons.map((season) => (
                <SelectItem key={season} value={String(season)}>
                  {season}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="w-full space-y-1 sm:w-[240px]">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Filter by Team</p>
          <div className="relative">
            <Input
              className="pr-8"
              list="team-filter-options"
              placeholder="Type team..."
              value={teamQuery}
              onChange={(event) => {
                setTeamQuery(event.target.value)
                setCurrentPage(1)
              }}
            />
            {teamQuery.trim() ? (
              <button
                aria-label="Clear team filter"
                className="absolute top-1/2 right-2 -translate-y-1/2 text-sm text-muted-foreground transition-colors hover:text-foreground"
                type="button"
                onClick={() => {
                  setTeamQuery("")
                  setCurrentPage(1)
                }}
              >
                ×
              </button>
            ) : null}
          </div>
          <datalist id="team-filter-options">
            {teams.map((team) => (
              <option key={team} value={team} />
            ))}
          </datalist>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Showing {startRow.toLocaleString()}-{endRow.toLocaleString()} of {filteredAndSortedRows.length.toLocaleString()} rows
        </p>
        <div className="flex items-center gap-2">
          <button
            className="rounded-md border px-3 py-1.5 text-sm disabled:cursor-not-allowed disabled:opacity-50"
            disabled={activePage <= 1}
            type="button"
            onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
          >
            Previous
          </button>
          <p className="text-sm text-muted-foreground">
            Page {activePage} / {totalPages}
          </p>
          <button
            className="rounded-md border px-3 py-1.5 text-sm disabled:cursor-not-allowed disabled:opacity-50"
            disabled={activePage >= totalPages}
            type="button"
            onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
          >
            Next
          </button>
        </div>
      </div>

      <Table className="table-fixed">
        <TableHeader>
          <TableRow>
            <TableHead className="w-[8%] text-right">Rank</TableHead>
            <TableHead className="w-[28%]">
              <button className="inline-flex items-center gap-1 text-left" type="button" onClick={() => handleSortClick("team")}>
                <span>Team</span>
                <span className="inline-block w-3 text-center">{getSortIndicator("team")}</span>
              </button>
            </TableHead>
            <TableHead className="w-[12%]">
              <button className="inline-flex items-center gap-1 text-left" type="button" onClick={() => handleSortClick("season")}>
                <span>Season</span>
                <span className="inline-block w-3 text-center">{getSortIndicator("season")}</span>
              </button>
            </TableHead>
            <TableHead className="w-[12%] text-right">
              <button className="inline-flex w-full items-center justify-end gap-1 text-right" type="button" onClick={() => handleSortClick("elo")}>
                <span>Elo</span>
                <span className="inline-block w-3 text-center">{getSortIndicator("elo")}</span>
              </button>
            </TableHead>
            <TableHead className="w-[18%] text-right">
              <button className="inline-flex w-full items-center justify-end gap-1 text-right" type="button" onClick={() => handleSortClick("netRating")}>
                <span>Net Rating</span>
                <span className="inline-block w-3 text-center">{getSortIndicator("netRating")}</span>
              </button>
            </TableHead>
            <TableHead className="w-[15%] text-right">
              <button className="inline-flex w-full items-center justify-end gap-1 text-right" type="button" onClick={() => handleSortClick("pppg")}>
                <span>PPPG</span>
                <span className="inline-block w-3 text-center">{getSortIndicator("pppg")}</span>
              </button>
            </TableHead>
            <TableHead className="w-[15%] text-right">
              <button className="inline-flex w-full items-center justify-end gap-1 text-right" type="button" onClick={() => handleSortClick("ppag")}>
                <span>PPAG</span>
                <span className="inline-block w-3 text-center">{getSortIndicator("ppag")}</span>
              </button>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {paginatedRows.map((row, idx) => {
            const teamPrimaryColor = getTeamPrimaryColor(row.team)
            const teamTintStyle = { backgroundColor: `${teamPrimaryColor}1A` }

            return (
              <TableRow
                key={`${row.team}-${row.season}-${row.elo}-${idx}`}
                className={row.season === latestSeason ? "bg-amber-50/60 dark:bg-amber-950/30" : undefined}
              >
                <TableCell className="text-right text-muted-foreground">
                  {((activePage - 1) * numericPageSize + idx + 1).toLocaleString()}
                </TableCell>
                <TableCell style={teamTintStyle}>
                  <div className="flex items-center gap-2">
                    <TeamLogo team={row.team} />
                    <span className="font-medium">{row.team}</span>
                  </div>
                </TableCell>
                <TableCell
                  className={
                    row.season === latestSeason
                      ? "bg-amber-100/80 font-semibold text-amber-900 dark:bg-amber-900/40 dark:text-amber-100"
                      : undefined
                  }
                >
                  {row.season}
                </TableCell>
                <TableCell className="text-right">
                  {row.elo.toFixed(2)}
                </TableCell>
                <TableCell className="text-right">
                  {row.netRating.toFixed(2)}
                </TableCell>
                <TableCell className="text-right">
                  {row.pppg.toFixed(2)}
                </TableCell>
                <TableCell className="text-right">
                  {row.ppag.toFixed(2)}
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>

      <div className="flex justify-end">
        <div className="inline-flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Show</span>
          <Select
            value={pageSize}
            onValueChange={(value) => {
              setPageSize(value ?? "25")
              setCurrentPage(1)
            }}
          >
            <SelectTrigger className="w-[110px]">
              <SelectValue placeholder="Rows" />
            </SelectTrigger>
            <SelectContent>
              {PAGE_SIZE_OPTIONS.map((option) => (
                <SelectItem key={option} value={String(option)}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  )
}
