import { useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './layouts/AppLayout';
import { useTheme } from './hooks/useTheme';
import { initialNotifications } from './mocks/notifications.mock';
import { AppDataProvider } from './providers/AppDataProvider';
import { WikiDataProvider } from './features/wiki/WikiDataProvider';
import { AutomationRequestDetailPage, DeveloperErrorFormPage, DeveloperPostDetailPage, ServerDetailPage, WikiDocumentDetailPage } from './views/DetailPages';
import {
  WorkspacePageV2,
  DashboardPageV2,
  DeveloperSupportPageV2,
  InfrastructurePageV2,
  MyPageV2,
  NotificationsPageV2,
  WikiPageV2
} from './views/SynapsePages';

export function App() {
  const { theme, themePreference, setThemePreference, toggleTheme } = useTheme();
  const [notifications, setNotifications] = useState(initialNotifications);
  const markRead = (id: number) => setNotifications((items) => items.map((item) => item.id === id ? { ...item, read: true } : item));
  const markAllRead = () => setNotifications((items) => items.map((item) => ({ ...item, read: true })));

  return (
    <AppDataProvider><WikiDataProvider><Routes>
      <Route element={<AppLayout theme={theme} themePreference={themePreference} onThemeChange={setThemePreference} notifications={notifications} onMarkRead={markRead} onMarkAllRead={markAllRead} />}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPageV2 />} />
        <Route path="/infrastructure" element={<InfrastructurePageV2 />} />
        <Route path="/infrastructure/servers/:serverId" element={<ServerDetailPage />} />
        <Route path="/wiki" element={<WikiPageV2 />} />
        <Route path="/wiki/documents/:documentId" element={<WikiDocumentDetailPage />} />
        <Route path="/workspace" element={<WorkspacePageV2 />} />
        <Route path="/workspace/requests/:requestId" element={<AutomationRequestDetailPage />} />
        <Route path="/developer-support" element={<DeveloperSupportPageV2 />} />
        <Route path="/developer-support/errors/new" element={<DeveloperErrorFormPage />} />
        <Route path="/developer-support/errors/:postId" element={<DeveloperPostDetailPage />} />
        <Route path="/notifications" element={<NotificationsPageV2 notifications={notifications} onMarkRead={markRead} onMarkAllRead={markAllRead} />} />
        <Route path="/my-page" element={<MyPageV2 theme={theme} onToggleTheme={toggleTheme} />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Route>
    </Routes></WikiDataProvider></AppDataProvider>
  );
}
