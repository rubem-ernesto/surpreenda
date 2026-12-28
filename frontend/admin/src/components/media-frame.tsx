'use client';

import React from 'react';
import { ImageOff } from 'lucide-react';

export function MediaFrame({
  src,
  alt,
  aspectClassName = 'aspect-square',
}: {
  src: string | null | undefined;
  alt: string;
  aspectClassName?: string;
}) {
  return (
    <div className={`relative overflow-hidden rounded-[12px] bg-surface-muted ${aspectClassName}`}>
      {src ? (
        <img src={src} alt={alt} loading="lazy" className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-forest-50/70 text-forest-700/50">
          <ImageOff className="h-5 w-5" />
        </div>
      )}
    </div>
  );
}
