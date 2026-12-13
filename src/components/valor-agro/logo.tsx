import { cn } from '@/lib/utils';

/** Marca: uma vagem de soja com três grãos, desenhada em SVG para não depender de imagem. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn('h-8 w-8', className)} aria-hidden="true">
      <rect width="32" height="32" rx="7" fill="hsl(var(--vagem))" />
      <path
        d="M7.5 22.5c2.5-8 9.5-14 17-14.5-.6 8-7.6 14.6-17 14.5Z"
        fill="hsl(var(--primary))"
      />
      <circle cx="12.6" cy="19.2" r="2" fill="hsl(var(--accent))" />
      <circle cx="16.6" cy="15.6" r="2" fill="hsl(var(--accent))" />
      <circle cx="20.4" cy="12.2" r="1.8" fill="hsl(var(--accent))" />
    </svg>
  );
}
