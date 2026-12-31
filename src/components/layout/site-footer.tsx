import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react'
import {
  FavouriteIcon,
  GithubIcon,
  InformationCircleIcon,
  NewTwitterIcon,
  TelegramIcon,
  YoutubeIcon,
} from '@hugeicons/core-free-icons'

import { Button } from '@/components/ui/button'
import {
  FEEDBACK_URL,
  NAV_ORDER,
  NAV_URLS,
  SOCIAL_ORDER,
  SOCIAL_URLS,
  SUPPORT_URL,
  type SocialKey,
} from '@/constants/urls'
import { content } from '@/content'

const SOCIAL_ICONS: Record<SocialKey, IconSvgElement> = {
  youtube: YoutubeIcon,
  telegram: TelegramIcon,
  x: NewTwitterIcon,
  sourceCode: GithubIcon,
}

export function SiteFooter() {
  const { site, footer, nav, social } = content
  const year = new Date().getFullYear()

  return (
    <>
      <aside className="mx-auto w-full max-w-6xl px-4 pb-10">
        <div className="space-y-1 rounded-lg border border-copper/40 bg-copper/5 px-4 py-3 text-center">
          <p className="flex items-center justify-center gap-2 text-sm font-medium text-foreground">
            <HugeiconsIcon icon={InformationCircleIcon} className="size-5 shrink-0 text-copper" />
            {footer.unofficialNote}
          </p>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {footer.aiNote}{' '}
            <a
              href={FEEDBACK_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="link-inline font-medium text-foreground hover:text-primary"
            >
              {footer.aiNoteLink}
            </a>
          </p>
        </div>
      </aside>

      <footer className="border-t bg-muted/40">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-3">
          <div className="space-y-2">
            <p className="font-heading text-xl font-semibold">{site.name}</p>
            <p className="text-sm leading-relaxed text-muted-foreground">{site.tagline}</p>
          </div>

          <nav aria-label={footer.linksTitle}>
            <h2 className="mb-3 text-sm font-semibold">{footer.linksTitle}</h2>
            <ul className="space-y-2">
              {NAV_ORDER.map((key) => (
                <li key={key}>
                  <a
                    href={NAV_URLS[key]}
                    className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {nav[key]}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h2 className="mb-3 text-sm font-semibold">{footer.socialTitle}</h2>
            <ul className="flex gap-2">
              {SOCIAL_ORDER.map((key) => (
                <li key={key}>
                  <Button
                    variant="outline"
                    size="icon-lg"
                    className="size-10"
                    nativeButton={false}
                    aria-label={social[key]}
                    title={social[key]}
                    render={<a href={SOCIAL_URLS[key]} target="_blank" rel="noopener noreferrer" />}
                  >
                    <HugeiconsIcon icon={SOCIAL_ICONS[key]} className="size-5" aria-hidden="true" />
                  </Button>
                </li>
              ))}
            </ul>
            <Button
              variant="outline"
              size="lg"
              className="mt-4"
              nativeButton={false}
              render={<a href={SUPPORT_URL} target="_blank" rel="noopener noreferrer" />}
            >
              <HugeiconsIcon icon={FavouriteIcon} data-icon="inline-start" aria-hidden="true" />
              {footer.support}
            </Button>
          </div>
        </div>

        <div className="border-t">
          <p className="mx-auto max-w-6xl px-4 py-4 text-center text-xs text-muted-foreground">
            © {year} {site.name}. {footer.copyright}
          </p>
        </div>
      </footer>
    </>
  )
}
