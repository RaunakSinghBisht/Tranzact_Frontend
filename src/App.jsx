import { useAuth } from './context/AuthContext';
import LoadingScreen from './components/LoadingScreen';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';

export default function App() {
  const { isAuthenticated, isLoading } = useAuth();

  // Show branded loading screen while checking auth
  if (isLoading) {
    return <LoadingScreen />;
  }

  // Route based on auth status
  return isAuthenticated ? <DashboardPage /> : <LoginPage />;
}