import { UploadCloud } from 'lucide-react';
import { useId, useRef, useState, type DragEvent } from 'react';
import { cn } from '../../utils';

export function FileDropzone({
  accept = '.pdf,.docx',
  maxSizeLabel = 'PDF or DOCX up to 5 MB',
  onFileSelected,
  isUploading = false,
}: {
  accept?: string;
  maxSizeLabel?: string;
  onFileSelected: (file: File) => void;
  isUploading?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const [isDragging, setIsDragging] = useState(false);

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFileSelected(file);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      className={cn(
        'flex flex-col items-center justify-center rounded-[12px] border-2 border-dashed px-6 py-10 text-center transition-colors',
        isDragging
          ? 'border-primary bg-primary-soft'
          : 'border-border-strong bg-bg-page hover:border-primary/60',
      )}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-surface text-primary shadow-xs">
        <UploadCloud className="h-6 w-6" aria-hidden="true" />
      </div>
      <p className="mt-4 text-sm font-semibold text-text">
        {isUploading ? 'Uploading and parsing resume...' : 'Drag and drop your resume here'}
      </p>
      <p className="mt-1 text-xs text-text-muted">{maxSizeLabel}</p>
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={accept}
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            onFileSelected(file);
            e.target.value = '';
          }
        }}
      />
      <button
        type="button"
        disabled={isUploading}
        onClick={() => inputRef.current?.click()}
        className="mt-4 inline-flex h-10 cursor-pointer items-center justify-center rounded-[8px] border border-border bg-surface px-4 text-sm font-medium text-text shadow-xs transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
      >
        Browse files
      </button>
    </div>
  );
}
