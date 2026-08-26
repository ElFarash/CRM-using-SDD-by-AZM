import { RouterProvider } from 'react-router-dom';
import { AuthProvider } from '../features/auth/AuthContext';
import { PortalAuthProvider } from '../features/portal/PortalAuthContext';
import { router } from './router';
import { ThemeProvider } from './ThemeProvider';

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <PortalAuthProvider>
          <RouterProvider router={router} />
        </PortalAuthProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
