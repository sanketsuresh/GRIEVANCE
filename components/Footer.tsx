import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3 lg:px-8">
        <div>
          <p className="text-lg font-bold text-gray-900 dark:text-gray-100">GrievanceGo</p>
          <p className="mt-2 max-w-sm text-sm text-gray-600 dark:text-gray-300">
            A transparent civic grievance demo that helps citizens submit concerns and follow their progress.
          </p>
        </div>
        <div>
          <h2 className="font-semibold text-gray-900 dark:text-gray-100">Quick navigation</h2>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm text-gray-600 dark:text-gray-300">
            <Link href="/" className="transition-colors hover:text-primary-600">Home</Link>
            <Link href="/complaint" className="transition-colors hover:text-primary-600">File a Complaint</Link>
            <Link href="/track" className="transition-colors hover:text-primary-600">Track a Complaint</Link>
            <Link href="/admin" className="transition-colors hover:text-primary-600">Admin</Link>
          </div>
        </div>
        <div>
          <p className="text-sm text-gray-600 dark:text-gray-300">
            Demo portal: use sample data for demonstration only. Do not submit sensitive personal information.
          </p>
          <p className="mt-3 text-sm font-medium text-gray-800 dark:text-gray-200">
            Built with Next.js, MongoDB, OpenAI API &amp; JWT
          </p>
        </div>
      </div>
      <div className="border-t border-gray-200 px-4 py-4 text-center text-xs text-gray-500 dark:border-gray-800 dark:text-gray-400">
        © {new Date().getFullYear()} GrievanceGo civic demo
      </div>
    </footer>
  );
}
