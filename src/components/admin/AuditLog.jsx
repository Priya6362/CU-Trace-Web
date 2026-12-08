import { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase/config';
import Navbar from '../common/Navbar';

export default function AuditLog() {
  const { userProfile, logout } = useAuth();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(
      collection(db, 'audit_logs'),
      orderBy('timestamp', 'desc'),
      limit(200)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const logList = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        logList.push({ 
          id: doc.id, 
          ...data,
          timestamp: data.timestamp || data.createdAt || Date.now()
        });
      });
      setLogs(logList);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const getActionConfig = (action) => {
    const configs = {
      'ITEM_LOGGED': { color: 'bg-blue-100 text-blue-700', icon: '📦', label: 'Item Logged' },
      'TICKET_CREATED': { color: 'bg-yellow-100 text-yellow-700', icon: '🎫', label: 'Ticket Created' },
      'CLAIM_APPROVED': { color: 'bg-green-100 text-green-700', icon: '✅', label: 'Claim Approved' },
      'CLAIM_REJECTED': { color: 'bg-red-100 text-red-700', icon: '❌', label: 'Claim Rejected' },
      'MATCH_FOUND': { color: 'bg-purple-100 text-purple-700', icon: '🔗', label: 'Match Found' },
      'USER_REGISTERED': { color: 'bg-gray-100 text-gray-700', icon: '👤', label: 'User Registered' },
      'TICKET_WITHDRAWN': { color: 'bg-gray-100 text-gray-700', icon: '🚫', label: 'Ticket Withdrawn' },
      'TICKET_MATCHED': { color: 'bg-purple-100 text-purple-700', icon: '🔗', label: 'Ticket Matched' },
      'TICKET_RESOLVED': { color: 'bg-green-100 text-green-700', icon: '✅', label: 'Ticket Resolved' },
    };
    return configs[action] || { color: 'bg-gray-100 text-gray-700', icon: '📋', label: action };
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return 'N/A';
    try {
      return new Date(timestamp).toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
    } catch {
      return 'Invalid Date';
    }
  };

  const getActorName = (actorUid) => {
    if (!actorUid) return 'System';
    if (actorUid === 'system') return 'System';
    return actorUid.slice(0, 12);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar userProfile={userProfile} onLogout={logout} />
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="text-center py-12 text-gray-600">Loading audit logs...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar userProfile={userProfile} onLogout={logout} />
      
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold">Audit Log</h1>
            <p className="text-gray-600 text-sm">Monitor all system activities and transactions.</p>
          </div>
          <div className="text-sm text-gray-500 bg-white px-4 py-2 rounded-lg shadow">
            Total: {logs.length} entries
          </div>
        </div>

        {logs.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-12 text-center">
            <div className="text-6xl mb-4">📋</div>
            <h3 className="text-xl font-semibold text-gray-700">No audit logs</h3>
            <p className="text-gray-500 mt-2">No activity has been logged yet.</p>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Details</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actor</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {logs.map((log) => {
                    const config = getActionConfig(log.action);
                    return (
                      <tr key={log.id} className="hover:bg-gray-50 transition">
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium ${config.color}`}>
                            {config.icon} {config.label}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {log.details || 'No details'}
                          {log.targetId && (
                            <div className="text-xs text-gray-400 mt-0.5">Target: {log.targetId.slice(0, 8)}</div>
                          )}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600">
                          {getActorName(log.actorUid)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                          {formatDate(log.timestamp)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}