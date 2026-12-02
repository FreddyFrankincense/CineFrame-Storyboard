import React, { useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { ModificationEntry } from '../types/studio';

interface ModificationLedgerProps {
  title?: string;
  subtitle?: string;
  categories: string[];
  placeholder: string;
  modifications: ModificationEntry[];
  onChange: (updated: ModificationEntry[]) => void;
}

export const ModificationLedger: React.FC<ModificationLedgerProps> = ({
  title = 'Applied Descriptions & Modifications',
  subtitle = 'Active entries are compiled into reference sheets and linked storyboard frames.',
  categories,
  placeholder,
  modifications,
  onChange,
}) => {
  const [selectedCategory, setSelectedCategory] = useState(categories[0] || 'General');
  const [draftText, setDraftText] = useState('');

  const activeCount = modifications.filter((m) => m.active).length;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftText.trim();
    if (!trimmed) return;
    const now = new Date();
    const timestamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;

    const next: ModificationEntry = {
      id: `mod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      category: selectedCategory,
      text: trimmed,
      active: true,
      createdAt: timestamp,
    };
    onChange([next, ...modifications]);
    setDraftText('');
  };

  const handleToggle = (id: string) => {
    onChange(
      modifications.map((item) =>
        item.id === id ? { ...item, active: !item.active } : item
      )
    );
  };

  const handleDelete = (id: string) => {
    onChange(modifications.filter((item) => item.id !== id));
  };

  return (
    <div className="border border-[#1F2330] bg-[#11131A] rounded-lg p-5 flex flex-col gap-4">
      <div className="flex items-start justify-between gap-4 border-b border-[#1F2330] pb-3">
        <div>
          <h4 className="font-display text-sm font-semibold text-neutral-100">{title}</h4>
          <p className="text-xs text-neutral-400 mt-0.5">{subtitle}</p>
        </div>
        <span className="font-mono text-xs text-neutral-400 tabular-nums whitespace-nowrap shrink-0">
          {activeCount} / {modifications.length} active
        </span>
      </div>

      <form onSubmit={handleAdd} className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            aria-label="Modification category"
            className="bg-[#090A0F] border border-[#252A3A] rounded-md px-2.5 py-2 text-xs text-neutral-200 focus:outline-none focus:border-amber-500/70"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            placeholder={placeholder}
            className="flex-1 min-w-[200px] bg-[#090A0F] border border-[#252A3A] rounded-md px-3 py-2 text-xs text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:border-amber-500/70"
          />
          <button
            type="submit"
            disabled={!draftText.trim()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium bg-amber-500 text-neutral-950 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Modification
          </button>
        </div>
      </form>

      {modifications.length === 0 ? (
        <div className="py-6 text-center border border-dashed border-[#232736] rounded-md px-4">
          <p className="text-xs text-neutral-400">
            No custom modifications applied yet. Add specific visual refinements above to layer onto the structured attributes.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-[#1F2330] max-h-[300px] overflow-y-auto pr-1">
          {modifications.map((entry) => (
            <li
              key={entry.id}
              className="py-3 first:pt-1 last:pb-1 flex items-start gap-3 group"
            >
              <button
                type="button"
                onClick={() => handleToggle(entry.id)}
                aria-label={entry.active ? 'Disable modification' : 'Enable modification'}
                className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center border transition-colors shrink-0 ${
                  entry.active
                    ? 'bg-amber-500 border-amber-500 text-neutral-950'
                    : 'bg-transparent border-neutral-600 text-transparent hover:border-neutral-400'
                }`}
              >
                <Check className="w-3 h-3 stroke-[3]" />
              </button>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 text-[11px] text-neutral-400 mb-0.5">
                  <span className={entry.active ? 'text-amber-400 font-medium' : 'text-neutral-500'}>
                    {entry.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-neutral-500">{entry.createdAt}</span>
                  <span aria-hidden="true">·</span>
                  <span className={entry.active ? 'text-emerald-400' : 'text-neutral-500'}>
                    {entry.active ? 'Applied' : 'Muted'}
                  </span>
                </div>
                <p
                  className={`text-xs leading-relaxed ${
                    entry.active ? 'text-neutral-200' : 'text-neutral-500 line-through'
                  }`}
                >
                  {entry.text}
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleDelete(entry.id)}
                aria-label="Remove modification"
                className="p-1.5 text-neutral-500 hover:text-red-400 transition-colors rounded shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
