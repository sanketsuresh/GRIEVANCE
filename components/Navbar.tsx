import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import ThemeToggle from './ThemeToggle';

const links = [
  { href: '/', label: 'Home' },
  { href: '/complaint', label: 'File a Complaint' },
  { href: '/track', label: 'Track' },
  { href: '/admin', label: 'Admin' },
];

export default function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white/95 shadow-sm backdrop-blur dark:border-gray-800 dark:bg-gray-950/95">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8"
      >
        <Link href="/" className="group inline-flex items-center gap-2 text-lg font-bold text-primary-700 transition-transform duration-200 hover:scale-[1.03] dark:text-primary-500">
          <ShieldCheck className="h-6 w-6 transition-transform duration-300 group-hover:rotate-6" aria-hidden="true" />
          <span>GrievanceGo</span>
        </Link>
        <div className="flex items-center gap-3 sm:gap-6">
          <div className="flex items-center gap-3 text-sm font-medium text-gray-700 dark:text-gray-200 sm:gap-5">
            {links.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className="relative py-1 transition-colors hover:text-primary-600 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:origin-left after:scale-x-0 after:rounded-full after:bg-primary-500 after:transition-transform after:duration-200 hover:after:scale-x-100 dark:hover:text-primary-400"
              >
                {label}
              </Link>
            ))}
          </div>
          <ThemeToggle />
        </div>
      </nav>
    </header>
  );
}
