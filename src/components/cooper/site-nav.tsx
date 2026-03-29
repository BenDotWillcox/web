import Link from "next/link"

const links = [
  { href: "/", label: "Overview" },
  { href: "/teams", label: "Team Explorer" },
  { href: "/rankings", label: "Rankings" },
]

export function SiteNav() {
  return (
    <nav className="flex flex-wrap gap-2">
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className="rounded-md border px-3 py-1.5 text-sm font-medium hover:bg-muted"
        >
          {link.label}
        </Link>
      ))}
    </nav>
  )
}
