'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const NAV = [
  { href: '/', label: 'Dashboard' },
  { href: '/users', label: 'Users' },
  { href: '/devices', label: 'Devices' },
  { href: '/schedules', label: 'Schedules' },
  { href: '/notify', label: 'Notify' },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex min-h-screen w-56 flex-col bg-gray-900 text-gray-200">
      <div className="border-b border-gray-800 px-4 py-5">
        <div className="text-base font-bold">Sadab Dhrubo</div>
        <div className="text-xs text-gray-400">Admin panel</div>
      </div>
      <nav className="flex flex-col gap-1 p-3">
        {NAV.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`rounded-lg px-3 py-2.5 text-sm no-underline ${
                active ? 'bg-gray-800 text-white' : 'text-gray-300 hover:bg-gray-800/60'
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
