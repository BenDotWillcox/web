import { readFile } from "node:fs/promises"
import path from "node:path"

export type CooperRow = {
  team: string
  season: number
  elo: number
  pppg: number
  ppag: number
  netRating: number
  lgScoring: number
}

const CSV_PATH = path.join(process.cwd(), "public", "data", "Cooper_elo_data.csv")

function toNumber(value: string): number {
  const parsed = Number.parseFloat(value)
  return Number.isFinite(parsed) ? parsed : 0
}

export async function loadCooperRows(): Promise<CooperRow[]> {
  const csv = await readFile(CSV_PATH, "utf-8")
  const lines = csv.split(/\r?\n/).filter(Boolean)

  const [headerLine, ...dataLines] = lines
  if (!headerLine) return []

  const headers = headerLine.split(",")
  const getIndex = (header: string) => headers.indexOf(header)

  const idx = {
    team: getIndex("sb_name"),
    season: getIndex("season"),
    elo: getIndex("b_xelo_n"),
    pppg: getIndex("b_pppg_n"),
    ppag: getIndex("b_ppag_n"),
    netRating: getIndex("b_netrating_n"),
    lgScoring: getIndex("lg_scoring"),
  }

  return dataLines
    .map((line) => line.split(","))
    .map((cols) => ({
      team: cols[idx.team] ?? "Unknown",
      season: toNumber(cols[idx.season] ?? "0"),
      elo: toNumber(cols[idx.elo] ?? "0"),
      pppg: toNumber(cols[idx.pppg] ?? "0"),
      ppag: toNumber(cols[idx.ppag] ?? "0"),
      netRating: toNumber(cols[idx.netRating] ?? "0"),
      lgScoring: toNumber(cols[idx.lgScoring] ?? "0"),
    }))
    .filter((row) => row.team && row.season > 0)
}

export function getDatasetSummary(rows: CooperRow[]) {
  const seasons = new Set(rows.map((row) => row.season))
  const teams = new Set(rows.map((row) => row.team))
  const best = rows.reduce((top, row) => (row.elo > top.elo ? row : top), rows[0])

  return {
    totalRows: rows.length,
    totalSeasons: seasons.size,
    totalTeams: teams.size,
    bestTeam: best,
  }
}

export function getTopEloRows(rows: CooperRow[], limit = 20) {
  return [...rows].sort((a, b) => b.elo - a.elo).slice(0, limit)
}

export function getSeasonAverages(rows: CooperRow[]) {
  const seasonMap = new Map<number, { season: number; eloSum: number; netSum: number; count: number }>()

  for (const row of rows) {
    const existing = seasonMap.get(row.season)
    if (existing) {
      existing.eloSum += row.elo
      existing.netSum += row.netRating
      existing.count += 1
      continue
    }

    seasonMap.set(row.season, {
      season: row.season,
      eloSum: row.elo,
      netSum: row.netRating,
      count: 1,
    })
  }

  return [...seasonMap.values()]
    .map((item) => ({
      season: item.season,
      avgElo: Number((item.eloSum / item.count).toFixed(2)),
      avgNetRating: Number((item.netSum / item.count).toFixed(2)),
    }))
    .sort((a, b) => a.season - b.season)
}

export function getAllTeams(rows: CooperRow[]) {
  return [...new Set(rows.map((row) => row.team))].sort((a, b) => a.localeCompare(b))
}

export function getTeamSeries(rows: CooperRow[], team: string) {
  return rows
    .filter((row) => row.team === team)
    .sort((a, b) => a.season - b.season)
    .map((row) => ({
      season: row.season,
      elo: Number(row.elo.toFixed(2)),
      netRating: Number(row.netRating.toFixed(2)),
      pppg: Number(row.pppg.toFixed(2)),
      ppag: Number(row.ppag.toFixed(2)),
    }))
}
