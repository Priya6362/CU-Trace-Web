export default function ItemCard({ item }) {
  const typeColor = item.type === 'lost' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700';
  const typeLabel = item.type === 'lost' ? 'Lost' : 'Found';

  return (
    <div className="bg-white rounded-lg shadow hover:shadow-md transition p-4">
      {item.photoUrl && (
        <img 
          src={item.photoUrl} 
          alt={item.title}
          className="w-full h-48 object-cover rounded-lg mb-3"
        />
      )}
      <h3 className="font-bold text-lg">{item.title}</h3>
      <p className="text-gray-600 text-sm mt-1 line-clamp-2">{item.description}</p>
      <div className="flex justify-between items-center mt-3">
        <span className={`px-2 py-1 rounded text-xs font-bold ${typeColor}`}>
          {typeLabel}
        </span>
        <span className="text-xs text-gray-500">{item.category}</span>
      </div>
      {item.locationName && (
        <p className="text-xs text-gray-500 mt-2">📍 {item.locationName}</p>
      )}
    </div>
  );
}