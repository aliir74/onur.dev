'use client'

import { usePathname } from 'next/navigation'

/** The homepage uses the whole window. Every other page sits next to the menu. */
export function SiteShell({ menu, children }) {
  if (usePathname() === '/') return children

  return (
    <div className="lg:flex">
      {menu}
      <div className="flex flex-1">{children}</div>
    </div>
  )
}
