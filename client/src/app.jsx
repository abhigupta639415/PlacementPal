import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './lib/auth.jsx';
import { DataProvider } from './lib/data.jsx';
import { Shell } from './components/ui.jsx';
import Login from './pages/Login.jsx';
import Signup from './pages/Signup.jsx';
import Board from './pages/Board.jsx';
import Upcoming from './pages/Upcoming.jsx';
import Practice from './pages/Practice.jsx';
import Compare from './pages/Compare.jsx';

function LoadingScreen() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-paper">
      <p className="font-display text-sm text-ink-soft">Loading…</p>
    </div>
  );
}

function Protected({ children }) {
  const { user } = useAuth();
  if (user === undefined) return <LoadingScreen />;
  if (user === null) return <Navigate to="/login" replace />;
  return (
    <DataProvider>
      <Shell>{children}</Shell>
    </DataProvider>
  );
}

function PublicOnly({ children }) {
  const { user } = useAuth();
  if (user === undefined) return <LoadingScreen />;
  if (user) return <Navigate to="/board" replace />;
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<PublicOnly><Login /></PublicOnly>} />
          <Route path="/signup" element={<PublicOnly><Signup /></PublicOnly>} />
          <Route path="/board" element={<Protected><Board /></Protected>} />
          <Route path="/upcoming" element={<Protected><Upcoming /></Protected>} />
          <Route path="/practice" element={<Protected><Practice /></Protected>} />
          <Route path="/compare" element={<Protected><Compare /></Protected>} />
          <Route path="/" element={<Navigate to="/board" replace />} />
          <Route path="*" element={<Navigate to="/board" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
