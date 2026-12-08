import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { collection, query, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase/config';
import Navbar from '../common/Navbar';

export default function AdminDashboard() {
  const { userProfile, logout } = useAuth();
  const [stats, setStats] = useState({
    totalItems: 0,
    totalTickets: 0,
    pendingClaims: 0,
    unclaimedItems: 0,
    openTickets: 0,
    matchedTickets: 0,
    resolvedTickets: 0
  });
  const [loading, setLoading] = useState(true);
  const [recentTickets, setRecentTickets] = useState([]);
  const [recentItems, setRecentItems] = useState([]);

  useEffect(() => {
    const itemsQuery = query(collection(db, 'found_items'));
    const itemsUnsubscribe = onSnapshot(itemsQuery, (snapshot) => {
      const items = [];
      snapshot.forEach((doc) => {
        items.push({ id: doc.id, ...doc.data() });
      });
      const totalItems = items.length;
      const unclaimedItems = items.filter(i => i.status === 'unclaimed').length;
      setStats(prev => ({ ...prev, totalItems, unclaimedItems }));
      
      const sortedItems = [...items].sort((a, b) => b.createdAt - a.createdAt);
      setRecentItems(sortedItems.slice(0, 5));
    });

    const ticketsQuery = query(collection(db, 'lost_tickets'));
    const ticketsUnsubscribe = onSnapshot(ticketsQuery, (snapshot) => {
      const tickets = [];
      snapshot.forEach((doc) => {
        tickets.push({ id: doc.id, ...doc.data() });
      });
      
      const totalTickets = tickets.length;
      const openTickets = tickets.filter(t => t.status === 'open').length;
      const matchedTickets = tickets.filter(t => t.status === 'matched').length;
      const resolvedTickets = tickets.filter(t => t.status === 'resolved').length;
      
      setStats(prev => ({ 
        ...prev, 
        totalTickets, 
        openTickets,
        matchedTickets,
        resolvedTickets
      }));
      
      const sortedTickets = [...tickets].sort((a, b) => b.createdAt - a.createdAt);
      setRecentTickets(sortedTickets.slice(0, 5));
    });

    const claimsQuery = query(collection(db, 'claims'));
    const claimsUnsubscribe = onSnapshot(claimsQuery, (snapshot) => {
      let pendingClaims = 0;
      snapshot.forEach((doc) => {
        const data = doc.data();
        if (data.status === 'pending') pendingClaims++;
      });
      setStats(prev => ({ ...prev, pendingClaims }));
      setLoading(false);
    });

    return () => {
      itemsUnsubscribe();
      ticketsUnsubscribe();
      claimsUnsubscribe();
    };
  }, []);

  const StatCard = ({ title, value, icon, color, link, subtitle }) => (
    <Link to={link} className="block">
      <div className={`bg-white rounded-lg shadow p-6 hover:shadow-lg transition cursor-pointer border-l-4 ${color}`}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-500 font-medium">{title}</p>
            <p className="text-2xl font-bold mt-1">{loading ? '...' : value}</p>
            {subtitle && <p className="text-xs text-gray-400 mt-1">{subtitle}</p>}
          </div>
          <div className="text-3xl">{icon}</div>
        </div>
      </div>
    </Link>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar userProfile={userProfile} onLogout={logout} />
      
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold">Admin Dashboard</h1>
          <p className="text-gray-600 mt-1">Welcome back, {userProfile?.name}!</p>
          <p className="text-gray-500 text-sm">Manage lost and found items, verify claims, and monitor activity.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <StatCard 
            title="Total Found Items" 
            value={stats.totalItems} 
            icon="📦" 
            color="border-blue-500"
            link="/log-found"
            subtitle="All logged items"
          />
          <StatCard 
            title="Total Tickets" 
            value={stats.totalTickets} 
            icon="🎫" 
            color="border-yellow-500"
            link="/admin-tickets"
            subtitle={`${stats.openTickets} open · ${stats.matchedTickets} matched · ${stats.resolvedTickets} resolved`}
          />
          <StatCard 
            title="Pending Claims" 
            value={stats.pendingClaims} 
            icon="⏳" 
            color="border-purple-500"
            link="/verify-claims"
            subtitle="Awaiting verification"
          />
          <StatCard 
            title="Unclaimed Items" 
            value={stats.unclaimedItems} 
            icon="🔍" 
            color="border-green-500"
            link="/log-found"
            subtitle="Items waiting for owners"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Link 
            to="/log-found" 
            className="bg-purple-700 text-white p-6 rounded-lg shadow hover:shadow-lg transition text-center"
          >
            <div className="text-4xl mb-2">📦</div>
            <h3 className="text-lg font-bold">Log Found Item</h3>
            <p className="text-purple-100 text-sm mt-1">Register a new found item</p>
          </Link>

          <Link 
            to="/verify-claims" 
            className="bg-blue-600 text-white p-6 rounded-lg shadow hover:shadow-lg transition text-center"
          >
            <div className="text-4xl mb-2">✅</div>
            <h3 className="text-lg font-bold">Verify Claims</h3>
            <p className="text-blue-100 text-sm mt-1">Approve or reject pending claims</p>
          </Link>

          <Link 
            to="/admin-tickets" 
            className="bg-yellow-600 text-white p-6 rounded-lg shadow hover:shadow-lg transition text-center"
          >
            <div className="text-4xl mb-2">🎫</div>
            <h3 className="text-lg font-bold">View All Tickets</h3>
            <p className="text-yellow-100 text-sm mt-1">Monitor all student tickets</p>
          </Link>

          <Link 
            to="/audit-log" 
            className="bg-green-600 text-white p-6 rounded-lg shadow hover:shadow-lg transition text-center"
          >
            <div className="text-4xl mb-2">📋</div>
            <h3 className="text-lg font-bold">Audit Log</h3>
            <p className="text-green-100 text-sm mt-1">View all system activity</p>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold">Recent Tickets</h3>
              <Link to="/admin-tickets" className="text-sm text-purple-600 hover:underline">View All →</Link>
            </div>
            {recentTickets.length === 0 ? (
              <p className="text-gray-500 text-sm">No tickets yet.</p>
            ) : (
              <div className="space-y-3">
                {recentTickets.map((ticket) => (
                  <div key={ticket.id} className="flex justify-between items-center border-b pb-2">
                    <div>
                      <p className="font-medium text-sm">{ticket.title}</p>
                      <p className="text-xs text-gray-500">By: {ticket.studentUid?.slice(0, 12)}</p>
                    </div>
                    <span className={`px-2 py-1 rounded text-xs font-bold ${
                      ticket.status === 'open' ? 'bg-yellow-100 text-yellow-700' :
                      ticket.status === 'matched' ? 'bg-purple-100 text-purple-700' :
                      'bg-green-100 text-green-700'
                    }`}>
                      {ticket.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold">Recent Found Items</h3>
              <Link to="/log-found" className="text-sm text-purple-600 hover:underline">View All →</Link>
            </div>
            {recentItems.length === 0 ? (
              <p className="text-gray-500 text-sm">No items logged yet.</p>
            ) : (
              <div className="space-y-3">
                {recentItems.map((item) => (
                  <div key={item.id} className="flex justify-between items-center border-b pb-2">
                    <div>
                      <p className="font-medium text-sm">{item.title}</p>
                      <p className="text-xs text-gray-500">Location: {item.locationFound || 'N/A'}</p>
                    </div>
                    <span className={`px-2 py-1 rounded text-xs font-bold ${
                      item.status === 'unclaimed' ? 'bg-yellow-100 text-yellow-700' :
                      'bg-green-100 text-green-700'
                    }`}>
                      {item.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}