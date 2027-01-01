import { useState } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import { Cancel01Icon, Menu01Icon } from '@hugeicons/core-free-icons'

import { SearchCommand } from '@/components/search/search-command'
import { Button } from '@/components/ui/button'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { HOME_URL, NAV_ORDER, NAV_URLS } from '@/constants/urls'
import { content } from '@/content'
import { THEME_KEYS, useTheme } from '@/hooks/use-theme'

export function SiteHeader() {
  const [open, setOpen] = useState(false)
  const { theme, toggleTheme } = useTheme()
  const { site, header, nav } = content

  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <a href={HOME_URL} aria-label={site.name} className="flex items-center">
          <img
            src="/author.webp"
            alt=""
            width={40}
            height={40}
            className="size-10 rounded-full border border-copper/60 object-cover"
          />
        </a>

        <nav aria-label={header.mainNavLabel} className="hidden md:block">
          <ul className="flex items-center gap-1">
            {NAV_ORDER.map((key) => (
              <li key={key}>
                <a
                  href={NAV_URLS[key]}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  {nav[key]}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-1">
          <SearchCommand />

          <ThemeToggle
            toggled={theme === 'dark'}
            onClick={toggleTheme}
            title={`${header.toggleTheme} (${THEME_KEYS})`}
            aria-label={header.toggleTheme}
            aria-keyshortcuts={THEME_KEYS}
          />

          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label={open ? header.closeMenu : header.openMenu}
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((v) => !v)}
          >
            <HugeiconsIcon icon={open ? Cancel01Icon : Menu01Icon} />
          </Button>
        </div>
      </div>

      {open && (
        <nav id="mobile-nav" aria-label={header.mainNavLabel} className="border-t md:hidden">
          <ul className="mx-auto flex max-w-6xl flex-col px-4 py-2">
            {NAV_ORDER.map((key) => (
              <li key={key}>
                <a
                  href={NAV_URLS[key]}
                  onClick={() => setOpen(false)}
                  className="block rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-muted"
                >
                  {nav[key]}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  )
}
