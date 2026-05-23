import { useState, useEffect, useRef } from 'react';
import { Search, Calendar } from 'lucide-react';

export default function AdvancedSearch({ value, onChange, searchMode, onModeChange, modes = [] }) {
  const [expanded, setExpanded] = useState(false);
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setExpanded(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const activeMode = modes.find(m => m.key === searchMode) || modes[0];
  const isDateMode = activeMode?.type === 'date';

  const handleModeSwitch = (mode) => {
    onModeChange(mode);
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const placeholder = activeMode
    ? `Search by ${activeMode.label}...`
    : 'Search...';

  return (
    <div
      className={`guest-search-container ${expanded ? 'expanded' : ''}`}
      ref={containerRef}
    >
      <div className="guest-search-toggle-section">
        <span className="guest-search-label">Search by:</span>
        <div className="guest-search-toggles">
          {modes.map((mode) => (
            <button
              key={mode.key}
              type="button"
              className={`guest-search-toggle-btn ${searchMode === mode.key ? 'active' : ''}`}
              onClick={() => handleModeSwitch(mode.key)}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </div>

      <div className="search-bar" style={{ maxWidth: '100%' }}>
        {isDateMode ? <Calendar /> : <Search />}
        <input
          ref={inputRef}
          type={isDateMode ? 'date' : 'text'}
          className="form-control"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setExpanded(true)}
          placeholder={isDateMode ? '' : placeholder}
        />
      </div>
    </div>
  );
}
