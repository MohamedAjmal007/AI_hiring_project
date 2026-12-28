import { Plus, X } from 'lucide-react';
import { useId, useState, type KeyboardEvent } from 'react';
import { cn } from '../../utils';
import { Button } from './Button';

export function SkillTagInput({
  label,
  value,
  onChange,
  placeholder = 'Add a skill (e.g. React, Python)',
  error,
  hint,
  required,
}: {
  label: string;
  value: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  error?: string;
  hint?: string;
  required?: boolean;
}) {
  const [draft, setDraft] = useState('');
  const inputId = useId();

  const addSkill = () => {
    const cleaned = draft.trim();
    if (!cleaned) return;
    const exists = value.some((s) => s.toLowerCase() === cleaned.toLowerCase());
    if (!exists) {
      onChange([...value, cleaned]);
    }
    setDraft('');
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addSkill();
    }
  };

  const removeSkill = (skill: string) => {
    onChange(value.filter((item) => item !== skill));
  };

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-sm font-medium text-text">
        {label}
        {required && <span className="ml-1 text-danger" aria-hidden="true">*</span>}
      </label>
      <div className="flex gap-2">
        <input
          id={inputId}
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          className={cn(
            'h-10 flex-1 rounded-[8px] border border-border bg-surface px-3.5 text-sm text-text placeholder:text-text-subtle focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20',
            error && 'border-danger',
          )}
        />
        <Button
          type="button"
          variant="outline"
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={addSkill}
        >
          Add
        </Button>
      </div>
      {value.length > 0 && (
        <div className="mt-1 flex flex-wrap gap-2">
          {value.map((skill) => (
            <span
              key={skill}
              className="inline-flex items-center gap-1.5 rounded-full border border-primary-border bg-primary-soft px-3 py-1 text-xs font-medium text-primary"
            >
              {skill}
              <button
                type="button"
                onClick={() => removeSkill(skill)}
                aria-label={`Remove ${skill}`}
                className="cursor-pointer rounded-full p-0.5 hover:bg-primary/15"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
      )}
      {error ? (
        <p className="text-xs font-medium text-danger" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-text-subtle">{hint}</p>
      ) : null}
    </div>
  );
}
