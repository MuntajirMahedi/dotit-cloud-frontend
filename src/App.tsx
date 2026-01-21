/**
 * App - Root Application Component
 *
 * Sets up the application with:
 * - React Router with code splitting
 * - Context providers (Auth, Workspace, Permission, Socket)
 * - Global error boundary
 * - Animation providers (Confetti, Toast)
 *
 * @validates Requirements 24.1, 24.8, 26.1
 */

import { RouterProvider } from 'react-router-dom';
import { router } from '@/routes';
import { AuthProvider } from '@/contexts/AuthContext';
import { WorkspaceProvider } from '@/contexts/WorkspaceContext';
import { PermissionProvider } from '@/contexts/PermissionContext';
import { SocketProvider } from '@/contexts/SocketContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { GlobalErrorBoundary } from '@/components/error/GlobalErrorBoundary';
import { ConfettiProvider } from '@/components/common/Confetti';
import { ToastProvider } from '@/components/common/Toast';

function App() {
  return (
    <GlobalErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <ConfettiProvider>
            <AuthProvider>
              <WorkspaceProvider>
                <PermissionProvider>
                  <SocketProvider>
                    <RouterProvider router={router} />
                  </SocketProvider>
                </PermissionProvider>
              </WorkspaceProvider>
            </AuthProvider>
          </ConfettiProvider>
        </ToastProvider>
      </ThemeProvider>
    </GlobalErrorBoundary>
  );
}

export default App;
