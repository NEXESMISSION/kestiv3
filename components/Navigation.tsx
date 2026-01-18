'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Calendar, History, Settings, TrendingUp } from 'lucide-react';

const navItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/entry', label: 'Daily Entry', icon: Calendar },
  { href: '/history', label: 'History', icon: History },
  { href: '/projections', label: 'Projections', icon: TrendingUp },
  { href: '/settings', label: 'Settings', icon: Settings },
];

export default function Navigation() {
  const pathname = usePathname();

  return (
    <nav className="hidden md:flex w-64 bg-white border-r border-neutral-200 p-6 flex-col">
      <h1 className="text-xl md:text-2xl font-bold text-neutral-900 mb-8">Daily Tracker</h1>
      <ul className="space-y-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={`flex items-center gap-3 ${
                  isActive ? 'nav-link-active' : 'nav-link'
                }`}
              >
                <Icon size={20} />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

