interface StoryItem {
  id: string;
  label: string;
  icon: string;
  query: string;
  kind: 'product' | 'service' | 'wholesale' | 'courier';
}

export const CITY_STORIES: StoryItem[] = [
  { id: 'kirana', label: 'Kirana', icon: 'storefront', query: '2L Fortune oil', kind: 'product' },
  { id: 'atta', label: 'Staples', icon: 'bakery_dining', query: 'Aashirvaad Atta 5kg', kind: 'product' },
  { id: 'wholesale', label: 'Wholesale', icon: 'warehouse', query: '', kind: 'wholesale' },
  { id: 'electrician', label: 'Electrician', icon: 'bolt', query: 'electrician', kind: 'service' },
  { id: 'ac_repair', label: 'AC Care', icon: 'ac_unit', query: 'ac_repair', kind: 'service' },
  { id: 'plumber', label: 'Plumber', icon: 'plumbing', query: 'plumber', kind: 'service' },
  { id: 'courier', label: 'Courier', icon: 'local_shipping', query: '', kind: 'courier' },
];

interface CategoryStoriesProps {
  activeId: string;
  onSelect: (story: StoryItem) => void;
}

export function CategoryStories({ activeId, onSelect }: CategoryStoriesProps) {
  return (
    <div className="stories-strip" role="list" aria-label="Business categories">
      {CITY_STORIES.map((s) => (
        <button
          key={s.id}
          className={`story-item ${activeId === s.id ? 'active' : ''}`}
          onClick={() => onSelect(s)}
        >
          <div className={`story-ring ${activeId === s.id ? 'active' : ''}`}>
            <div className="story-inner">
              <span className="material-symbols-rounded">{s.icon}</span>
            </div>
          </div>
          <span className="story-label">{s.label}</span>
        </button>
      ))}
    </div>
  );
}
