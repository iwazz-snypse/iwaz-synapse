import { useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './layouts/AppLayout';
import { useTheme } from './hooks/useTheme';
import { initialNotifications } from './mocks/notifications.mock';
import {
  AiWorkspacePageV2,
  DashboardPageV2,
  DeveloperSupportPageV2,
  InfrastructurePageV2,
  MyPageV2,
  NotificationsPageV2,
  SchedulePageV2,
  WikiPageV2
} from './pages/SynapsePages';

export function App() {
  const { theme, themePreference, setThemePreference, toggleTheme } = useTheme();
  const [notifications, setNotifications] = useState(initialNotifications);
  const markRead = (id: number) => setNotifications((items) => items.map((item) => item.id === id ? { ...item, read: true } : item));
  const markAllRead = () => setNotifications((items) => items.map((item) => ({ ...item, read: true })));

  return (
    <Routes>
      <Route element={<AppLayout theme={theme} themePreference={themePreference} onThemeChange={setThemePreference} notifications={notifications} onMarkRead={markRead} onMarkAllRead={markAllRead} />}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPageV2 />} />
        <Route path="/schedule" element={<SchedulePageV2 />} />
        <Route path="/infrastructure" element={<InfrastructurePageV2 />} />
        <Route path="/wiki" element={<WikiPageV2 />} />
        <Route path="/ai-workspace" element={<AiWorkspacePageV2 />} />
        <Route path="/developer-support" element={<DeveloperSupportPageV2 />} />
        <Route path="/notifications" element={<NotificationsPageV2 notifications={notifications} onMarkRead={markRead} onMarkAllRead={markAllRead} />} />
        <Route path="/my-page" element={<MyPageV2 theme={theme} onToggleTheme={toggleTheme} />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Route>
    </Routes>
  );
}
