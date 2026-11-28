interface SearchBarProps {
  value: string;
  onChange: (val: string) => void;
  onSubmit?: (val: string) => void;
  placeholder: string;
  icon?: string;
}

export function SearchBar({ value, onChange, onSubmit, placeholder, icon = 'search' }: SearchBarProps) {
  return (
    <div className="search-bar">
      <span className="material-symbols-rounded">{icon}</span>
      <input
        className="search-input"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && onSubmit) onSubmit(value);
        }}
      />
      {onSubmit && (
        <button className="search-go-btn" onClick={() => onSubmit(value)}>
          Search
        </button>
      )}
    </div>
  );
}
