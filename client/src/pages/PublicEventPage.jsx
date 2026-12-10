import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/client';
import LandingPageRenderer from '../components/LandingPageRenderer';
import QRCodeTicket from '../components/QRCodeTicket';

export default function PublicEventPage() {
  const { slug } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedTicket, setSelectedTicket] = useState('');
  const [responses, setResponses] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmation, setConfirmation] = useState(null);

  useEffect(() => {
    setLoading(true);
    api
      .get(`/public/events/${slug}`)
      .then((res) => {
        setData(res.data);
        const firstAvailable = res.data.tickets?.find((t) => t.remaining > 0);
        if (firstAvailable) setSelectedTicket(firstAvailable._id);
      })
      .catch((err) => setError(err.response?.data?.message || 'Event not found'))
      .finally(() => setLoading(false));
  }, [slug]);

  const handleFieldChange = (fieldId, value) => {
    setResponses((prev) => ({ ...prev, [fieldId]: value }));
  };

  const handleCheckboxToggle = (fieldId, option) => {
    setResponses((prev) => {
      const current = Array.isArray(prev[fieldId]) ? prev[fieldId] : [];
      const next = current.includes(option)
        ? current.filter((o) => o !== option)
        : [...current, option];
      return { ...prev, [fieldId]: next };
    });
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitting(true);
    try {
      const res = await api.post(`/public/events/${slug}/register`, {
        ticketCategoryId: selectedTicket,
        responses,
      });
      setConfirmation(res.data);
    } catch (err) {
      setSubmitError(err.response?.data?.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Event Unavailable</h1>
        <p className="text-slate-600 mt-2">{error || 'This event could not be found.'}</p>
        <Link to="/" className="mt-6 inline-block text-indigo-600 font-semibold hover:underline">
          ← Back to EventFlow
        </Link>
      </div>
    );
  }

  if (confirmation) {
    return (
      <div className="min-h-screen bg-slate-50 py-14 px-4">
        <QRCodeTicket registration={confirmation.registration} event={confirmation.event} />
        <div className="text-center mt-6">
          <button
            onClick={() => window.location.reload()}
            className="text-sm text-indigo-600 font-medium hover:underline"
          >
            Register another participant
          </button>
        </div>
      </div>
    );
  }

  const { event, organization, tickets, registrationStatus } = data;
  const primaryColor = event.landingPage?.theme?.primaryColor || '#4f46e5';

  return (
    <LandingPageRenderer event={event} organization={organization}>
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm sticky top-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-900">Register (Free)</h2>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
            {registrationStatus.eventSeatsRemaining} seats left
          </span>
        </div>

        {!registrationStatus.isOpen ? (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
            {registrationStatus.reason}
          </div>
        ) : (
          <form onSubmit={handleRegister} className="space-y-4">
            {submitError && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
                {submitError}
              </div>
            )}

            {/* Ticket Category Selection */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Select Ticket Category *
              </label>
              <div className="space-y-2">
                {tickets.map((t) => {
                  const soldOut = t.remaining <= 0;
                  return (
                    <label
                      key={t._id}
                      className={`flex items-start justify-between p-3 rounded-xl border cursor-pointer transition ${
                        selectedTicket === t._id
                          ? 'border-indigo-600 bg-indigo-50/60'
                          : 'border-slate-200 hover:bg-slate-50'
                      } ${soldOut ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      <div className="flex items-start gap-2.5">
                        <input
                          type="radio"
                          name="ticketCategory"
                          disabled={soldOut}
                          checked={selectedTicket === t._id}
                          onChange={() => setSelectedTicket(t._id)}
                          className="mt-1"
                        />
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{t.name}</p>
                          {t.description && <p className="text-xs text-slate-500">{t.description}</p>}
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-slate-700 shrink-0">
                        {soldOut ? 'Sold Out' : `${t.remaining} left`}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Dynamic Form Fields */}
            {(event.formFields || []).map((field) => (
              <div key={field.id}>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  {field.label} {field.required && <span className="text-red-500">*</span>}
                </label>

                {field.type === 'long_text' ? (
                  <textarea
                    rows={3}
                    required={field.required}
                    placeholder={field.placeholder}
                    value={responses[field.id] || ''}
                    onChange={(e) => handleFieldChange(field.id, e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                ) : field.type === 'dropdown' ? (
                  <select
                    required={field.required}
                    value={responses[field.id] || ''}
                    onChange={(e) => handleFieldChange(field.id, e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="">Select an option...</option>
                    {(field.options || []).map((opt, idx) => (
                      <option key={idx} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : field.type === 'radio' ? (
                  <div className="space-y-1.5">
                    {(field.options || []).map((opt, idx) => (
                      <label key={idx} className="flex items-center gap-2 text-sm text-slate-700">
                        <input
                          type="radio"
                          name={field.id}
                          required={field.required}
                          checked={responses[field.id] === opt}
                          onChange={() => handleFieldChange(field.id, opt)}
                        />
                        {opt}
                      </label>
                    ))}
                  </div>
                ) : field.type === 'checkbox' ? (
                  <div className="space-y-1.5">
                    {(field.options || []).map((opt, idx) => (
                      <label key={idx} className="flex items-center gap-2 text-sm text-slate-700">
                        <input
                          type="checkbox"
                          checked={(responses[field.id] || []).includes(opt)}
                          onChange={() => handleCheckboxToggle(field.id, opt)}
                        />
                        {opt}
                      </label>
                    ))}
                  </div>
                ) : (
                  <input
                    type={
                      field.type === 'email'
                        ? 'email'
                        : field.type === 'phone'
                          ? 'tel'
                          : field.type === 'number'
                            ? 'number'
                            : field.type === 'date'
                              ? 'date'
                              : 'text'
                    }
                    required={field.required}
                    placeholder={field.placeholder}
                    value={responses[field.id] || ''}
                    onChange={(e) => handleFieldChange(field.id, e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                )}
              </div>
            ))}

            <button
              type="submit"
              disabled={submitting || !selectedTicket}
              style={{ backgroundColor: primaryColor }}
              className="w-full text-white py-3 rounded-xl font-semibold text-sm hover:opacity-90 disabled:opacity-50 transition"
            >
              {submitting ? 'Completing Registration...' : 'Complete Free Registration'}
            </button>
          </form>
        )}
      </div>
    </LandingPageRenderer>
  );
}
