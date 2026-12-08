import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

export default function Navbar({ userProfile, onLogout }) {
  const location = useLocation();
  const isAdmin = userProfile?.role === 'admin';

  const getInitials = (name) => {
    if (!name) return '?';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  return (
    <nav className="bg-purple-700 text-white shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link to="/dashboard" className="flex items-center space-x-2">
            <span className="text-xl font-bold">CUTrace</span>
            <span className="text-xs bg-purple-500 px-2 py-0.5 rounded-full">
              {isAdmin ? 'Admin' : 'Student'}
            </span>
          </Link>

          <div className="hidden md:flex items-center space-x-4">
            {isAdmin && (
              <>
                <Link 
                  to="/log-found" 
                  className={`px-3 py-2 rounded-md text-sm hover:bg-purple-600 transition ${
                    location.pathname === '/log-found' ? 'bg-purple-600' : ''
                  }`}
                >
                  Log Found
                </Link>
                <Link 
                  to="/verify-claims" 
                  className={`px-3 py-2 rounded-md text-sm hover:bg-purple-600 transition ${
                    location.pathname === '/verify-claims' ? 'bg-purple-600' : ''
                  }`}
                >
                  Verify Claims
                </Link>
                <Link 
                  to="/admin-tickets" 
                  className={`px-3 py-2 rounded-md text-sm hover:bg-purple-600 transition ${
                    location.pathname === '/admin-tickets' ? 'bg-purple-600' : ''
                  }`}
                >
                  All Tickets
                </Link>
                <Link 
                  to="/audit-log" 
                  className={`px-3 py-2 rounded-md text-sm hover:bg-purple-600 transition ${
                    location.pathname === '/audit-log' ? 'bg-purple-600' : ''
                  }`}
                >
                  Audit Log
                </Link>
              </>
            )}
            
            {!isAdmin && (
              <>
                <Link 
                  to="/my-tickets" 
                  className={`px-3 py-2 rounded-md text-sm hover:bg-purple-600 transition ${
                    location.pathname === '/my-tickets' ? 'bg-purple-600' : ''
                  }`}
                >
                  My Tickets
                </Link>
                <Link 
                  to="/help" 
                  className={`px-3 py-2 rounded-md text-sm hover:bg-purple-600 transition ${
                    location.pathname === '/help' ? 'bg-purple-600' : ''
                  }`}
                >
                  Help
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center text-sm font-bold">
                {getInitials(userProfile?.name)}
              </div>
              <div className="hidden sm:block">
                <span className="text-sm font-medium">{userProfile?.name}</span>
                <span className="text-xs text-purple-200 block">{userProfile?.regNo || 'Student'}</span>
              </div>
            </div>
            <button
              onClick={onLogout}
              className="bg-white text-purple-700 px-3 py-1 rounded hover:bg-gray-100 transition text-sm font-medium"
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}