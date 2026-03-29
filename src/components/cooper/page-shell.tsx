import { ReactNode } from "react"

import { SiteNav } from "@/components/cooper/site-nav"

type PageShellProps = {
  title: string
  description: string
  children: ReactNode
}

export function PageShell({ title, description, children }: PageShellProps) {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-6 px-4 py-8 md:px-8">
      <header className="space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="max-w-3xl text-muted-foreground">{description}</p>
        <SiteNav />
      </header>
      {children}
    </main>
  )
}
