export default function EmptyState({ title, message, icon, actionText, actionLink }) {
  return (
    <div className="bg-white rounded-lg shadow p-12 text-center">
      <div className="text-6xl mb-4">{icon || '📭'}</div>
      <h3 className="text-xl font-semibold text-gray-700">{title || 'No items found'}</h3>
      <p className="text-gray-500 mt-2">{message || 'There are no items to display.'}</p>
      {actionText && actionLink && (
        <a
          href={actionLink}
          className="inline-block mt-4 bg-purple-700 text-white px-6 py-2 rounded-lg hover:bg-purple-800 transition"
        >
          {actionText}
        </a>
      )}
    </div>
  );
}