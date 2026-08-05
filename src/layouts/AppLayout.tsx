import {
  Bell, BookOpenText, Check, ChevronDown, Code2, LayoutDashboard,
  Menu, Monitor, Moon, Network, PanelLeftClose, PanelLeftOpen, Sun, UserRound, Workflow, X
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Drawer } from '../components/ui';
import type { Theme, ThemePreference } from '../hooks/useTheme';
import type { NotificationItem } from '../types';

const navGroups = [
  { label: '대시보드', path: '/dashboard', icon: LayoutDashboard },
  { label: '인프라', path: '/infrastructure', icon: Network },
  { label: '사내 위키', path: '/wiki', icon: BookOpenText },
  { label: '워크스페이스', path: '/workspace', icon: Workflow },
  { label: '개발 지원', path: '/developer-support', icon: Code2 }
] as const;

const themeLabels: Record<ThemePreference, string> = { light: 'Light', dark: 'Dark', system: 'System' };
const sidebarStorageKey = 'iwaz-sidebar-collapsed';

function initialSidebarCollapsed() {
  if (typeof window === 'undefined') return false;
  const stored = window.localStorage.getItem(sidebarStorageKey);
  return stored === 'true' ? true : stored === 'false' ? false : false;
}

export function AppLayout({ theme, themePreference, onThemeChange, notifications, onMarkRead, onMarkAllRead }: {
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
  const [sidebarCollapsed, setSidebarCollapsed] = useState(initialSidebarCollapsed);
  const navigate = useNavigate();
  const unread = notifications.filter((item) => !item.read).length;
  const ThemeIcon = theme === 'dark' ? Moon : Sun;
  const themeOptions = [
    { value: 'light' as const, label: 'Light', description: '밝음', icon: Sun },
    { value: 'dark' as const, label: 'Dark', description: '어두움', icon: Moon },
    { value: 'system' as const, label: 'System', description: `시스템 설정 · 현재 ${theme === 'dark' ? '어두움' : '밝음'}`, icon: Monitor }
  ];

  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setMobileOpen(false); setThemeOpen(false); setNotificationsOpen(false); setUserOpen(false); }
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, []);

  const openNotification = (item: NotificationItem) => {
    onMarkRead(item.id);
    setNotificationsOpen(false);
    navigate(item.href);
  };

  const toggleSidebar = () => {
    setSidebarCollapsed((value) => {
      const next = !value;
      window.localStorage.setItem(sidebarStorageKey, String(next));
      return next;
    });
  };

  return (
    <div className={`app-shell app-shell--sidebar ${sidebarCollapsed ? 'is-sidebar-collapsed' : ''}`}>
      <aside className={`app-sidebar ${mobileOpen ? 'is-open' : ''}`}>
        <div className="sidebar-brand-row">
          <Link to="/dashboard" className="sidebar-brand" aria-label="IWaz Synapse 대시보드">
            <img className="sidebar-brand__full" src="/iwaz-synapse-logo.png" alt="IWaz Synapse" />
            <span className="sidebar-brand__symbol" aria-hidden="true">IW</span>
          </Link>
          <button
            className="sidebar-collapse-button"
            onClick={toggleSidebar}
            title={sidebarCollapsed ? '내비게이션 펼치기' : '내비게이션 접기'}
            aria-label={sidebarCollapsed ? '내비게이션 펼치기' : '내비게이션 접기'}
            aria-expanded={!sidebarCollapsed}
          >
            {sidebarCollapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
          </button>
        </div>
        <nav className="side-nav" aria-label="주 메뉴">
          {navGroups.map(({ label, path, icon: Icon }) => (
            <div className="side-nav__group" key={path}>
              <NavLink data-label={label} end={path === '/dashboard'} to={path} onClick={() => setMobileOpen(false)} className={({ isActive }) => isActive ? 'is-active' : ''}>
                <Icon size={21}/><span className="side-nav__label">{label}</span><span className="side-nav__tooltip" role="tooltip" aria-hidden="true">{label}</span>
              </NavLink>
            </div>
          ))}
        </nav>
      </aside>
      <header className="app-header app-header--compact">
        <div className="app-header__top">
          <button className="mobile-menu-button" onClick={() => setMobileOpen((value) => !value)} aria-label="주 메뉴 열기" aria-expanded={mobileOpen}>{mobileOpen ? <X /> : <Menu />}</button>
          <Link to="/dashboard" className="mobile-brand" aria-label="IWaz Synapse 대시보드"><img src="/iwaz-synapse-logo.png" alt="IWaz Synapse" /></Link>
          <div className="header-actions">
            <div className="theme-menu-wrap">
              <button className="theme-trigger" onClick={() => { setThemeOpen((value) => !value); setUserOpen(false); }} aria-label={`테마 선택, 현재 ${themeLabels[themePreference]}`} aria-haspopup="menu" aria-expanded={themeOpen}>
                <ThemeIcon aria-hidden="true"/><span>{themeLabels[themePreference]}</span><ChevronDown className={themeOpen ? 'is-rotated' : ''}/>
              </button>
              {themeOpen && <div className="theme-popover" role="menu" aria-label="화면 테마">{themeOptions.map(({ value, label, description, icon: Icon }) => (
                <button key={value} role="menuitemradio" aria-checked={themePreference === value} className={themePreference === value ? 'is-selected' : ''} onClick={() => { onThemeChange(value); setThemeOpen(false); }}>
                  <Icon/><span className="theme-option__copy"><strong>{label}</strong><small>{description}</small></span>{themePreference === value && <Check className="theme-option__check"/>}
                </button>
              ))}</div>}
            </div>
            <button className="icon-button notification-trigger" onClick={() => setNotificationsOpen(true)} aria-label={`알림 ${unread}개`}><Bell/>{unread > 0 && <span>{unread}</span>}</button>
            <button className="my-page-trigger" onClick={() => { setUserOpen((value) => !value); setThemeOpen(false); }} aria-label="사용자 메뉴" aria-haspopup="menu" aria-expanded={userOpen}><UserRound/><span>사용자</span></button>
            {userOpen && <div className="user-popover" role="menu"><p><strong>사용자</strong><span>제품개발팀</span></p><button role="menuitem" onClick={() => { navigate('/my-page'); setUserOpen(false); }}><UserRound size={16}/> 마이페이지</button></div>}
          </div>
        </div>
      </header>
      {mobileOpen && <button className="sidebar-backdrop" aria-label="메뉴 닫기" onClick={() => setMobileOpen(false)}/>}
      <main className="main-shell"><div className="page-container"><Outlet/></div></main>
      <Drawer title="알림 센터" open={notificationsOpen} onClose={() => setNotificationsOpen(false)}>
        <div className="drawer-toolbar"><span>읽지 않음 {unread}개</span><button className="text-button" onClick={onMarkAllRead}>모두 읽음</button></div>
        <div className="notification-list">{notifications.map((item) => <button key={item.id} className={`notification-item ${item.read ? '' : 'is-unread'}`} onClick={() => openNotification(item)}><span className={`notification-dot notification-dot--${item.severity}`}/><span><strong>{item.title}</strong><small>{item.description}</small><em>{item.time}</em></span></button>)}</div>
        <button className="button button--secondary button--full" onClick={() => { navigate('/notifications'); setNotificationsOpen(false); }}>전체 알림 보기</button>
      </Drawer>
    </div>
  );
}
