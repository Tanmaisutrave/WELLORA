import React from 'react';
import { Search, X } from 'lucide-react';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  value, onChange, placeholder = 'Search...', className = ''
}) => (
  <div className={`relative ${className}`}>
    <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-secondary-text pointer-events-none" />
    <input
      type="text"
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      className="form-input pl-10 pr-9"
    />
    {value && (
      <button
        onClick={() => onChange('')}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary-text hover:text-aubergine transition-colors"
        aria-label="Clear search"
      >
        <X size={14} />
      </button>
    )}
  </div>
);
