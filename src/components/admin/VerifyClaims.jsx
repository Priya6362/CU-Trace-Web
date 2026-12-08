import { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { collection, query, where, onSnapshot, doc, updateDoc, getDoc, addDoc } from 'firebase/firestore';
import { db } from '../../firebase/config';
import Navbar from '../common/Navbar';

export default function VerifyClaims() {
  const { user, userProfile, logout } = useAuth();
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);

  useEffect(() => {
    const q = query(
      collection(db, 'claims'),
      where('status', '==', 'pending')
    );

    const unsubscribe = onSnapshot(q, async (snapshot) => {
      const claimList = [];
      for (const docSnap of snapshot.docs) {
        const claim = { id: docSnap.id, ...docSnap.data() };
        
        try {
          const ticketDoc = await getDoc(doc(db, 'lost_tickets', claim.ticketId));
          const itemDoc = await getDoc(doc(db, 'found_items', claim.itemId));
          
          claim.ticketTitle = ticketDoc.exists() ? ticketDoc.data().title : 'Unknown';
          claim.itemTitle = itemDoc.exists() ? itemDoc.data().title : 'Unknown';
          
          if (ticketDoc.exists()) {
            const ticketData = ticketDoc.data();
            if (ticketData.studentUid) {
              const userDoc = await getDoc(doc(db, 'users', ticketData.studentUid));
              claim.studentName = userDoc.exists() ? userDoc.data().name : 'Unknown';
              claim.studentRegNo = userDoc.exists() ? userDoc.data().regNo : 'N/A';
            }
          }
        } catch (e) {
          console.error('Error fetching details:', e);
          claim.ticketTitle = 'Unknown';
          claim.itemTitle = 'Unknown';
          claim.studentName = 'Unknown';
          claim.studentRegNo = 'N/A';
        }
        claimList.push(claim);
      }
      setClaims(claimList);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleResolve = async (claimId, approve) => {
    setProcessingId(claimId);
    try {
      const claimRef = doc(db, 'claims', claimId);
      const claimDoc = await getDoc(claimRef);
      const claimData = claimDoc.data();
      
      await updateDoc(claimRef, {
        status: approve ? 'approved' : 'rejected',
        verifiedByUid: user?.uid || 'admin',
        verifiedByName: userProfile?.name || 'Admin',
        verifiedAt: Date.now()
      });

      if (approve) {
        await updateDoc(doc(db, 'found_items', claimData.itemId), {
          status: 'claimed',
          claimedAt: Date.now(),
          claimedBy: claimData.studentUid
        });
        
        await updateDoc(doc(db, 'lost_tickets', claimData.ticketId), {
          status: 'resolved',
          resolvedAt: Date.now(),
          resolvedBy: user?.uid || 'admin'
        });

        await addDoc(collection(db, 'audit_logs'), {
          action: 'CLAIM_APPROVED',
          targetId: claimId,
          actorUid: user?.uid || 'admin',
          details: `Claim ${claimId} approved by ${userProfile?.name || 'Admin'} for ticket ${claimData.ticketId}`,
          timestamp: Date.now()
        });
        
        alert('Claim approved successfully. Item marked as claimed.');
      } else {
        await updateDoc(doc(db, 'lost_tickets', claimData.ticketId), {
          status: 'verification_failed',
          rejectedAt: Date.now(),
          rejectedBy: user?.uid || 'admin'
        });

        await addDoc(collection(db, 'audit_logs'), {
          action: 'CLAIM_REJECTED',
          targetId: claimId,
          actorUid: user?.uid || 'admin',
          details: `Claim ${claimId} rejected by ${userProfile?.name || 'Admin'} for ticket ${claimData.ticketId}`,
          timestamp: Date.now()
        });
        
        alert('Claim rejected. Ticket marked as verification failed.');
      }
    } catch (err) {
      console.error('Error resolving claim:', err);
      alert('Failed to resolve claim: ' + err.message);
    }
    setProcessingId(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar userProfile={userProfile} onLogout={logout} />
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="text-center py-12 text-gray-600">Loading claims...</div>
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
            <h1 className="text-2xl font-bold">Verify Claims</h1>
            <p className="text-gray-600 text-sm">Review and verify student claims against found items.</p>
          </div>
          <div className="text-sm text-gray-500 bg-white px-4 py-2 rounded-lg shadow">
            Pending: {claims.length} claims
          </div>
        </div>

        {claims.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-12 text-center">
            <div className="text-4xl mb-4 text-gray-400">✓</div>
            <h3 className="text-xl font-semibold text-gray-700">No pending claims</h3>
            <p className="text-gray-500 mt-2">All claims have been verified.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {claims.map((claim) => (
              <div key={claim.id} className="bg-white rounded-lg shadow p-6 hover:shadow-md transition">
                <div className="flex flex-col md:flex-row justify-between items-start gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="px-3 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs font-bold">
                        Pending Review
                      </span>
                      <span className="text-xs text-gray-400">Claim #{claim.id.slice(0, 8)}</span>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
                      <div className="p-3 bg-blue-50 rounded-lg">
                        <p className="text-xs text-gray-500 font-medium">Lost Item Report</p>
                        <p className="font-semibold text-gray-800">{claim.ticketTitle}</p>
                        <p className="text-xs text-gray-500 mt-1">
                          Student: {claim.studentName} ({claim.studentRegNo})
                        </p>
                      </div>
                      <div className="p-3 bg-purple-50 rounded-lg">
                        <p className="text-xs text-gray-500 font-medium">Found Item</p>
                        <p className="font-semibold text-gray-800">{claim.itemTitle}</p>
                        <p className="text-xs text-gray-500 mt-1">
                          Item ID: {claim.itemId.slice(0, 8)}
                        </p>
                      </div>
                    </div>
                    
                    <div className="mt-3 text-xs text-gray-400">
                      Claim submitted: {new Date(claim.createdAt).toLocaleString()}
                    </div>
                  </div>
                  
                  <div className="flex gap-2 w-full md:w-auto">
                    <button
                      onClick={() => handleResolve(claim.id, true)}
                      disabled={processingId === claim.id}
                      className="flex-1 md:flex-none bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 transition text-sm font-medium disabled:opacity-50"
                    >
                      {processingId === claim.id ? 'Processing...' : 'Approve'}
                    </button>
                    <button
                      onClick={() => handleResolve(claim.id, false)}
                      disabled={processingId === claim.id}
                      className="flex-1 md:flex-none bg-red-600 text-white px-6 py-2 rounded-lg hover:bg-red-700 transition text-sm font-medium disabled:opacity-50"
                    >
                      {processingId === claim.id ? 'Processing...' : 'Reject'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}