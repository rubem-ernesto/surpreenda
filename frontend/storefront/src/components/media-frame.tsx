'use client';

import React from 'react';
import { ImageOff } from 'lucide-react';

interface MediaFrameProps {
  src: string | null | undefined;
  alt: string;
  aspectClassName?: string;
  className?: string;
  badge?: React.ReactNode;
  children?: React.ReactNode;
}

/**
 * Framed container specifically built for photos WITH intact backgrounds.
 * Uses rounded inner clipping and object-cover so real product photographs
 * integrate cleanly inside white cards without background removal.
 */
export function MediaFrame({
  src,
  alt,
  aspectClassName = 'aspect-[4/5]',
  className = '',
  badge,
  children,
}: MediaFrameProps) {
  return (
    <div
      className={`relative overflow-hidden rounded-[14px] bg-surface-muted ${aspectClassName} ${className}`}
    >
      {src ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-forest-50 via-surface-muted to-forest-100/80 text-forest-700/60">
          <ImageOff className="h-7 w-7" strokeWidth={1.6} />
          <span className="text-[11px] font-medium">Sem imagem</span>
        </div>
      )}
      {badge && <div className="absolute top-2.5 right-2.5 z-10">{badge}</div>}
      {children}
    </div>
  );
}
