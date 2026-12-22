import React, { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import {
  Compass,
  Globe2,
  LayoutDashboard,
  MapPin,
  Menu,
  MessageSquareText,
  Scale,
  Sparkles,
  Award,
  ClipboardCheck,
  X,
} from 'lucide-react'
import { useApp } from '../context/AppContext'

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Globe2, end: true },
  { to: '/explore', label: 'Explore', icon: Compass },
  { to: '/assistant', label: 'AI Counselor', icon: MessageSquareText },
  { to: '/recommendations', label: 'Matches', icon: Sparkles },
  { to: '/map', label: 'Map', icon: MapPin },
  { to: '/scholarships', label: 'Scholarships', icon: Award },
  { to: '/compare', label: 'Compare', icon: Scale },
  { to: '/applications', label: 'Tracker', icon: ClipboardCheck },
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
]

export default function Navbar() {
  const { compareIds, recommendations, profile } = useApp()
  const [open, setOpen] = useState(false)

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 glass-panel">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-indigo-500 text-white shadow-sm transition-transform group-hover:scale-105">
            <Globe2 className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <span className="font-display text-base font-bold tracking-tight text-slate-900">
              University Finder
            </span>
            <span className="ml-1.5 rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-700">
              Global
            </span>
          </div>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden lg:flex items-center gap-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `relative flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
              {label === 'Compare' && compareIds.length > 0 && (
                <span className="ml-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-600 px-1 text-[10px] font-bold text-white">
                  {compareIds.length}
                </span>
              )}
              {label === 'Matches' && recommendations.length > 0 && (
                <span className="ml-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-emerald-600 px-1 text-[10px] font-bold text-white">
                  {recommendations.length}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            to="/assistant"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-600"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {profile?.full_name ? `Hi, ${profile.full_name.split(' ')[0]}` : 'Ask AI'}
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 lg:hidden"
            aria-label="Toggle menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden">
          <div className="grid grid-cols-2 gap-1.5">
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold ${
                    isActive
                      ? 'bg-brand-50 text-brand-700'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`
                }
              >
                <Icon className="h-4 w-4" />
                {label}
              </NavLink>
            ))}
          </div>
        </div>
      )}
    </header>
  )
}
