'use client';

import { useEffect, useState } from 'react';

type Props = { dropzoneId: string };

type SavedResponse = { saved: Array<{ id: string; dropzoneId: string }> };

type ToggleResponse = { saved: boolean };

export default function SaveButton({ dropzoneId }: Props) {
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch('/api/saved')
      .then(r => r.json())
      .then((d: SavedResponse) =>
        setSavedIds((d.saved || []).map(s => s.dropzoneId))
      );
  }, []);

  const isSaved = savedIds.includes(dropzoneId);

  async function toggle() {
    setLoading(true);
    try {
      const res = await fetch('/api/saved/toggle', {
        method: 'POST',
        body: JSON.stringify({ dropzoneId }),
        headers: { 'Content-Type': 'application/json' },
      });
      const data: ToggleResponse = await res.json();
      setSavedIds(prev => {
        const has = prev.includes(dropzoneId);
        if (data.saved && !has) return [...prev, dropzoneId];
        if (!data.saved && has) return prev.filter(id => id !== dropzoneId);
        return prev;
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      onClick={toggle}
      disabled={loading}
      className={`inline-flex items-center justify-center rounded-md border px-2 py-1 text-xs shadow-sm transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
        isSaved
          ? 'bg-emerald-600 text-white border-emerald-600'
          : 'bg-white hover:bg-zinc-50'
      }`}
      aria-label={isSaved ? 'Remove from saved dropzones' : 'Save dropzone'}
      aria-pressed={isSaved}
      data-testid="save-button"
    >
      {isSaved ? 'Saved' : 'Save'}
    </button>
  );
}
