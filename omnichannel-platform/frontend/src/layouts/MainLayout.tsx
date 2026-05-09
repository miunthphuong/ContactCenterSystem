import { Outlet, useNavigate } from 'react-router-dom';
import { Bell, Search, LogOut, User, ChevronDown, MessageCircle, Ticket, Info } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import Sidebar from './Sidebar';
import Avatar from '../components/common/Avatar';
import { useAppDispatch, useAppSelector, useWebSocket } from '../hooks';
import { logout } from '../store/slices/authSlice';
import { markAllNotificationsRead } from '../store/slices/uiSlice';
import { formatRelativeTime } from '../utils/format';
import { cn } from '../utils/cn';

function NotifIcon({ notifType }: { notifType?: string }) {
  switch (notifType) {
    case 'NEW_CONVERSATION': return <MessageCircle className="w-3.5 h-3.5 text-blue-500 flex-shrink-0" />;
    case 'NEW_TICKET':       return <Ticket className="w-3.5 h-3.5 text-purple-500 flex-shrink-0" />;
    case 'NEW_MESSAGE':      return <MessageCircle className="w-3.5 h-3.5 text-green-500 flex-shrink-0" />;
    case 'CUSTOMER_REPLY':   return <MessageCircle className="w-3.5 h-3.5 text-orange-500 flex-shrink-0" />;
    default:                 return <Info className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />;
  }
}

export default function MainLayout() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector((s) => s.auth.user);
  const notifications = useAppSelector((s) => s.ui.notifications);
  const unreadCount = notifications.filter((n) => !n.read).length;

  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useWebSocket();

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setShowNotifications(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <Sidebar />

      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-gray-100 flex items-center justify-between px-6 flex-shrink-0 shadow-sm">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search customers, tickets..."
                className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Notifications */}
            <div className="relative" ref={notifRef}>
              <button
                onClick={() => {
                  setShowNotifications(!showNotifications);
                  if (!showNotifications) dispatch(markAllNotificationsRead());
                }}
                className="relative p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[10px] rounded-full flex items-center justify-center font-bold">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
              {showNotifications && (
                <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-xl shadow-xl border border-gray-100 z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
                    <h3 className="font-semibold text-gray-900 text-sm">Notifications</h3>
                    {notifications.length > 0 && (
                      <span className="text-xs text-gray-400">{unreadCount > 0 ? `${unreadCount} unread` : 'All read'}</span>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-gray-50">
                    {notifications.length === 0 ? (
                      <p className="text-sm text-gray-400 text-center py-8">
                        No notifications yet
                      </p>
                    ) : (
                      notifications.slice(0, 15).map((n) => {
                        const notifType = (n as { notifType?: string }).notifType;
                        const convId = (n as { conversationId?: string }).conversationId;
                        const ticketId = (n as { ticketId?: string }).ticketId;
                        const handleClick = () => {
                          if (convId) { setShowNotifications(false); navigate(`/conversations?id=${convId}`); }
                          else if (ticketId) { setShowNotifications(false); navigate(`/tickets/${ticketId}`); }
                        };
                        return (
                          <div
                            key={n.id}
                            onClick={(convId || ticketId) ? handleClick : undefined}
                            className={cn(
                              'px-4 py-3 text-sm hover:bg-gray-50 transition-colors flex gap-2.5 items-start',
                              !n.read && 'bg-blue-50/50',
                              (convId || ticketId) && 'cursor-pointer'
                            )}
                          >
                            <span className="mt-0.5"><NotifIcon notifType={notifType} /></span>
                            <div className="flex-1 min-w-0">
                              <p className="text-gray-800 text-xs leading-snug">{n.message}</p>
                              <p className="text-gray-400 text-[11px] mt-0.5">
                                {formatRelativeTime(n.createdAt)}
                              </p>
                            </div>
                            {!n.read && <span className="w-2 h-2 rounded-full bg-blue-500 flex-shrink-0 mt-1" />}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Menu */}
            <div className="relative" ref={userMenuRef}>
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-gray-100 transition-colors"
              >
                <Avatar name={user?.fullName || ''} src={user?.avatar} size="sm" />
                <div className="text-left hidden md:block">
                  <p className="text-sm font-medium text-gray-800 leading-tight">
                    {user?.fullName}
                  </p>
                  <p className="text-xs text-gray-400">{user?.role}</p>
                </div>
                <ChevronDown className="w-4 h-4 text-gray-400 hidden md:block" />
              </button>
              {showUserMenu && (
                <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-xl shadow-xl border border-gray-100 z-50 overflow-hidden py-1">
                  <button
                    onClick={() => { navigate('/profile'); setShowUserMenu(false); }}
                    className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    <User className="w-4 h-4 text-gray-400" />
                    Profile
                  </button>
                  <div className="border-t border-gray-100 my-1" />
                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
