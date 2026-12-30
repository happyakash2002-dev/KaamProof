import React, { useState } from 'react';
import { Bell, LogOut, Menu, X, Check } from 'lucide-react';
import { NotificationDoc, UserRole, formatIST } from '../types/kaamproof';
import { PWAInstallButton } from './PWAInstallButton';

export interface NavItem {
  id: string;
  label: string;
  shortLabel?: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface AppShellProps {
  portalName: string;
  activePortal: UserRole;
  isSuperAdmin: boolean;
  onSwitchPortal: (role: UserRole) => void;
  navItems: NavItem[];
  activeTab: string;
  onSelectTab: (id: string) => void;
  userEmail: string;
  userDisplayName: string;
  notifications: NotificationDoc[];
  onMarkRead: (id: string) => void;
  onSignOut: () => void;
  onReconnectCalendar?: () => void;
  calendarConnected: boolean;
  children: React.ReactNode;
}

const PORTAL_OPTIONS: Array<{ role: UserRole; label: string }> = [
  { role: 'super_admin', label: 'Super Admin' },
  { role: 'candidate', label: 'Candidate' },
  { role: 'employer_owner', label: 'Employer' },
  { role: 'training_partner', label: 'Training Partner' },
  { role: 'evaluator', label: 'Evaluator' },
];

export const AppShell: React.FC<AppShellProps> = ({
  portalName,
  activePortal,
  isSuperAdmin,
  onSwitchPortal,
  navItems,
  activeTab,
  onSelectTab,
  userEmail,
  userDisplayName,
  notifications,
  onMarkRead,
  onSignOut,
  onReconnectCalendar,
  calendarConnected,
  children,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const activeNav = navItems.find((n) => n.id === activeTab);
  const mobileBottomItems = navItems.slice(0, 5);

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-[#142B4A] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-[#142B4A] text-white sticky top-0 h-screen">
        <div className="px-6 h-16 flex items-center border-b border-white/10">
          <span className="text-lg font-extrabold tracking-tight text-white">KaamProof</span>
        </div>

        <div className="px-4 py-4 border-b border-white/10">
          <p className="text-[11px] font-medium text-slate-300 px-2">{portalName}</p>
          {isSuperAdmin && (
            <label className="block mt-2">
              <span className="sr-only">Switch portal view</span>
              <select
                value={activePortal}
                onChange={(e) => onSwitchPortal(e.target.value as UserRole)}
                className="w-full rounded-lg bg-white/10 border border-white/15 px-2.5 py-1.5 text-xs font-medium text-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              >
                {PORTAL_OPTIONS.map((opt) => (
                  <option key={opt.role} value={opt.role} className="text-[#142B4A]">
                    View: {opt.label}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Primary">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#2563EB] text-white'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="px-2">
            <p className="text-xs font-semibold text-white truncate">{userDisplayName}</p>
            <p className="text-[11px] text-slate-300 truncate">{userEmail}</p>
          </div>
          <button
            onClick={onSignOut}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#142B4A]/50" onClick={() => setDrawerOpen(false)} />
          <div className="relative w-72 max-w-[85vw] bg-[#142B4A] text-white h-full flex flex-col z-10">
            <div className="px-5 h-14 flex items-center justify-between border-b border-white/10">
              <span className="text-base font-extrabold">KaamProof</span>
              <button onClick={() => setDrawerOpen(false)} className="p-2 text-slate-200 cursor-pointer" aria-label="Close menu">
                <X className="w-5 h-5" />
              </button>
            </div>
            {isSuperAdmin && (
              <div className="px-4 py-3 border-b border-white/10">
                <select
                  value={activePortal}
                  onChange={(e) => {
                    onSwitchPortal(e.target.value as UserRole);
                    setDrawerOpen(false);
                  }}
                  className="w-full rounded-lg bg-white/10 border border-white/15 px-3 py-2 text-xs text-white"
                >
                  {PORTAL_OPTIONS.map((opt) => (
                    <option key={opt.role} value={opt.role} className="text-[#142B4A]">
                      View: {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      onSelectTab(item.id);
                      setDrawerOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium ${
                      active ? 'bg-[#2563EB] text-white' : 'text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-white/10">
              <p className="text-xs font-semibold truncate">{userDisplayName}</p>
              <p className="text-[11px] text-slate-300 truncate mb-3">{userEmail}</p>
              <button
                onClick={onSignOut}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-white/10 text-xs font-semibold"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact sticky top header (56px mobile, 64px desktop) */}
        <header className="sticky top-0 z-30 h-14 lg:h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 md:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#142B4A] hover:bg-slate-100 cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-slate-500 truncate flex items-center gap-2">
              <span className="hidden sm:inline">{portalName}</span>
              <span className="hidden sm:inline text-slate-300">/</span>
              <span className="font-bold text-[#142B4A] truncate">{activeNav?.label || portalName}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton compact />
            {!calendarConnected && onReconnectCalendar && (
              <button
                onClick={onReconnectCalendar}
                className="hidden sm:inline-flex items-center px-3 py-1.5 rounded-lg border border-teal-200 bg-teal-50/70 text-xs font-semibold text-[#0D9488] hover:bg-teal-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Connect Calendar
              </button>
            )}
            <div className="relative">
              <button
                onClick={() => setNotifOpen((o) => !o)}
                className="relative min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-slate-200 text-[#142B4A] hover:bg-slate-50 cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#2563EB] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="fixed sm:absolute right-4 sm:right-0 top-16 sm:top-12 w-[calc(100vw-2rem)] sm:w-80 bg-white border border-slate-200 rounded-xl shadow-lg z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                    <span className="text-sm font-bold text-[#142B4A]">Notifications</span>
                    <button onClick={() => setNotifOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer" aria-label="Close notifications">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <p className="p-4 text-xs text-slate-500 text-center">No notifications yet.</p>
                    ) : (
                      notifications.slice(0, 12).map((n) => (
                        <div key={n.id} className={`p-3.5 text-xs ${n.read ? 'bg-white' : 'bg-blue-50/40'}`}>
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-semibold text-[#142B4A]">{n.title}</p>
                            {!n.read && (
                              <button
                                onClick={() => onMarkRead(n.id)}
                                className="text-[#0D9488] hover:underline shrink-0 cursor-pointer inline-flex items-center gap-0.5"
                              >
                                <Check className="w-3 h-3" /> Read
                              </button>
                            )}
                          </div>
                          <p className="mt-1 text-slate-600 leading-relaxed">{n.body}</p>
                          <p className="mt-1 text-[11px] text-slate-400 font-mono">{formatIST(n.createdAt)}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Scrollable Viewport */}
        <main className="flex-1 p-4 md:p-6 lg:p-8 pb-24 lg:pb-10 max-w-7xl w-full mx-auto">
          {children}
        </main>

        {/* Mobile Bottom Tab Bar (64px + safe area) */}
        <nav
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 pb-safe bg-white/95 backdrop-blur-md border-t border-slate-200 grid no-print"
          style={{ gridTemplateColumns: `repeat(${mobileBottomItems.length}, minmax(0, 1fr))` }}
          aria-label="Mobile navigation"
        >
          {mobileBottomItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`flex flex-col items-center justify-center min-h-[44px] text-[10px] font-medium transition-colors cursor-pointer ${
                  active ? 'text-[#2563EB]' : 'text-slate-500'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="mt-1 truncate max-w-[90%]">{item.shortLabel || item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
};
