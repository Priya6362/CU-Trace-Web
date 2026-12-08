import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../../firebase/config';
import Navbar from '../common/Navbar';

const categories = ['Electronics', 'ID Card', 'Bag', 'Stationery', 'Clothing', 'Other'];

export default function ReportLostItem() {
  const { user, userProfile, logout } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'Other',
    lastSeenLocation: ''
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    console.log('🔍 === SUBMITTING TICKET ===');
    console.log('User:', user);
    console.log('User UID:', user?.uid);
    console.log('Form Data:', formData);
    
    if (!user) {
      alert('Please login first');
      return;
    }

    if (!formData.title.trim() || !formData.description.trim()) {
      alert('Please fill in title and description');
      return;
    }

    setLoading(true);

    try {
      // IMPORTANT: Use user.uid as studentUid - this must match the authenticated user
      const ticket = {
        studentUid: user.uid,  // This must match the authenticated user's UID
        title: formData.title,
        description: formData.description,
        category: formData.category,
        lastSeenLocation: formData.lastSeenLocation || '',
        photoUrl: '',
        status: 'open',
        matchedItemId: '',
        matchScore: 0,
        createdAt: Date.now()
      };

      console.log('📝 Ticket to save:', ticket);
      console.log('👤 studentUid:', ticket.studentUid);
      console.log('🔑 Current user UID:', user.uid);
      console.log('✅ Match?', ticket.studentUid === user.uid);

      const docRef = await addDoc(collection(db, 'lost_tickets'), ticket);
      console.log('✅ Ticket saved successfully with ID:', docRef.id);
      console.log('🔗 View in Firebase: https://console.firebase.google.com/project/cutrace-336db/firestore/data/~2Flost_tickets~2F' + docRef.id);
      
      alert('✅ Ticket submitted successfully!');
      navigate('/my-tickets');
    } catch (err) {
      console.error('❌ Error saving ticket:', err);
      console.error('Error code:', err.code);
      console.error('Error message:', err.message);
      
      // Show specific error messages
      if (err.code === 'permission-denied') {
        alert('❌ Permission denied. Make sure you are logged in and the studentUid matches your account.');
      } else {
        alert('❌ Failed to submit ticket: ' + err.message);
      }
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar userProfile={userProfile} onLogout={logout} />
      
      <div className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-6">Report Lost Item</h1>

        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-6">
          <div className="mb-4">
            <label className="block text-gray-700 font-bold mb-2">Title *</label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="What did you lose?"
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500"
              required
            />
          </div>

          <div className="mb-4">
            <label className="block text-gray-700 font-bold mb-2">Description *</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows="4"
              placeholder="Describe the item in detail..."
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500"
              required
            />
          </div>

          <div className="mb-4">
            <label className="block text-gray-700 font-bold mb-2">Category</label>
            <select
              name="category"
              value={formData.category}
              onChange={handleChange}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500"
            >
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div className="mb-4">
            <label className="block text-gray-700 font-bold mb-2">Last Seen Location</label>
            <input
              type="text"
              name="lastSeenLocation"
              value={formData.lastSeenLocation}
              onChange={handleChange}
              placeholder="e.g., Main Library, Block C"
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-purple-700 text-white py-2 rounded-lg hover:bg-purple-800 transition disabled:opacity-50"
          >
            {loading ? 'Submitting...' : 'Submit Ticket'}
          </button>
        </form>
      </div>
    </div>
  );
}