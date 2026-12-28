import * as React from 'react';

export function Card({ className = '', ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="card" className={`flex flex-col rounded-xl border border-border-subtle bg-surface text-ink shadow-sm ${className}`} {...props} />;
}

export function CardContent({ className = '', ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="card-content" className={className} {...props} />;
}
