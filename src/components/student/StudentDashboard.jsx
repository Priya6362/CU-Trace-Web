import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase/config';
import Navbar from '../common/Navbar';

export default function StudentDashboard() {
  const { user, userProfile, logout } = useAuth();
  const [stats, setStats] = useState({
    total: 0,
    open: 0,
    matched: 0,
    resolved: 0,
    closed: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'lost_tickets'),
      where('studentUid', '==', user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const ticketList = [];
      snapshot.forEach((doc) => {
        ticketList.push({ id: doc.id, ...doc.data() });
      });

      const total = ticketList.length;
      const open = ticketList.filter(t => t.status === 'open').length;
      const matched = ticketList.filter(t => t.status === 'matched').length;
      const resolved = ticketList.filter(t => t.status === 'resolved').length;
      const closed = ticketList.filter(t => 
        t.status === 'withdrawn' || 
        t.status === 'verification_failed' || 
        t.status === 'expired'
      ).length;

      setStats({ total, open, matched, resolved, closed });
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const StatCard = ({ title, value, color, link, subtitle }) => (
    <Link to={link} className="block">
      <div className={`bg-white rounded-lg shadow p-6 hover:shadow-lg transition cursor-pointer border-l-4 ${color}`}>
        <div>
          <p className="text-sm text-gray-500 font-medium">{title}</p>
          <p className="text-2xl font-bold mt-1">{loading ? '...' : value}</p>
          {subtitle && <p className="text-xs text-gray-400 mt-1">{subtitle}</p>}
        </div>
      </div>
    </Link>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar userProfile={userProfile} onLogout={logout} />
      
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold">Welcome back, {userProfile?.name}!</h1>
          <p className="text-gray-600 mt-1">
            Registration: <span className="font-medium text-purple-700">{userProfile?.regNo || 'N/A'}</span>
          </p>
          <p className="text-gray-500 text-sm">Track your lost item reports and claims.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-6 mb-8">
          <StatCard 
            title="Total Reports" 
            value={stats.total} 
            color="border-blue-500"
            link="/my-tickets?filter=all"
          />
          <StatCard 
            title="Open" 
            value={stats.open} 
            color="border-yellow-500"
            link="/my-tickets?filter=open"
            subtitle="Awaiting review"
          />
          <StatCard 
            title="Matched" 
            value={stats.matched} 
            color="border-purple-500"
            link="/my-tickets?filter=matched"
            subtitle="Potential match found"
          />
          <StatCard 
            title="Resolved" 
            value={stats.resolved} 
            color="border-green-500"
            link="/my-tickets?filter=resolved"
            subtitle="Item returned"
          />
          <StatCard 
            title="Closed" 
            value={stats.closed} 
            color="border-gray-500"
            link="/my-tickets?filter=closed"
            subtitle="Withdrawn / Failed / Expired"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link 
            to="/report-lost" 
            className="bg-purple-700 text-white p-6 rounded-lg shadow hover:shadow-lg transition text-center"
          >
            <div className="text-3xl mb-2">📝</div>
            <h3 className="text-lg font-bold">Report Lost Item</h3>
            <p className="text-purple-100 text-sm mt-1">Submit a new lost item report</p>
          </Link>

          <Link 
            to="/my-tickets" 
            className="bg-blue-600 text-white p-6 rounded-lg shadow hover:shadow-lg transition text-center"
          >
            <div className="text-3xl mb-2">🎫</div>
            <h3 className="text-lg font-bold">View All Tickets</h3>
            <p className="text-blue-100 text-sm mt-1">Track all your submissions</p>
          </Link>

          <Link 
            to="/help" 
            className="bg-green-600 text-white p-6 rounded-lg shadow hover:shadow-lg transition text-center"
          >
            <div className="text-3xl mb-2">❓</div>
            <h3 className="text-lg font-bold">Help & Support</h3>
            <p className="text-green-100 text-sm mt-1">Get assistance with your reports</p>
          </Link>
        </div>

        <div className="mt-8 bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-bold mb-4">Ticket Status Guide</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
            <div className="flex items-center">
              <span className="w-3 h-3 bg-yellow-500 rounded-full mr-2"></span>
              <span>Open - Awaiting review</span>
            </div>
            <div className="flex items-center">
              <span className="w-3 h-3 bg-purple-500 rounded-full mr-2"></span>
              <span>Matched - Potential match found</span>
            </div>
            <div className="flex items-center">
              <span className="w-3 h-3 bg-green-500 rounded-full mr-2"></span>
              <span>Resolved - Item returned</span>
            </div>
            <div className="flex items-center">
              <span className="w-3 h-3 bg-gray-500 rounded-full mr-2"></span>
              <span>Withdrawn - Student cancelled</span>
            </div>
            <div className="flex items-center">
              <span className="w-3 h-3 bg-red-500 rounded-full mr-2"></span>
              <span>Verification Failed - Claim rejected</span>
            </div>
            <div className="flex items-center">
              <span className="w-3 h-3 bg-gray-400 rounded-full mr-2"></span>
              <span>Expired - Time limit reached</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}