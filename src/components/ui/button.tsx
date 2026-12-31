import { Button as ButtonPrimitive } from '@base-ui/react/button'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from 'cn'

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          'border-0 bg-primary text-primary-foreground shadow-btn-primary hover:not-aria-[haspopup]:-translate-y-0.5 hover:bg-[color-mix(in_oklch,var(--primary),var(--primary-foreground)_8%)] hover:shadow-btn-primary-hover active:shadow-btn-primary-active dark:hover:bg-[color-mix(in_oklch,var(--primary),var(--foreground)_10%)]',
        outline:
          'border-input bg-linear-to-b from-card to-[color-mix(in_oklch,var(--card)_45%,var(--secondary))] text-foreground shadow-btn-outline hover:not-aria-[haspopup]:-translate-y-0.5 hover:border-[color-mix(in_oklch,var(--input),var(--foreground)_14%)] hover:from-card hover:to-secondary hover:shadow-btn-outline-hover active:shadow-btn-outline-active aria-expanded:bg-secondary aria-expanded:text-foreground dark:from-[color-mix(in_oklch,var(--secondary)_80%,var(--card))] dark:to-card dark:hover:border-[color-mix(in_oklch,var(--input),var(--foreground)_16%)] dark:hover:from-[color-mix(in_oklch,var(--secondary),var(--foreground)_6%)] dark:hover:to-secondary',
        secondary:
          'border-border/70 bg-secondary text-secondary-foreground shadow-btn-outline hover:not-aria-[haspopup]:-translate-y-0.5 hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] hover:shadow-btn-outline-hover active:shadow-btn-outline-active aria-expanded:bg-secondary aria-expanded:text-secondary-foreground',
        ghost:
          'border-0 hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50',
        destructive:
          'border-destructive/20 bg-destructive/10 text-destructive shadow-btn-outline hover:not-aria-[haspopup]:-translate-y-0.5 hover:bg-destructive/20 hover:shadow-btn-outline-hover active:shadow-btn-outline-active focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30 dark:focus-visible:ring-destructive/40',
        link: 'link-hover text-primary',
      },
      size: {
        default:
          'h-8 gap-1.5 px-3 has-data-[icon=inline-end]:pe-2.5 has-data-[icon=inline-start]:ps-2.5',
        xs: "h-6 gap-1 rounded-[min(var(--radius-md),10px)] px-2 text-xs in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-7 gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 text-[0.8rem] in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",
        lg: 'h-10 gap-2 px-4 has-data-[icon=inline-end]:pe-3.5 has-data-[icon=inline-start]:ps-3.5',
        icon: 'size-8',
        'icon-xs':
          "size-6 rounded-[min(var(--radius-md),10px)] in-data-[slot=button-group]:rounded-lg [&_svg:not([class*='size-'])]:size-3",
        'icon-sm':
          'size-7 rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg',
        'icon-lg': 'size-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

function Button({
  className,
  variant = 'default',
  size = 'default',
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
