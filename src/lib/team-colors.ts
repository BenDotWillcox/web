import { GENERATED_TEAM_PRIMARY_COLORS } from "@/lib/team-colors.generated"

const DEFAULT_TEAM_PRIMARY_COLOR = "#64748b"

const MANUAL_TEAM_PRIMARY_COLORS: Record<string, string> = {
  "Michigan St.": "#18453b",
  "Ohio St.": "#bb0000",
}

const TEAM_PRIMARY_COLORS: Record<string, string> = {
  ...GENERATED_TEAM_PRIMARY_COLORS,
  ...MANUAL_TEAM_PRIMARY_COLORS,
}

export function getTeamPrimaryColor(team: string): string {
  const normalized = team.trim()
  if (!normalized) return DEFAULT_TEAM_PRIMARY_COLOR
  return TEAM_PRIMARY_COLORS[normalized] ?? DEFAULT_TEAM_PRIMARY_COLOR
}

export function createTeamPrimaryColorMap(input: Array<{ name: string; team_color: string }>): Record<string, string> {
  return input.reduce<Record<string, string>>((acc, row) => {
    const name = row.name.trim()
    const color = row.team_color.trim()
    if (!name || !color) return acc
    acc[name] = color
    return acc
  }, {})
}
