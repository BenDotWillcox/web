"use client"

import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts"

import {
  ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"

type SeasonAveragesPoint = {
  season: number
  avgElo: number
  avgNetRating: number
}

const chartConfig = {
  avgElo: {
    label: "Average Elo",
    color: "var(--chart-1)",
  },
  avgNetRating: {
    label: "Average Net Rating",
    color: "var(--chart-3)",
  },
} satisfies ChartConfig

export function SeasonEloChart({ data }: { data: SeasonAveragesPoint[] }) {
  return (
    <ChartContainer className="h-[420px] w-full" config={chartConfig}>
      <LineChart data={data} margin={{ left: 8, right: 8, top: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="season" tickLine={false} axisLine={false} />
        <YAxis yAxisId="elo" tickLine={false} axisLine={false} domain={["dataMin - 30", "dataMax + 30"]} />
        <YAxis yAxisId="net" orientation="right" tickLine={false} axisLine={false} domain={["dataMin - 1", "dataMax + 1"]} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Line
          yAxisId="elo"
          type="monotone"
          dataKey="avgElo"
          stroke="var(--color-avgElo)"
          strokeWidth={2.5}
          dot={false}
        />
        <Line
          yAxisId="net"
          type="monotone"
          dataKey="avgNetRating"
          stroke="var(--color-avgNetRating)"
          strokeWidth={2.5}
          dot={false}
        />
      </LineChart>
    </ChartContainer>
  )
}
