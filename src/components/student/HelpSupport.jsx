import { useAuth } from '../../hooks/useAuth';
import Navbar from '../common/Navbar';

export default function HelpSupport() {
  const { userProfile, logout } = useAuth();

  const faqs = [
    {
      question: 'How do I report a lost item?',
      answer: 'Click on "Report Lost Item" from your dashboard, fill in the details of the lost item, and submit. The admin team will review it.'
    },
    {
      question: 'What happens after I report a lost item?',
      answer: 'Your report is reviewed by the block in-charge. If a match is found, you will be notified to claim your item.'
    },
    {
      question: 'How do I claim a matched item?',
      answer: 'When your ticket status changes to "Matched", click the "Submit Claim" button on your ticket. Then visit your block in-charge with proof of ownership for verification.'
    },
    {
      question: 'What happens if my claim is rejected?',
      answer: 'If your claim is rejected, your ticket will be marked as "Verification Failed". You can contact the admin for more details or withdraw your ticket.'
    },
    {
      question: 'Can I withdraw my ticket?',
      answer: 'Yes, you can withdraw your ticket if it is in "Open" or "Matched" status. Click the "Withdraw" button on your ticket and provide a reason.'
    }
  ];

  const contacts = [
    { role: 'Block In-Charge', contact: 'block-a@cutrace.edu', location: 'Block A' },
    { role: 'Student Support', contact: 'support@cutrace.edu', location: 'Central Office' },
    { role: 'Admin Helpdesk', contact: 'helpdesk@cutrace.edu', location: 'Administrative Building' }
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar userProfile={userProfile} onLogout={logout} />
      
      <div className="max-w-4xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-2">Help & Support</h1>
        <p className="text-gray-600 mb-8">Find answers to common questions and get assistance.</p>

        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <h2 className="text-lg font-bold mb-4">Frequently Asked Questions</h2>
          <div className="space-y-4">
            {faqs.map((faq, index) => (
              <div key={index} className="border-b border-gray-200 pb-4 last:border-0 last:pb-0">
                <h3 className="font-semibold text-gray-800">{faq.question}</h3>
                <p className="text-gray-600 text-sm mt-1">{faq.answer}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-bold mb-4">Contact Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {contacts.map((contact, index) => (
              <div key={index} className="border rounded-lg p-4 text-center">
                <h4 className="font-semibold">{contact.role}</h4>
                <p className="text-sm text-gray-600">{contact.contact}</p>
                <p className="text-xs text-gray-500 mt-1">{contact.location}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}