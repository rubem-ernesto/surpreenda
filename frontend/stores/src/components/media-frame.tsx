'use client';

import React from 'react';
import { ImageOff } from 'lucide-react';

interface MediaFrameProps {
  src: string | null | undefined;
  alt: string;
  aspectClassName?: string;
  className?: string;
}

export function MediaFrame({
  src,
  alt,
  aspectClassName = 'aspect-square',
  className = '',
}: MediaFrameProps) {
  return (
    <div
      className={`relative overflow-hidden rounded-[13px] bg-surface-muted ${aspectClassName} ${className}`}
    >
      {src ? (
        <img src={src} alt={alt} loading="lazy" className="h-full w-full object-cover object-center" />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-forest-50 to-forest-100/70 text-forest-700/60">
          <ImageOff className="h-5 w-5" strokeWidth={1.6} />
        </div>
      )}
    </div>
  );
}
