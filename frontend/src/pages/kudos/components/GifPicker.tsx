import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Search, Loader2, AlertCircle } from 'lucide-react';
import { apiClient, baseURL } from '../../../services/apiClient';

interface GifResult {
  id: string;
  url: string;
  previewUrl: string;
  width: number;
  height: number;
  title: string;
}

interface SearchResponse {
  data: GifResult[];
  gifEnabled: boolean;
}

interface GifPickerProps {
  onSelect: (gif: { url: string; previewUrl: string; width: number; height: number }) => void;
  onClose: () => void;
}

const proxyUrl = (url: string) => `${baseURL}/kudos/gif-proxy?url=${encodeURIComponent(url)}`;

export const GifPicker: React.FC<GifPickerProps> = ({ onSelect, onClose }) => {
  const [query, setQuery] = useState('');
  const [gifs, setGifs] = useState<GifResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [gifEnabled, setGifEnabled] = useState(true);
  const [erroredIds, setErroredIds] = useState<Set<string>>(new Set());

  const fetchGifs = useCallback(async (q: string) => {
    setLoading(true);
    try {
      const { data } = await apiClient.get<SearchResponse>(
        `/kudos/gif-search?q=${encodeURIComponent(q)}`,
      );
      setGifs(data.data || []);
      setGifEnabled(data.gifEnabled !== false);
    } catch {
      setGifs([]);
      setGifEnabled(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGifs('');
  }, [fetchGifs]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      if (query.trim()) fetchGifs(query.trim());
      else fetchGifs('');
    }, 400);
    return () => window.clearTimeout(t);
  }, [query, fetchGifs]);

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40" onClick={onClose}>
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg max-h-[80vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 p-3 border-b border-slate-200">
          <Search className="h-4 w-4 text-slate-400 shrink-0" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search GIFs..."
            className="flex-1 text-sm border-none outline-none focus:outline-none"
            autoFocus
          />
          <button onClick={onClose} className="text-xs font-semibold text-slate-500 hover:text-slate-700 cursor-pointer">
            Cancel
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-3">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
            </div>
          ) : !gifEnabled ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <AlertCircle className="h-8 w-8 text-amber-400 mb-3" />
              <p className="text-sm font-semibold text-slate-700 mb-1">GIPHY not configured</p>
              <p className="text-xs text-slate-500 max-w-xs">Add <code className="bg-slate-100 px-1 rounded">GIPHY_API_KEY</code> to your backend .env to enable GIF search. Use emoji for now.</p>
            </div>
          ) : gifs.length === 0 ? (
            <p className="text-center text-slate-400 text-sm py-12">No GIFs found. Try a different search.</p>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {gifs.map((gif) =>
                erroredIds.has(gif.id) ? null : (
                <button
                  key={gif.id}
                  onClick={() => onSelect({ url: gif.url, previewUrl: gif.previewUrl, width: gif.width, height: gif.height })}
                  className="rounded-md overflow-hidden border border-slate-200 hover:border-primary hover:ring-2 hover:ring-primary/30 transition-all cursor-pointer"
                >
                  <img
                    src={proxyUrl(gif.previewUrl)}
                    alt={gif.title || 'GIF'}
                    className="w-full h-28 object-cover"
                    loading="lazy"
                    onError={() => setErroredIds((prev) => new Set(prev).add(gif.id))}
                  />
                </button>
                )
              )}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
