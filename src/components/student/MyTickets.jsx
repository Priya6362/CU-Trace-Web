import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { collection, query, where, onSnapshot, doc, updateDoc, addDoc } from 'firebase/firestore';
import { db } from '../../firebase/config';
import Navbar from '../common/Navbar';

export default function MyTickets() {
  const { user, userProfile, logout } = useAuth();
  const location = useLocation();
  const [tickets, setTickets] = useState([]);
  const [filteredTickets, setFilteredTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('all');
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [withdrawReason, setWithdrawReason] = useState('');
  const [withdrawLoading, setWithdrawLoading] = useState(false);
  const [withdrawError, setWithdrawError] = useState('');
  const [claimLoading, setClaimLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const filter = params.get('filter') || 'all';
    setActiveFilter(filter);
  }, [location]);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, 'lost_tickets'),
      where('studentUid', '==', user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const ticketList = [];
      snapshot.forEach((doc) => {
        ticketList.push({ id: doc.id, ...doc.data() });
      });
      ticketList.sort((a, b) => b.createdAt - a.createdAt);
      setTickets(ticketList);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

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
      'matched': 'Matched',
      'resolved': 'Resolved',
      'withdrawn': 'Withdrawn',
      'verification_failed': 'Verification Failed',
      'expired': 'Expired'
    };
    return labels[status] || status;
  };

  const getStatusDescription = (status) => {
    const descriptions = {
      'open': 'Awaiting admin review',
      'matched': 'Potential match found - Submit a claim to verify ownership',
      'resolved': 'Item successfully returned',
      'withdrawn': 'Ticket was withdrawn by student',
      'verification_failed': 'Claim could not be verified',
      'expired': 'Ticket expired after 30 days'
    };
    return descriptions[status] || '';
  };

  const canWithdraw = (status) => {
    return status === 'open' || status === 'matched';
  };

  const canClaim = (status) => {
    return status === 'matched';
  };

  const handleWithdrawClick = (ticket) => {
    setSelectedTicket(ticket);
    setWithdrawReason('');
    setWithdrawError('');
    setShowWithdrawModal(true);
  };

  const handleWithdrawConfirm = async () => {
    if (!withdrawReason.trim()) {
      setWithdrawError('Please provide a reason for withdrawal');
      return;
    }

    setWithdrawLoading(true);
    setWithdrawError('');

    try {
      const ticketRef = doc(db, 'lost_tickets', selectedTicket.id);
      await updateDoc(ticketRef, {
        status: 'withdrawn',
        withdrawnAt: Date.now(),
        withdrawalReason: withdrawReason.trim(),
        withdrawnBy: user.uid
      });

      await addDoc(collection(db, 'audit_logs'), {
        action: 'TICKET_WITHDRAWN',
        targetId: selectedTicket.id,
        actorUid: user.uid,
        details: `Ticket ${selectedTicket.id} withdrawn by ${userProfile?.name || 'Student'}. Reason: ${withdrawReason}`,
        timestamp: Date.now()
      });

      setShowWithdrawModal(false);
      setSelectedTicket(null);
      setWithdrawReason('');
      alert('Ticket has been successfully withdrawn.');
    } catch (err) {
      console.error('Error withdrawing ticket:', err);
      setWithdrawError('Failed to withdraw ticket: ' + err.message);
    }
    setWithdrawLoading(false);
  };

  const handleClaimTicket = async (ticket) => {
    if (!confirm('You are about to claim this item. Please visit your block in-charge with proof of ownership for verification.')) {
      return;
    }

    setClaimLoading(true);
    try {
      // Create a claim in the claims collection
      await addDoc(collection(db, 'claims'), {
        ticketId: ticket.id,
        itemId: ticket.matchedItemId || '',
        studentUid: user.uid,
        status: 'pending',
        createdAt: Date.now()
      });

      await addDoc(collection(db, 'audit_logs'), {
        action: 'CLAIM_SUBMITTED',
        targetId: ticket.id,
        actorUid: user.uid,
        details: `Claim submitted for ticket ${ticket.id} by ${userProfile?.name || 'Student'}`,
        timestamp: Date.now()
      });

      alert('Claim submitted successfully! Please visit your block in-charge with proof of ownership.');
    } catch (err) {
      console.error('Error submitting claim:', err);
      alert('Failed to submit claim: ' + err.message);
    }
    setClaimLoading(false);
  };

  const filters = [
    { key: 'all', label: 'All Tickets' },
    { key: 'open', label: 'Open' },
    { key: 'matched', label: 'Matched' },
    { key: 'resolved', label: 'Resolved' },
    { key: 'closed', label: 'Closed' }
  ];

  const WithdrawModal = () => {
    if (!showWithdrawModal) return null;

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-xl font-bold text-gray-800">Withdraw Ticket</h3>
            <button 
              onClick={() => setShowWithdrawModal(false)}
              className="text-gray-400 hover:text-gray-600"
            >
              ✕
            </button>
          </div>

          <div className="mb-4">
            <p className="text-gray-600">
              Are you sure you want to withdraw this ticket?
            </p>
            <div className="mt-2 p-3 bg-yellow-50 border border-yellow-200 rounded">
              <p className="text-sm text-yellow-700">
                <strong>Ticket:</strong> {selectedTicket?.title}
              </p>
              <p className="text-sm text-yellow-700">
                <strong>Status:</strong> {selectedTicket ? getStatusLabel(selectedTicket.status) : ''}
              </p>
            </div>
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Reason for Withdrawal <span className="text-red-500">*</span>
            </label>
            <select
              value={withdrawReason}
              onChange={(e) => {
                setWithdrawReason(e.target.value);
                setWithdrawError('');
              }}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500"
            >
              <option value="">Select a reason...</option>
              <option value="Item found on my own">Item found on my own</option>
              <option value="No longer need assistance">No longer need assistance</option>
              <option value="Item was not important">Item was not important</option>
              <option value="Submitted by mistake">Submitted by mistake</option>
              <option value="Item already replaced">Item already replaced</option>
              <option value="Other">Other</option>
            </select>
            {withdrawReason === 'Other' && (
              <input
                type="text"
                placeholder="Please specify your reason..."
                className="w-full mt-2 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500"
                onChange={(e) => setWithdrawReason(e.target.value)}
              />
            )}
            {withdrawError && (
              <p className="text-red-500 text-sm mt-1">{withdrawError}</p>
            )}
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => setShowWithdrawModal(false)}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
            >
              Cancel
            </button>
            <button
              onClick={handleWithdrawConfirm}
              disabled={withdrawLoading}
              className="flex-1 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition disabled:opacity-50"
            >
              {withdrawLoading ? 'Withdrawing...' : 'Yes, Withdraw Ticket'}
            </button>
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar userProfile={userProfile} onLogout={logout} />
        <div className="max-w-4xl mx-auto px-4 py-8">
          <div className="text-center py-12 text-gray-600">Loading tickets...</div>
        </div>
      </div>
    );
  }

  const getClosedCount = () => {
    return tickets.filter(t => 
      t.status === 'withdrawn' || 
      t.status === 'verification_failed' || 
      t.status === 'expired'
    ).length;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar userProfile={userProfile} onLogout={logout} />
      
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">My Tickets</h1>
          <Link
            to="/report-lost"
            className="bg-purple-700 text-white px-4 py-2 rounded-lg hover:bg-purple-800 transition"
          >
            + Report Lost
          </Link>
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
            <p className="text-gray-500 mt-2">
              {activeFilter === 'all' 
                ? "You haven't reported any lost items yet."
                : `No ${activeFilter} tickets found.`}
            </p>
            <Link
              to="/report-lost"
              className="inline-block mt-4 bg-purple-700 text-white px-6 py-2 rounded-lg hover:bg-purple-800 transition"
            >
              Report a Lost Item
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredTickets.map((ticket) => (
              <div key={ticket.id} className="bg-white rounded-lg shadow p-4 hover:shadow-md transition">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h3 className="font-bold text-lg">{ticket.title}</h3>
                    <p className="text-gray-600 text-sm mt-1">{ticket.description}</p>
                    <div className="flex flex-wrap gap-4 mt-2 text-sm text-gray-500">
                      <span>Location: {ticket.lastSeenLocation || 'Not specified'}</span>
                      <span>Category: {ticket.category}</span>
                      <span>Date: {new Date(ticket.createdAt).toLocaleDateString()}</span>
                    </div>
                    {ticket.withdrawalReason && (
                      <div className="mt-2 text-sm text-gray-400">
                        <span className="font-medium">Withdrawal Reason:</span> {ticket.withdrawalReason}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-2 ml-4">
                    <span className={`px-3 py-1 rounded text-xs font-bold ${getStatusColor(ticket.status)}`}>
                      {getStatusLabel(ticket.status)}
                    </span>
                    <span className="text-xs text-gray-400">{getStatusDescription(ticket.status)}</span>
                    
                    {canClaim(ticket.status) && (
                      <button
                        onClick={() => handleClaimTicket(ticket)}
                        disabled={claimLoading}
                        className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-green-700 transition disabled:opacity-50"
                      >
                        {claimLoading ? 'Processing...' : 'Submit Claim'}
                      </button>
                    )}
                    
                    {canWithdraw(ticket.status) && (
                      <button
                        onClick={() => handleWithdrawClick(ticket)}
                        className="text-xs bg-gray-200 hover:bg-gray-300 text-gray-700 px-3 py-1 rounded transition"
                      >
                        Withdraw
                      </button>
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
                {ticket.status === 'open' && (
                  <div className="mt-3 p-2 bg-yellow-50 rounded border border-yellow-200 text-xs text-yellow-700">
                    Your ticket is being reviewed by the admin team.
                  </div>
                )}
                {ticket.status === 'matched' && (
                  <div className="mt-3 p-2 bg-purple-50 rounded border border-purple-200 text-xs text-purple-700">
                    A potential match has been found! Click "Submit Claim" to claim your item.
                  </div>
                )}
                {ticket.status === 'resolved' && (
                  <div className="mt-3 p-2 bg-green-50 rounded border border-green-200 text-xs text-green-700">
                    Your item has been successfully returned. This ticket is now resolved.
                  </div>
                )}
                {ticket.status === 'withdrawn' && (
                  <div className="mt-3 p-2 bg-gray-50 rounded border border-gray-200 text-xs text-gray-600">
                    This ticket was withdrawn by you. Reason: {ticket.withdrawalReason || 'Not specified'}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <WithdrawModal />
    </div>
  );
}