import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { collection, query, onSnapshot, doc, updateDoc, getDoc, addDoc } from 'firebase/firestore';
import { db } from '../../firebase/config';
import Navbar from '../common/Navbar';

export default function AdminTickets() {
  const { userProfile, logout } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [filteredTickets, setFilteredTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('all');
  const [processingId, setProcessingId] = useState(null);

  useEffect(() => {
    const q = query(collection(db, 'lost_tickets'));

    const unsubscribe = onSnapshot(q, async (snapshot) => {
      const ticketList = [];
      for (const docSnap of snapshot.docs) {
        const ticket = { id: docSnap.id, ...docSnap.data() };
        
        if (ticket.studentUid) {
          try {
            const userDoc = await getDoc(doc(db, 'users', ticket.studentUid));
            if (userDoc.exists()) {
              const userData = userDoc.data();
              ticket.studentRegNo = userData.regNo || ticket.studentUid;
              ticket.studentName = userData.name || 'Unknown';
            }
          } catch (err) {
            ticket.studentRegNo = ticket.studentUid;
            ticket.studentName = 'Unknown';
          }
        }
        ticketList.push(ticket);
      }
      ticketList.sort((a, b) => b.createdAt - a.createdAt);
      setTickets(ticketList);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (activeFilter === 'all') {
      setFilteredTickets(tickets);
    } else if (activeFilter === 'closed') {
      setFilteredTickets(tickets.filter(t => 
        t.status === 'withdrawn' || 
        t.status === 'verification_failed' || 
        t.status === 'expired'
      ));
    } else {
      setFilteredTickets(tickets.filter(t => t.status === activeFilter));
    }
  }, [tickets, activeFilter]);

  const getStatusColor = (status) => {
    const colors = {
      'open': 'bg-yellow-100 text-yellow-700',
      'matched': 'bg-purple-100 text-purple-700',
      'resolved': 'bg-green-100 text-green-700',
      'withdrawn': 'bg-gray-100 text-gray-700',
      'verification_failed': 'bg-red-100 text-red-700',
      'expired': 'bg-gray-200 text-gray-700'
    };
    return colors[status] || 'bg-gray-100 text-gray-700';
  };

  const getStatusLabel = (status) => {
    const labels = {
      'open': 'Open',
      'matched': 'Matched - Awaiting Student Claim',
      'resolved': 'Resolved - Item Returned',
      'withdrawn': 'Withdrawn',
      'verification_failed': 'Verification Failed',
      'expired': 'Expired'
    };
    return labels[status] || status;
  };

  const handleMatchTicket = async (ticketId) => {
    setProcessingId(ticketId);
    try {
      const ticketRef = doc(db, 'lost_tickets', ticketId);
      await updateDoc(ticketRef, {
        status: 'matched',
        matchedAt: Date.now(),
        matchedBy: userProfile?.uid || 'admin'
      });
      
      await addDoc(collection(db, 'audit_logs'), {
        action: 'TICKET_MATCHED',
        targetId: ticketId,
        actorUid: userProfile?.uid || 'admin',
        details: `Ticket ${ticketId} marked as matched by ${userProfile?.name || 'Admin'}`,
        timestamp: Date.now()
      });
      
      alert('Ticket marked as matched. Student can now submit a claim.');
    } catch (err) {
      console.error('Error matching ticket:', err);
      alert('Failed to match ticket: ' + err.message);
    }
    setProcessingId(null);
  };

  const filters = [
    { key: 'all', label: 'All Tickets' },
    { key: 'open', label: 'Open' },
    { key: 'matched', label: 'Matched' },
    { key: 'resolved', label: 'Resolved' },
    { key: 'closed', label: 'Closed' }
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar userProfile={userProfile} onLogout={logout} />
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="text-center py-12 text-gray-600">Loading tickets...</div>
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
            <h1 className="text-2xl font-bold">All Student Tickets</h1>
            <p className="text-gray-600 text-sm">Monitor and manage all lost item reports</p>
          </div>
          <div className="text-sm text-gray-500 bg-white px-4 py-2 rounded-lg shadow">
            Total: {tickets.length} tickets
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-6">
          {filters.map((filter) => {
            let count = 0;
            if (filter.key === 'all') count = tickets.length;
            else if (filter.key === 'closed') {
              count = tickets.filter(t => 
                t.status === 'withdrawn' || 
                t.status === 'verification_failed' || 
                t.status === 'expired'
              ).length;
            } else {
              count = tickets.filter(t => t.status === filter.key).length;
            }
            
            return (
              <button
                key={filter.key}
                onClick={() => setActiveFilter(filter.key)}
                className={`px-4 py-2 rounded-lg transition ${
                  activeFilter === filter.key
                    ? 'bg-purple-700 text-white'
                    : 'bg-white text-gray-700 hover:bg-gray-100'
                }`}
              >
                {filter.label}
                <span className={`ml-2 px-2 py-0.5 rounded text-xs ${
                  activeFilter === filter.key ? 'bg-purple-600 text-white' : 'bg-gray-200 text-gray-700'
                }`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {filteredTickets.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-12 text-center">
            <div className="text-4xl mb-4 text-gray-400">📋</div>
            <h3 className="text-xl font-semibold text-gray-700">No tickets found</h3>
            <p className="text-gray-500 mt-2">No tickets match the current filter.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredTickets.map((ticket) => (
              <div key={ticket.id} className="bg-white rounded-lg shadow p-4 hover:shadow-md transition">
                <div className="flex flex-col md:flex-row justify-between items-start gap-4">
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-lg">{ticket.title}</h3>
                      <span className={`px-2 py-1 rounded text-xs font-bold ${getStatusColor(ticket.status)}`}>
                        {getStatusLabel(ticket.status)}
                      </span>
                    </div>
                    <p className="text-gray-600 text-sm mt-1">{ticket.description}</p>
                    <div className="flex flex-wrap gap-4 mt-2 text-sm text-gray-500">
                      <span>Location: {ticket.lastSeenLocation || 'Not specified'}</span>
                      <span>Category: {ticket.category}</span>
                      <span>Date: {new Date(ticket.createdAt).toLocaleDateString()}</span>
                    </div>
                    <div className="mt-2 p-2 bg-gray-50 rounded border border-gray-200">
                      <div className="flex flex-wrap gap-4 text-sm">
                        <span>
                          <span className="text-gray-500">Student:</span>{' '}
                          <span className="font-medium">{ticket.studentName || 'Unknown'}</span>
                        </span>
                        <span>
                          <span className="text-gray-500">Registration:</span>{' '}
                          <span className="font-medium text-purple-700">{ticket.studentRegNo || ticket.studentUid}</span>
                        </span>
                      </div>
                    </div>
                    {ticket.withdrawalReason && (
                      <div className="mt-1 text-xs text-gray-400">
                        Withdrawal Reason: {ticket.withdrawalReason}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {ticket.status === 'open' && (
                      <button
                        onClick={() => handleMatchTicket(ticket.id)}
                        disabled={processingId === ticket.id}
                        className="bg-purple-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-purple-700 transition disabled:opacity-50"
                      >
                        {processingId === ticket.id ? 'Processing...' : 'Mark as Matched'}
                      </button>
                    )}
                    {ticket.status === 'matched' && (
                      <div className="text-xs text-purple-600 font-medium bg-purple-50 px-3 py-2 rounded-lg">
                        Waiting for student claim
                      </div>
                    )}
                    {ticket.status === 'resolved' && (
                      <div className="text-xs text-green-600 font-medium bg-green-50 px-3 py-2 rounded-lg">
                        Item returned ✓
                      </div>
                    )}
                  </div>
                </div>
                {ticket.photoUrl && (
                  <img 
                    src={ticket.photoUrl} 
                    alt={ticket.title}
                    className="mt-3 h-32 object-cover rounded"
                  />
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}