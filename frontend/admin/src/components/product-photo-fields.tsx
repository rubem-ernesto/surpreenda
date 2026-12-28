'use client';

import { useEffect, useState } from 'react';

export function ProductPhotoFields({ files, onChange }: { files: File[]; onChange: (files: File[]) => void }) {
  const [previews, setPreviews] = useState<string[]>([]);
  useEffect(() => {
    const urls = files.map((file) => URL.createObjectURL(file));
    setPreviews(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [files]);

  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold text-ink">Fotografias do produto · {files.length}/4</p>
      <p className="text-xs text-ink-secondary">Adicione entre 1 e 4 fotografias. A primeira será a capa.</p>
      <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
        aria-label="Adicionar fotografias do produto"
        className="w-full border border-border-subtle bg-canvas p-2 text-sm text-ink"
        onChange={(event) => {
          const added = Array.from(event.target.files ?? []);
          onChange([...files, ...added.filter((file) => file.type.startsWith('image/'))].slice(0, 4));
          event.target.value = '';
        }} />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {files.map((file, index) => (
          <div key={file.name + index} className="space-y-1">
            {previews[index] && <img src={previews[index]} alt={file.name} className="aspect-[2/3] w-full rounded-md object-cover" />}
            <button type="button" className="border border-border-subtle px-2 py-1 text-xs"
              onClick={() => onChange(files.filter((_, i) => i !== index))}>Remover {index + 1}</button>
          </div>
        ))}
      </div>
    </div>
  );
}
