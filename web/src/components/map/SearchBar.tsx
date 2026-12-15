import { useState, useRef, useEffect, useCallback } from 'react';
import { Search, X, MapPin, Navigation, Loader2, Clock } from 'lucide-react';
import { searchPlaces } from '@/lib/map/search';
import type { SearchResult } from '@/types/map';
import { getRecentSearches, saveRecentSearch, clearRecentSearches } from '@/lib/db';

interface SearchBarProps {
  onResultSelect: (result: SearchResult) => void;
  onFocus?: () => void;
}

export default function SearchBar({ onResultSelect, onFocus }: SearchBarProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [recent, setRecent] = useState<SearchResult[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Load recent searches on mount
  useEffect(() => {
    loadRecent();
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const loadRecent = async () => {
    const recentSearches = await getRecentSearches();
    setRecent(recentSearches);
  };

  // Debounced search
  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }

    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const searchResults = await searchPlaces(query);
        setResults(searchResults);
        setHighlightedIndex(-1);
      } catch (err) {
        console.error('Search failed:', err);
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  const handleSelect = useCallback(async (result: SearchResult) => {
    await saveRecentSearch(result);
    await loadRecent();
    setQuery(result.display_name.split(',')[0]);
    setIsOpen(false);
    onResultSelect(result);
  }, [onResultSelect]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    const items = query.trim() ? results : recent;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => Math.min(prev + 1, items.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => Math.max(prev - 1, -1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (highlightedIndex >= 0 && items[highlightedIndex]) {
        handleSelect(items[highlightedIndex]);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      inputRef.current?.blur();
    }
  }, [query, results, recent, highlightedIndex, handleSelect]);

  const getResultIcon = (type: string, className: string) => {
    if (type === 'highway' || type === 'road') return <Navigation size={18} className={className} />;
    return <MapPin size={18} className={className} />;
  };

  return (
    <div ref={containerRef} className="relative w-full max-w-[520px]">
      <div
        className="flex items-center gap-2 px-4 h-12 rounded-full border transition-all duration-200"
        style={{
          backgroundColor: isOpen ? 'rgba(26,34,53,0.95)' : 'rgba(26,34,53,0.92)',
          backdropFilter: 'blur(12px)',
          borderColor: isOpen ? '#38BDF8' : 'rgba(255,255,255,0.1)',
          boxShadow: isOpen ? '0 0 20px rgba(56,189,248,0.2), 0 4px 16px rgba(0,0,0,0.4)' : '0 4px 16px rgba(0,0,0,0.4)',
        }}
      >
        <Search size={20} className="text-[#64748B] shrink-0" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setIsOpen(true); }}
          onFocus={() => { setIsOpen(true); onFocus?.(); }}
          onKeyDown={handleKeyDown}
          placeholder="Search places, postcodes, streets..."
          className="flex-1 bg-transparent text-[#F8FAFC] text-sm placeholder-[#64748B] outline-none"
          autoComplete="off"
        />
        {query && (
          <button
            onClick={() => { setQuery(''); setResults([]); inputRef.current?.focus(); }}
            className="p-1 rounded-full hover:bg-[rgba(255,255,255,0.1)] transition-all duration-200 scale-100 hover:scale-110"
          >
            <X size={16} className="text-[#64748B] hover:text-[#F8FAFC]" />
          </button>
        )}
        {loading && <Loader2 size={16} className="text-[#38BDF8] animate-spin shrink-0" />}
      </div>

      {isOpen && (
        <div
          className="absolute top-full left-0 right-0 mt-2 rounded-xl overflow-hidden"
          style={{
            backgroundColor: 'rgba(26,34,53,0.98)',
            boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
            border: '1px solid rgba(255,255,255,0.1)',
            maxHeight: '50vh',
            overflowY: 'auto',
            animation: 'slideDown 200ms ease-out',
          }}
        >
          {!query.trim() && recent.length > 0 && (
            <div>
              <div className="flex items-center justify-between px-4 py-2">
                <span className="text-xs text-[#64748B] uppercase tracking-wider">Recent</span>
                <button
                  onClick={() => { clearRecentSearches(); setRecent([]); }}
                  className="text-xs text-[#38BDF8] hover:text-[#7DD3FC] transition-colors"
                >
                  Clear all
                </button>
              </div>
              {recent.map((item, i) => (
                <button
                  key={item.place_id}
                  onClick={() => handleSelect(item)}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-[rgba(56,189,248,0.08)] transition-colors duration-100 ${
                    i === highlightedIndex ? 'bg-[rgba(56,189,248,0.08)]' : ''
                  }`}
                  style={{ animationDelay: `${i * 50}ms` }}
                >
                  <Clock size={18} className="text-[#38BDF8] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-sm text-[#F8FAFC] truncate">{item.display_name.split(',')[0]}</div>
                    <div className="text-xs text-[#64748B] truncate">{item.display_name.slice(item.display_name.indexOf(',') + 1).trim()}</div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {query.trim() && results.length === 0 && !loading && (
            <div className="px-4 py-6 text-center">
              <p className="text-sm text-[#64748B]">No results found</p>
            </div>
          )}

          {results.map((result, i) => (
            <button
              key={result.place_id}
              onClick={() => handleSelect(result)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-[rgba(56,189,248,0.08)] transition-colors duration-100 ${
                i === highlightedIndex ? 'bg-[rgba(56,189,248,0.08)]' : ''
              }`}
              style={{ borderTop: i > 0 ? '1px solid rgba(255,255,255,0.06)' : 'none' }}
            >
              {getResultIcon(result.type || result.class, 'text-[#38BDF8] shrink-0')}
              <div className="min-w-0">
                <div className="text-sm text-[#F8FAFC] truncate">{result.display_name.split(',')[0]}</div>
                <div className="text-xs text-[#64748B] truncate">
                  {result.display_name.slice(result.display_name.indexOf(',') + 1).trim()}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      <style>{`
        @keyframes slideDown {
          from { opacity: 0; transform: translateY(-8px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
