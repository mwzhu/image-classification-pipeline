'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { PanelRightClose, PanelRightOpen, Home } from 'lucide-react';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  {
    id: 'listings',
    label: 'Listings',
    href: '/',
    Icon: Home,
  },
];

interface SidebarProps {
  title?: string;
}

export default function Sidebar({ title }: SidebarProps) {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <div
      className={cn(
        'flex shrink-0 flex-col justify-between border-r border-border bg-card transition-all duration-300 ease-in-out',
        isCollapsed ? 'w-16' : 'w-64',
        'h-screen py-6 pr-px',
      )}
    >
      <div className="flex flex-col gap-3">
        <div
          className={cn(
            'flex items-center justify-between self-stretch',
            isCollapsed ? 'flex-col gap-4 px-2' : 'px-4',
          )}
        >
          {!isCollapsed && (
            <span className="text-lg font-semibold text-foreground">
              {title ?? 'House Listings'}
            </span>
          )}
          <button
            onClick={() => setIsCollapsed((v) => !v)}
            className="flex items-center justify-center rounded p-1 transition-colors hover:bg-muted"
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {isCollapsed ? (
              <PanelRightClose className="h-4 w-4 text-muted-foreground" />
            ) : (
              <PanelRightOpen className="h-4 w-4 text-muted-foreground" />
            )}
          </button>
        </div>

        <div className="flex flex-col gap-1 pt-4">
          {NAV_ITEMS.map(({ id, label, href, Icon }) => {
            const isActive = pathname === href || pathname.startsWith('/listings');

            return (
              <Link
                key={id}
                href={href}
                className={cn(
                  'flex items-center gap-2 border-l-4 py-3 pl-2 transition-colors hover:bg-muted',
                  isActive ? 'border-blue-600 bg-muted/60' : 'border-transparent',
                )}
              >
                <div className="flex h-6 w-6 items-center justify-center">
                  <Icon
                    className={cn(
                      'h-4 w-4',
                      isActive ? 'text-blue-600' : 'text-foreground',
                    )}
                  />
                </div>
                {!isCollapsed && (
                  <span
                    className={cn(
                      'text-base',
                      isActive ? 'text-blue-600' : 'text-foreground',
                    )}
                  >
                    {label}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
