import { Upload } from 'lucide-react';

interface HeaderProps {
  onTriggerUpload: () => void;
}

export function Header({ onTriggerUpload }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 glass-surface border-b border-slate-200/80">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        <a
          href="#scanner"
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700 rounded-sm"
        >
          StrukLens
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          <a
            href="#scanner"
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 py-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700 rounded-sm"
          >
            Scanner
          </a>
          <a
            href="#splitter"
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 py-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700 rounded-sm"
          >
            Bill Splitter
          </a>
          <a
            href="#dashboard"
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 py-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700 rounded-sm"
          >
            Daily Expense
          </a>
          <a
            href="#saved-log"
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 py-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700 rounded-sm"
          >
            Saved Log
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onTriggerUpload}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 active:bg-slate-950 transition-colors whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>Upload Receipt</span>
          </button>
        </div>
      </div>
    </header>
  );
}
