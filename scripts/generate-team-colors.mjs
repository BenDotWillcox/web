import { readFile, writeFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const args = process.argv.slice(2)
const defaultInputPath = path.resolve(process.cwd(), "public", "data", "teams.json")
const inputArg = args.find((value) => value.trim().length > 0) ?? defaultInputPath
const inputPath = path.resolve(process.cwd(), inputArg)
const outputPath = path.resolve(__dirname, "..", "src", "lib", "team-colors.generated.ts")

if (args.length === 0) {
  console.log(`No input path provided. Using default: ${defaultInputPath}`)
}

const raw = await readFile(inputPath, "utf-8")
const rows = JSON.parse(raw)

if (!Array.isArray(rows)) {
  console.error("Input JSON must be an array.")
  console.error("Usage: node scripts/generate-team-colors.mjs <path-to-teams-json>")
  console.error('Expected JSON shape: [{"name":"Ohio St.","team_color":"#bb0000"}]')
  process.exit(1)
}

const entries = rows
  .filter((row) => row && typeof row.name === "string" && typeof row.team_color === "string")
  .map((row) => [row.name.trim(), row.team_color.trim()])
  .filter(([name, color]) => name.length > 0 && color.length > 0)
  .sort((a, b) => a[0].localeCompare(b[0]))

const lines = [
  "export const GENERATED_TEAM_PRIMARY_COLORS: Record<string, string> = {",
  ...entries.map(([name, color]) => `  ${JSON.stringify(name)}: ${JSON.stringify(color)},`),
  "}",
  "",
]

await writeFile(outputPath, lines.join("\n"), "utf-8")
console.log(`Wrote ${entries.length} team colors to ${outputPath}`)
