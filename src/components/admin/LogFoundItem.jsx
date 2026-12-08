import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { collection, addDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../../firebase/config';
import Navbar from '../common/Navbar';

const categories = ['Electronics', 'ID Card', 'Bag', 'Stationery', 'Clothing', 'Other'];
const blocks = ['Block A', 'Block B', 'Block C', 'Block D', 'Main Building', 'Library', 'Cafeteria', 'Other'];

export default function LogFoundItem() {
  const { user, userProfile, logout } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'Other',
    locationFound: '',
    block: '',
    contactInfo: ''
  });
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.title.trim() || !formData.description.trim()) {
      alert('Please fill in title and description');
      return;
    }

    if (!image) {
      alert('Please upload a photo of the found item');
      return;
    }

    setLoading(true);

    try {
      const storageRef = ref(storage, `found_items/${Date.now()}_${image.name}`);
      const snapshot = await uploadBytes(storageRef, image);
      const photoUrl = await getDownloadURL(snapshot.ref);

      const item = {
        title: formData.title,
        description: formData.description,
        category: formData.category,
        locationFound: formData.locationFound || '',
        photoUrl: photoUrl,
        loggedByUid: user.uid,
        loggedByName: userProfile?.name || 'Admin',
        block: formData.block || '',
        contactInfo: formData.contactInfo || '',
        status: 'unclaimed',
        matchedTicketId: '',
        createdAt: Date.now()
      };

      await addDoc(collection(db, 'found_items'), item);
      alert('Found item logged successfully.');
      navigate('/dashboard');
    } catch (err) {
      console.error('Error logging item:', err);
      alert('Failed to log item: ' + err.message);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar userProfile={userProfile} onLogout={logout} />
      
      <div className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-2">Log Found Item</h1>
        <p className="text-gray-600 mb-6">Register a found item for students to claim.</p>

        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-6">
          <div className="mb-4">
            <label className="block text-gray-700 font-bold mb-2">Title <span className="text-red-500">*</span></label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="What was found?"
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500"
              required
            />
          </div>

          <div className="mb-4">
            <label className="block text-gray-700 font-bold mb-2">Description <span className="text-red-500">*</span></label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows="4"
              placeholder="Describe the item in detail (color, brand, distinctive features)..."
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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="mb-4">
              <label className="block text-gray-700 font-bold mb-2">Location Found</label>
              <input
                type="text"
                name="locationFound"
                value={formData.locationFound}
                onChange={handleChange}
                placeholder="e.g., Library, Block C"
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div className="mb-4">
              <label className="block text-gray-700 font-bold mb-2">Block</label>
              <select
                name="block"
                value={formData.block}
                onChange={handleChange}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500"
              >
                <option value="">Select Block</option>
                {blocks.map(block => (
                  <option key={block} value={block}>{block}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="mb-4">
            <label className="block text-gray-700 font-bold mb-2">Contact Information</label>
            <input
              type="text"
              name="contactInfo"
              value={formData.contactInfo}
              onChange={handleChange}
              placeholder="e.g., Office, Phone number"
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <div className="mb-4">
            <label className="block text-gray-700 font-bold mb-2">Photo <span className="text-red-500">*</span></label>
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="w-full"
              required
            />
            {preview && (
              <div className="mt-2">
                <img src={preview} alt="Preview" className="h-40 object-cover rounded" />
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-purple-700 text-white py-2 rounded-lg hover:bg-purple-800 transition disabled:opacity-50"
          >
            {loading ? 'Logging...' : 'Log Found Item'}
          </button>
        </form>
      </div>
    </div>
  );
}