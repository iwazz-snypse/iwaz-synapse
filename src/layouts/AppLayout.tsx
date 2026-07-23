import {
  Bell,
  BookOpenText,
  Bot,
  CalendarDays,
  Check,
  ChevronDown,
  Code2,
  LayoutDashboard,
  Menu,
  Monitor,
  Moon,
  Network,
  Sun,
  UserRound,
  X
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Drawer, StatusBadge } from '../components/ui';
import type { Theme, ThemePreference } from '../hooks/useTheme';
import type { NotificationItem } from '../types';

const navItems = [
  { path: '/dashboard', label: '대시보드', icon: LayoutDashboard },
  { path: '/schedule', label: '일정·회의록', icon: CalendarDays },
  { path: '/infrastructure', label: '인프라 관리', icon: Network },
  { path: '/wiki', label: '사내위키', icon: BookOpenText },
  { path: '/ai-workspace', label: 'AI 워크스페이스', icon: Bot },
  { path: '/developer-support', label: '개발 지원', icon: Code2 }
];

const themeLabels: Record<ThemePreference, string> = {
  light: 'Light',
  dark: 'Dark',
  system: 'System'
};

export function AppLayout({
  theme,
  themePreference,
  onThemeChange,
  notifications,
  onMarkRead,
  onMarkAllRead
}: {
  theme: Theme;
  themePreference: ThemePreference;
  onThemeChange: (preference: ThemePreference) => void;
  notifications: NotificationItem[];
  onMarkRead: (id: number) => void;
  onMarkAllRead: () => void;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const navigate = useNavigate();
  const unread = notifications.filter((item) => !item.read).length;
  const ThemeIcon = theme === 'dark' ? Moon : Sun;
  const themeOptions: Array<{
    value: ThemePreference;
    label: string;
    description: string;
    icon: typeof Sun;
  }> = [
    { value: 'light', label: 'Light', description: '밝음', icon: Sun },
    { value: 'dark', label: 'Dark', description: '어두움', icon: Moon },
    {
      value: 'system',
      label: 'System',
      description: `시스템 설정 · 현재 ${theme === 'dark' ? '어두움' : '밝음'}`,
      icon: Monitor
    }
  ];

  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        setThemeOpen(false);
        setNotificationsOpen(false);
        setUserOpen(false);
      }
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, []);

  const openNotification = (item: NotificationItem) => {
    onMarkRead(item.id);
    setNotificationsOpen(false);
    navigate(item.href);
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header__top">
          <button
            className="mobile-menu-button"
            onClick={() => setMobileOpen((value) => !value)}
            aria-label="메인 메뉴 열기"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X /> : <Menu />}
          </button>
          <NavLink to="/dashboard" className="brand brand--image" aria-label="IWaz Synapse 대시보드">
            <img src="/iwaz-synapse-logo.png" alt="IWaz Synapse" />
          </NavLink>
          <div className="header-actions">
            <div className="theme-menu-wrap">
              <button
                className="theme-trigger"
                onClick={() => {
                  setThemeOpen((value) => !value);
                  setUserOpen(false);
                }}
                aria-label={`테마 선택, 현재 ${themeLabels[themePreference]}`}
                aria-haspopup="menu"
                aria-expanded={themeOpen}
              >
                <ThemeIcon aria-hidden="true" />
                <span>{themeLabels[themePreference]}</span>
                <ChevronDown className={themeOpen ? 'is-rotated' : ''} aria-hidden="true" />
              </button>
              {themeOpen && (
                <div className="theme-popover" role="menu" aria-label="화면 테마">
                  {themeOptions.map(({ value, label, description, icon: Icon }) => (
                    <button
                      key={value}
                      role="menuitemradio"
                      aria-checked={themePreference === value}
                      className={themePreference === value ? 'is-selected' : ''}
                      onClick={() => {
                        onThemeChange(value);
                        setThemeOpen(false);
                      }}
                    >
                      <Icon aria-hidden="true" />
                      <span className="theme-option__copy">
                        <strong>{label}</strong>
                        <small>{description}</small>
                      </span>
                      {themePreference === value && <Check className="theme-option__check" aria-hidden="true" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button
              className="icon-button notification-trigger"
              onClick={() => setNotificationsOpen(true)}
              aria-label={`알림 ${unread}개`}
            >
              <Bell />{unread > 0 && <span>{unread}</span>}
            </button>
            <button
              className="my-page-trigger"
              onClick={() => {
                setUserOpen((value) => !value);
                setThemeOpen(false);
              }}
              aria-label="마이페이지"
              aria-expanded={userOpen}
            >
              <UserRound aria-hidden="true" /><span>마이페이지</span>
            </button>
            {userOpen && (
              <div className="user-popover">
                <p><strong>김가상 선임</strong><span>화면 검증용 가상 사용자</span></p>
                <button onClick={() => { navigate('/my-page'); setUserOpen(false); }}>
                  <UserRound size={16} /> 마이페이지로 이동
                </button>
              </div>
            )}
          </div>
        </div>
        <div className="app-header__nav-row">
          <nav className={`main-nav ${mobileOpen ? 'is-open' : ''}`} aria-label="주 메뉴">
            {navItems.map(({ path, label, icon: Icon }) => (
              <NavLink key={path} to={path} onClick={() => setMobileOpen(false)}>
                <Icon size={17} aria-hidden="true" /><span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className="page-container"><Outlet /></main>
      <Drawer title="알림 센터" open={notificationsOpen} onClose={() => setNotificationsOpen(false)}>
        <div className="drawer-toolbar"><span>읽지 않음 {unread}개</span><button className="text-button" onClick={onMarkAllRead}>모두 읽음</button></div>
        <div className="notification-list">
          {notifications.map((item) => (
            <button key={item.id} className={`notification-item ${item.read ? '' : 'is-unread'}`} onClick={() => openNotification(item)}>
              <span className={`notification-dot notification-dot--${item.severity}`} />
              <span><strong>{item.title}</strong><small>{item.description}</small><em>{item.time}</em></span>
            </button>
          ))}
        </div>
        <button className="button button--secondary button--full" onClick={() => { navigate('/notifications'); setNotificationsOpen(false); }}>전체 알림 보기</button>
      </Drawer>
      <div className="prototype-label"><StatusBadge tone="info">FRONTEND PROTOTYPE</StatusBadge><span>모든 정보는 가상 샘플입니다.</span></div>
    </div>
  );
}
