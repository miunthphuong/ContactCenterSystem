import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, MessageSquare, Users, Ticket, Megaphone,
  Gift, BookOpen, BarChart3, Settings, ChevronLeft, ChevronRight,
  Bot, Brain, Globe, AlertCircle,
} from 'lucide-react';
import { cn } from '../utils/cn';
import { useAppSelector, useAppDispatch } from '../hooks';
import { toggleSidebar } from '../store/slices/uiSlice';
import Avatar from '../components/common/Avatar';

const navSections = [
  {
    title: 'Overview',
    items: [
      { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    ],
  },
  {
    title: 'Operations',
    items: [
      { to: '/customers', icon: Users, label: 'Customers' },
      { to: '/conversations', icon: MessageSquare, label: 'Conversations' },
      { to: '/tickets', icon: Ticket, label: 'Tickets' },
    ],
  },
  {
    title: 'Growth',
    items: [
      { to: '/campaigns', icon: Megaphone, label: 'Campaigns' },
      { to: '/loyalty', icon: Gift, label: 'Loyalty' },
    ],
  },
  {
    title: 'Resources',
    items: [
      { to: '/knowledge', icon: BookOpen, label: 'Knowledge Base', end: true },
      { to: '/knowledge/data-sources', icon: Globe, label: 'Chatbot Data' },
    ],
  },
  {
    title: 'Analytics',
    items: [
      { to: '/reports', icon: BarChart3, label: 'Reports', end: true },
      { to: '/reports/analyses', icon: Brain, label: 'AI Analyses' },
    ],
  },
  {
    title: 'Admin',
    items: [
      { to: '/system-health', icon: AlertCircle, label: 'System Health' },
    ],
  },
];

export default function Sidebar() {
  const dispatch = useAppDispatch();
  const collapsed = useAppSelector((s) => s.ui.sidebarCollapsed);
  const user = useAppSelector((s) => s.auth.user);

  return (
    <aside
      className={cn(
        'flex flex-col h-full bg-[#1a3c6e] text-white transition-all duration-300 ease-in-out relative',
        collapsed ? 'w-16' : 'w-64'
      )}
    >
      {/* Logo */}
      <div className="flex items-center h-16 px-4 border-b border-white/10 flex-shrink-0">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center flex-shrink-0">
            <Bot className="w-5 h-5 text-white" />
          </div>
          {!collapsed && (
            <div className="overflow-hidden">
              <span className="font-bold text-white text-base leading-tight block whitespace-nowrap">
                OmniCRM
              </span>
              <span className="text-white/50 text-xs whitespace-nowrap">
                Elevating Care
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 overflow-y-auto">
        <div className="px-2 space-y-4">
          {navSections.map(({ title, items }) => (
            <div key={title}>
              {!collapsed && (
                <div className="px-3 mb-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/35">
                    {title}
                  </p>
                </div>
              )}
              <ul className="space-y-1">
                {items.map(({ to, icon: Icon, label, end }) => (
                  <li key={to}>
                    <NavLink
                      to={to}
                      end={end}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-150 group',
                          isActive
                            ? 'bg-white/20 text-white'
                            : 'text-white/70 hover:bg-white/10 hover:text-white',
                          collapsed && 'justify-center px-2'
                        )
                      }
                      title={collapsed ? label : undefined}
                    >
                      <Icon className="w-5 h-5 flex-shrink-0" />
                      {!collapsed && (
                        <span className="text-sm font-medium truncate">{label}</span>
                      )}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </nav>

      {/* Bottom: Settings + User */}
      <div className="border-t border-white/10 p-2 space-y-1 flex-shrink-0">
        <NavLink
          to="/settings"
          className={({ isActive }) =>
            cn(
              'flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all',
              isActive
                ? 'bg-white/20 text-white'
                : 'text-white/70 hover:bg-white/10 hover:text-white',
              collapsed && 'justify-center px-2'
            )
          }
          title={collapsed ? 'Settings' : undefined}
        >
          <Settings className="w-5 h-5 flex-shrink-0" />
          {!collapsed && <span className="text-sm font-medium">Settings</span>}
        </NavLink>

        {user && (
          <div
            className={cn(
              'flex items-center gap-3 px-3 py-2.5 rounded-xl',
              collapsed && 'justify-center px-2'
            )}
          >
            <Avatar name={user.fullName} src={user.avatar} size="sm" />
            {!collapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">
                  {user.fullName}
                </p>
                <p className="text-xs text-white/50 truncate">{user.role}</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Collapse toggle */}
      <button
        onClick={() => dispatch(toggleSidebar())}
        className="absolute -right-3 top-20 w-6 h-6 bg-white border border-gray-200 rounded-full flex items-center justify-center shadow-md hover:bg-gray-50 transition-colors z-10"
      >
        {collapsed ? (
          <ChevronRight className="w-3.5 h-3.5 text-gray-600" />
        ) : (
          <ChevronLeft className="w-3.5 h-3.5 text-gray-600" />
        )}
      </button>
    </aside>
  );
}
