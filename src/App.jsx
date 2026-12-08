import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';
import Login from './components/auth/Login';
import Signup from './components/auth/Signup';
import StudentDashboard from './components/student/StudentDashboard';
import AdminDashboard from './components/admin/AdminDashboard';
import ReportLostItem from './components/student/ReportLostItem';
import MyTickets from './components/student/MyTickets';
import HelpSupport from './components/student/HelpSupport';
import LogFoundItem from './components/admin/LogFoundItem';
import VerifyClaims from './components/admin/VerifyClaims';
import AuditLog from './components/admin/AuditLog';
import AdminTickets from './components/admin/AdminTickets';

function App() {
  const { user, userProfile, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl text-purple-700">Loading CUTrace...</div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={!user ? <Login /> : <Navigate to="/dashboard" />} />
        <Route path="/signup" element={!user ? <Signup /> : <Navigate to="/dashboard" />} />
        <Route path="/dashboard" element={
          user ? (
            userProfile?.role === 'admin' ? 
              <AdminDashboard /> : 
              <StudentDashboard />
          ) : <Navigate to="/login" />
        } />
        <Route path="/report-lost" element={user ? <ReportLostItem /> : <Navigate to="/login" />} />
        <Route path="/my-tickets" element={user ? <MyTickets /> : <Navigate to="/login" />} />
        <Route path="/help" element={user ? <HelpSupport /> : <Navigate to="/login" />} />
        <Route path="/log-found" element={user && userProfile?.role === 'admin' ? <LogFoundItem /> : <Navigate to="/dashboard" />} />
        <Route path="/verify-claims" element={user && userProfile?.role === 'admin' ? <VerifyClaims /> : <Navigate to="/dashboard" />} />
        <Route path="/audit-log" element={user && userProfile?.role === 'admin' ? <AuditLog /> : <Navigate to="/dashboard" />} />
        <Route path="/admin-tickets" element={user && userProfile?.role === 'admin' ? <AdminTickets /> : <Navigate to="/dashboard" />} />
        <Route path="/" element={<Navigate to="/dashboard" />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;