import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Login from './components/Login';
import Signup from './components/Signup';
import AdminDashboard from './components/AdminDashboard';
import UserDashboard from './components/UserDashboard';
import StoreOwnerDashboard from './components/StoreOwnerDashboard';
import ChangePassword from './components/ChangePassword';

function App() {
  const { user } = useAuth();

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route path="/change-password" element={<ChangePassword />} />
      {user.role === 'system_admin' && (
        <Route path="/dashboard" element={<AdminDashboard />} />
      )}
      {user.role === 'normal_user' && (
        <Route path="/dashboard" element={<UserDashboard />} />
      )}
      {user.role === 'store_owner' && (
        <Route path="/dashboard" element={<StoreOwnerDashboard />} />
      )}
      <Route path="*" element={<Navigate to="/dashboard" />} />
    </Routes>
  );
}

export default App;