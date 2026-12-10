import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Eye,
  Save,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Download,
  ExternalLink,
  Copy,
  Check,
  Search,
} from 'lucide-react';
import api, { API_BASE } from '../api/client';
import LandingPageRenderer from '../components/LandingPageRenderer';
import { useAuth } from '../context/AuthContext';

const SECTION_TEMPLATES = {
  about: { title: 'About the Event', content: { text: '' } },
  schedule: { title: 'Event Schedule', content: { items: [{ time: '10:00 AM', title: 'Opening Session', speaker: '' }] } },
  speakers: { title: 'Speakers / Guests', content: { items: [{ name: 'Speaker Name', role: 'Title & Company' }] } },
  sponsors: { title: 'Sponsors', content: { items: [{ name: 'Sponsor Name', tier: 'Gold' }] } },
  venue: { title: 'Venue Details', content: { address: '', mode: 'offline', notes: '' } },
  faqs: { title: 'FAQs', content: { items: [{ question: 'Question?', answer: 'Answer.' }] } },
  contact: { title: 'Contact Information', content: { organizer: '', contact: '' } },
};

const FIELD_TYPES = [
  { value: 'short_text', label: 'Short Text' },
  { value: 'long_text', label: 'Long Text' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
  { value: 'number', label: 'Number' },
  { value: 'dropdown', label: 'Dropdown' },
  { value: 'radio', label: 'Radio Buttons' },
  { value: 'checkbox', label: 'Checkboxes' },
  { value: 'date', label: 'Date' },
];

export default function EventWorkspacePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { organization } = useAuth();

  const [tab, setTab] = useState('landing');
  const [event, setEvent] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [registrationCount, setRegistrationCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [copied, setCopied] = useState(false);

  // Ticket creation state
  const [newTicket, setNewTicket] = useState({ name: '', description: '', quantity: 50 });

  // Participants tab state
  const [participants, setParticipants] = useState([]);
  const [search, setSearch] = useState('');
  const [filterTicket, setFilterTicket] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selectedParticipant, setSelectedParticipant] = useState(null);

  const loadEvent = async () => {
    try {
      const res = await api.get(`/events/${id}`);
      setEvent(res.data.event);
      setTickets(res.data.tickets);
      setRegistrationCount(res.data.registrationCount);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load event');
    } finally {
      setLoading(false);
    }
  };

  const loadParticipants = async () => {
    try {
      const params = {};
      if (search) params.search = search;
      if (filterTicket) params.ticketCategoryId = filterTicket;
      if (dateFrom) params.dateFrom = dateFrom;
      if (dateTo) params.dateTo = dateTo;
      const res = await api.get(`/events/${id}/registrations`, { params });
      setParticipants(res.data.registrations);
    } catch {
      // handled silently
    }
  };

  useEffect(() => {
    loadEvent();
  }, [id]);

  useEffect(() => {
    if (tab === 'participants') loadParticipants();
  }, [tab, search, filterTicket, dateFrom, dateTo]);

  const notify = (msg) => {
    setMessage(msg);
    setTimeout(() => setMessage(''), 3000);
  };

  const saveEvent = async (partial = {}) => {
    setSaving(true);
    setError('');
    try {
      const payload = { ...event, ...partial };
      const res = await api.put(`/events/${id}`, payload);
      setEvent(res.data.event);
      notify('Changes saved successfully');
    } catch (err) {
      setError(err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = async (file, target) => {
    if (!file) return;
    const fd = new FormData();
    fd.append('image', file);
    fd.append('target', target);
    const res = await api.post(`/events/${id}/upload`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    setEvent(res.data.event);
    notify(`${target} image updated`);
  };

  const handleDeleteEvent = async () => {
    if (!window.confirm('Delete this event and all its registrations permanently?')) return;
    await api.delete(`/events/${id}`);
    navigate('/dashboard');
  };

  // Landing Page Builder helpers
  const updateLanding = (updater) => {
    setEvent((prev) => ({
      ...prev,
      landingPage: updater(prev.landingPage),
    }));
  };

  const addSection = (type) => {
    const tpl = SECTION_TEMPLATES[type];
    updateLanding((lp) => ({
      ...lp,
      sections: [
        ...(lp.sections || []),
        {
          id: `sec-${Date.now()}`,
          type,
          title: tpl.title,
          visible: true,
          content: JSON.parse(JSON.stringify(tpl.content)),
        },
      ],
    }));
  };

  const moveSection = (index, dir) => {
    updateLanding((lp) => {
      const arr = [...(lp.sections || [])];
      const target = index + dir;
      if (target < 0 || target >= arr.length) return lp;
      [arr[index], arr[target]] = [arr[target], arr[index]];
      return { ...lp, sections: arr };
    });
  };

  const removeSection = (index) => {
    updateLanding((lp) => ({
      ...lp,
      sections: lp.sections.filter((_, i) => i !== index),
    }));
  };

  // Form Builder helpers
  const addFormField = () => {
    setEvent((prev) => ({
      ...prev,
      formFields: [
        ...(prev.formFields || []),
        {
          id: `field_${Date.now()}`,
          label: 'New Field',
          type: 'short_text',
          required: false,
          placeholder: '',
          options: [],
        },
      ],
    }));
  };

  const updateFormField = (idx, patch) => {
    setEvent((prev) => ({
      ...prev,
      formFields: prev.formFields.map((f, i) => (i === idx ? { ...f, ...patch } : f)),
    }));
  };

  const removeFormField = (idx) => {
    setEvent((prev) => ({
      ...prev,
      formFields: prev.formFields.filter((_, i) => i !== idx),
    }));
  };

  // Ticket helpers
  const handleAddTicket = async (e) => {
    e.preventDefault();
    const res = await api.post(`/events/${id}/tickets`, newTicket);
    setTickets((prev) => [...prev, res.data.ticket]);
    setNewTicket({ name: '', description: '', quantity: 50 });
    notify('Ticket category added');
  };

  const handleDeleteTicket = async (ticketId) => {
    try {
      await api.delete(`/events/${id}/tickets/${ticketId}`);
      setTickets((prev) => prev.filter((t) => t._id !== ticketId));
      notify('Ticket category removed');
    } catch (err) {
      setError(err.response?.data?.message || 'Cannot delete ticket');
    }
  };

  const handleExportCsv = async () => {
    const token = localStorage.getItem('org_token');
    const res = await fetch(`${API_BASE}/events/${id}/registrations/export`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${event.slug}-participants.csv`;
    a.click();
  };

  if (loading) return <div className="p-10 text-center text-slate-500">Loading event workspace...</div>;
  if (!event) return <div className="p-10 text-center text-red-600">{error || 'Event not found'}</div>;

  const publicUrl = `${window.location.origin}/event/${event.slug}`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header & Publish Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">{event.title}</h1>
            <span className="text-xs font-semibold uppercase px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700">
              {event.status}
            </span>
          </div>
          <div className="mt-1 flex items-center gap-3 text-xs text-slate-500 flex-wrap">
            <span>Public link: {publicUrl}</span>
            <button
              onClick={() => {
                navigator.clipboard.writeText(publicUrl);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
              className="inline-flex items-center gap-1 text-indigo-600 font-medium hover:underline"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy URL'}
            </button>
            {event.status === 'published' && (
              <Link
                to={`/event/${event.slug}`}
                target="_blank"
                className="inline-flex items-center gap-1 text-emerald-600 font-medium hover:underline"
              >
                Open Live Page <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowPreview(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-medium hover:bg-slate-50"
          >
            <Eye className="w-4 h-4" /> Preview
          </button>
          <button
            onClick={() => saveEvent()}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50"
          >
            <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Changes'}
          </button>
          {event.status !== 'published' ? (
            <button
              onClick={() => saveEvent({ status: 'published' })}
              className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
            >
              Publish Event
            </button>
          ) : (
            <>
              <button
                onClick={() => saveEvent({ status: 'closed' })}
                className="px-3.5 py-2 rounded-lg bg-amber-500 text-white text-sm font-semibold hover:bg-amber-600"
              >
                Close Registrations
              </button>
              <button
                onClick={() => saveEvent({ status: 'draft' })}
                className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-medium hover:bg-slate-50"
              >
                Unpublish
              </button>
            </>
          )}
        </div>
      </div>

      {message && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
          {message}
        </div>
      )}
      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex gap-2 border-b border-slate-200 overflow-x-auto">
        {[
          { id: 'landing', label: '1. Landing Page Builder' },
          { id: 'form', label: '2. Registration Form' },
          { id: 'tickets', label: '3. Tickets & Capacity' },
          { id: 'participants', label: `4. Participants (${registrationCount})` },
          { id: 'details', label: '5. Event Details' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2.5 text-sm font-semibold whitespace-nowrap border-b-2 transition ${
              tab === t.id
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: LANDING PAGE BUILDER */}
      {tab === 'landing' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 space-y-5">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <h2 className="font-bold text-slate-900">Appearance & Template</h2>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Layout Template</label>
                <select
                  value={event.landingPage?.template || 'modern'}
                  onChange={(e) => updateLanding((lp) => ({ ...lp, template: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  <option value="modern">Modern Hero Gradient</option>
                  <option value="classic">Classic Editorial</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Primary Color</label>
                  <input
                    type="color"
                    value={event.landingPage?.theme?.primaryColor || '#4f46e5'}
                    onChange={(e) =>
                      updateLanding((lp) => ({
                        ...lp,
                        theme: { ...lp.theme, primaryColor: e.target.value },
                      }))
                    }
                    className="w-full h-10 rounded-lg border border-slate-300 cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Font Family</label>
                  <select
                    value={event.landingPage?.theme?.fontFamily || 'Inter'}
                    onChange={(e) =>
                      updateLanding((lp) => ({
                        ...lp,
                        theme: { ...lp.theme, fontFamily: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="Inter">Sans (Inter)</option>
                    <option value="Georgia">Serif (Georgia)</option>
                    <option value="monospace">Monospace</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Upload Custom Banner</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleImageUpload(e.target.files?.[0], 'banner')}
                  className="w-full text-xs text-slate-600"
                />
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <h2 className="font-bold text-slate-900">Hero Content</h2>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Page Heading</label>
                <input
                  type="text"
                  value={event.landingPage?.hero?.heading || ''}
                  onChange={(e) =>
                    updateLanding((lp) => ({
                      ...lp,
                      hero: { ...lp.hero, heading: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Subheading</label>
                <textarea
                  rows={2}
                  value={event.landingPage?.hero?.subheading || ''}
                  onChange={(e) =>
                    updateLanding((lp) => ({
                      ...lp,
                      hero: { ...lp.hero, subheading: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Highlights (comma-separated)
                </label>
                <input
                  type="text"
                  value={(event.landingPage?.hero?.highlights || []).join(', ')}
                  onChange={(e) =>
                    updateLanding((lp) => ({
                      ...lp,
                      hero: {
                        ...lp.hero,
                        highlights: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      },
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
              <h2 className="font-bold text-slate-900 mb-2">Add Section</h2>
              <div className="flex flex-wrap gap-2">
                {Object.entries(SECTION_TEMPLATES).map(([type, tpl]) => (
                  <button
                    key={type}
                    onClick={() => addSection(type)}
                    className="inline-flex items-center gap-1 text-xs font-medium px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    <Plus className="w-3.5 h-3.5" /> {tpl.title}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-4">
            {(event.landingPage?.sections || []).map((sec, idx) => (
              <div key={sec.id} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={sec.title}
                    onChange={(e) =>
                      updateLanding((lp) => ({
                        ...lp,
                        sections: lp.sections.map((s, i) =>
                          i === idx ? { ...s, title: e.target.value } : s
                        ),
                      }))
                    }
                    className="font-bold text-slate-900 border-b border-transparent focus:border-indigo-500 outline-none text-base"
                  />
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => moveSection(idx, -1)}
                      className="p-1.5 rounded hover:bg-slate-100 text-slate-600"
                      title="Move Up"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => moveSection(idx, 1)}
                      className="p-1.5 rounded hover:bg-slate-100 text-slate-600"
                      title="Move Down"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => removeSection(idx)}
                      className="p-1.5 rounded hover:bg-red-50 text-red-600"
                      title="Remove Section"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {sec.type === 'about' && (
                  <textarea
                    rows={3}
                    value={sec.content?.text || ''}
                    onChange={(e) =>
                      updateLanding((lp) => ({
                        ...lp,
                        sections: lp.sections.map((s, i) =>
                          i === idx ? { ...s, content: { text: e.target.value } } : s
                        ),
                      }))
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    placeholder="Write about your event..."
                  />
                )}

                {['schedule', 'speakers', 'sponsors', 'faqs'].includes(sec.type) && (
                  <div className="space-y-2">
                    {(sec.content?.items || []).map((item, itemIdx) => (
                      <div key={itemIdx} className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-slate-50 p-2.5 rounded-lg">
                        {Object.keys(item).map((k) => (
                          <input
                            key={k}
                            type="text"
                            placeholder={k}
                            value={item[k]}
                            onChange={(e) =>
                              updateLanding((lp) => ({
                                ...lp,
                                sections: lp.sections.map((s, i) => {
                                  if (i !== idx) return s;
                                  const nextItems = s.content.items.map((it, j) =>
                                    j === itemIdx ? { ...it, [k]: e.target.value } : it
                                  );
                                  return { ...s, content: { items: nextItems } };
                                }),
                              }))
                            }
                            className="px-2.5 py-1.5 border border-slate-300 rounded text-xs bg-white"
                          />
                        ))}
                      </div>
                    ))}
                    <button
                      onClick={() =>
                        updateLanding((lp) => ({
                          ...lp,
                          sections: lp.sections.map((s, i) => {
                            if (i !== idx) return s;
                            const blank = JSON.parse(
                              JSON.stringify(SECTION_TEMPLATES[sec.type].content.items[0])
                            );
                            return { ...s, content: { items: [...(s.content?.items || []), blank] } };
                          }),
                        }))
                      }
                      className="text-xs font-semibold text-indigo-600 hover:underline inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Item
                    </button>
                  </div>
                )}

                {sec.type === 'venue' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="Address / Link"
                      value={sec.content?.address || ''}
                      onChange={(e) =>
                        updateLanding((lp) => ({
                          ...lp,
                          sections: lp.sections.map((s, i) =>
                            i === idx ? { ...s, content: { ...s.content, address: e.target.value } } : s
                          ),
                        }))
                      }
                      className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Arrival / Parking notes"
                      value={sec.content?.notes || ''}
                      onChange={(e) =>
                        updateLanding((lp) => ({
                          ...lp,
                          sections: lp.sections.map((s, i) =>
                            i === idx ? { ...s, content: { ...s.content, notes: e.target.value } } : s
                          ),
                        }))
                      }
                      className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                  </div>
                )}

                {sec.type === 'contact' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="Organizer Name"
                      value={sec.content?.organizer || ''}
                      onChange={(e) =>
                        updateLanding((lp) => ({
                          ...lp,
                          sections: lp.sections.map((s, i) =>
                            i === idx ? { ...s, content: { ...s.content, organizer: e.target.value } } : s
                          ),
                        }))
                      }
                      className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Email / Phone"
                      value={sec.content?.contact || ''}
                      onChange={(e) =>
                        updateLanding((lp) => ({
                          ...lp,
                          sections: lp.sections.map((s, i) =>
                            i === idx ? { ...s, content: { ...s.content, contact: e.target.value } } : s
                          ),
                        }))
                      }
                      className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: DYNAMIC FORM BUILDER */}
      {tab === 'form' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Dynamic Registration Form Builder</h2>
              <p className="text-xs text-slate-500">
                Customize the fields participants fill out on your public event page.
              </p>
            </div>
            <button
              onClick={addFormField}
              className="inline-flex items-center gap-1.5 bg-indigo-600 text-white px-3.5 py-2 rounded-lg text-xs font-semibold hover:bg-indigo-700"
            >
              <Plus className="w-4 h-4" /> Add Field
            </button>
          </div>

          <div className="space-y-3">
            {(event.formFields || []).map((field, idx) => (
              <div key={field.id} className="p-4 border border-slate-200 rounded-xl bg-slate-50 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-center">
                  <input
                    type="text"
                    value={field.label}
                    onChange={(e) => updateFormField(idx, { label: e.target.value })}
                    placeholder="Field Label"
                    className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  />
                  <select
                    value={field.type}
                    onChange={(e) => updateFormField(idx, { type: e.target.value })}
                    className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    {FIELD_TYPES.map((ft) => (
                      <option key={ft.value} value={ft.value}>
                        {ft.label}
                      </option>
                    ))}
                  </select>
                  <label className="flex items-center gap-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      checked={field.required}
                      onChange={(e) => updateFormField(idx, { required: e.target.checked })}
                    />
                    Mandatory
                  </label>
                  <div className="text-right">
                    <button
                      onClick={() => removeFormField(idx)}
                      className="text-xs text-red-600 font-medium hover:underline inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
                  </div>
                </div>

                {['dropdown', 'radio', 'checkbox'].includes(field.type) && (
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">Options (comma-separated)</label>
                    <input
                      type="text"
                      value={(field.options || []).join(', ')}
                      onChange={(e) =>
                        updateFormField(idx, {
                          options: e.target.value
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                      placeholder="Option 1, Option 2, Option 3"
                      className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: TICKETS & CAPACITY */}
      {tab === 'tickets' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Registration Window & Overall Limit</h2>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Max Event Capacity</label>
              <input
                type="number"
                min={1}
                value={event.maxCapacity || 500}
                onChange={(e) => setEvent({ ...event, maxCapacity: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Registration Start</label>
                <input
                  type="datetime-local"
                  value={event.registrationStart ? event.registrationStart.slice(0, 16) : ''}
                  onChange={(e) => setEvent({ ...event, registrationStart: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Registration End</label>
                <input
                  type="datetime-local"
                  value={event.registrationEnd ? event.registrationEnd.slice(0, 16) : ''}
                  onChange={(e) => setEvent({ ...event, registrationEnd: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            </div>
            <button
              onClick={() => saveEvent()}
              className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-indigo-700"
            >
              Save Capacity Settings
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Free Ticket Categories</h2>
            <div className="space-y-2">
              {tickets.map((t) => (
                <div key={t._id} className="flex items-center justify-between p-3 rounded-xl border border-slate-200">
                  <div>
                    <p className="font-semibold text-sm text-slate-900">{t.name}</p>
                    <p className="text-xs text-slate-500">
                      {t.registeredCount} / {t.quantity} claimed ({t.quantity - t.registeredCount} left)
                    </p>
                  </div>
                  <button
                    onClick={() => handleDeleteTicket(t._id)}
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                    title="Delete Ticket"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddTicket} className="pt-4 border-t border-slate-100 space-y-3">
              <h3 className="text-sm font-semibold text-slate-800">Add Ticket Category</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  required
                  placeholder="Name (e.g. VIP)"
                  value={newTicket.name}
                  onChange={(e) => setNewTicket({ ...newTicket, name: e.target.value })}
                  className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
                <input
                  type="text"
                  placeholder="Description"
                  value={newTicket.description}
                  onChange={(e) => setNewTicket({ ...newTicket, description: e.target.value })}
                  className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
                <input
                  type="number"
                  min={1}
                  required
                  value={newTicket.quantity}
                  onChange={(e) => setNewTicket({ ...newTicket, quantity: Number(e.target.value) })}
                  className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <button
                type="submit"
                className="bg-slate-900 text-white px-4 py-2 rounded-lg text-xs font-semibold hover:bg-slate-800"
              >
                + Add Category
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB 4: PARTICIPANTS MANAGEMENT */}
      {tab === 'participants' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs text-slate-500">Total Registrations</p>
              <p className="text-2xl font-bold text-slate-900">{registrationCount}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs text-slate-500">Event Seats Remaining</p>
              <p className="text-2xl font-bold text-emerald-600">
                {Math.max(0, (event.maxCapacity || 0) - registrationCount)}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs text-slate-500 mb-1">Per-Category Breakdown</p>
              <div className="text-xs space-y-0.5 text-slate-700">
                {tickets.map((t) => (
                  <p key={t._id}>
                    {t.name}: <strong>{t.registeredCount}</strong> / {t.quantity}
                  </p>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Search name, email, phone..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <select
                  value={filterTicket}
                  onChange={(e) => setFilterTicket(e.target.value)}
                  className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  <option value="">All Tickets</option>
                  {tickets.map((t) => (
                    <option key={t._id} value={t._id}>
                      {t.name}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>

              <button
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-emerald-700"
              >
                <Download className="w-4 h-4" /> Export CSV
              </button>
            </div>

            {participants.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">No matching registrations found.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs uppercase text-slate-500 border-b">
                    <tr>
                      <th className="py-2">Reg ID</th>
                      <th className="py-2">Name</th>
                      <th className="py-2">Email</th>
                      <th className="py-2">Phone</th>
                      <th className="py-2">Ticket</th>
                      <th className="py-2">Date</th>
                      <th className="py-2 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {participants.map((p) => (
                      <tr key={p._id}>
                        <td className="py-3 font-mono text-xs text-indigo-600 font-semibold">
                          {p.registrationCode}
                        </td>
                        <td className="py-3 font-medium">{p.participantName}</td>
                        <td className="py-3 text-slate-600">{p.participantEmail}</td>
                        <td className="py-3 text-slate-600">{p.participantPhone}</td>
                        <td className="py-3">{p.ticketCategoryName}</td>
                        <td className="py-3 text-xs text-slate-500">
                          {new Date(p.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-3 text-right">
                          <button
                            onClick={() => setSelectedParticipant(p)}
                            className="text-xs text-indigo-600 font-semibold hover:underline"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: BASIC EVENT DETAILS & DANGER ZONE */}
      {tab === 'details' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 max-w-2xl">
          <h2 className="text-lg font-bold text-slate-900">Edit Event Details</h2>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Event Name</label>
            <input
              type="text"
              value={event.title}
              onChange={(e) => setEvent({ ...event, title: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Venue / Link</label>
            <input
              type="text"
              value={event.venue}
              onChange={(e) => setEvent({ ...event, venue: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
            <textarea
              rows={3}
              value={event.description}
              onChange={(e) => setEvent({ ...event, description: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div className="flex items-center justify-between pt-4 border-t border-slate-100">
            <button
              onClick={() => saveEvent()}
              className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-indigo-700"
            >
              Save Details
            </button>
            <button
              onClick={handleDeleteEvent}
              className="text-sm font-semibold text-red-600 hover:underline"
            >
              Delete Event Permanently
            </button>
          </div>
        </div>
      )}

      {/* Participant Full Details Modal */}
      {selectedParticipant && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-bold">Participant Details</h3>
              <button onClick={() => setSelectedParticipant(null)} className="text-sm text-slate-500">
                Close
              </button>
            </div>
            <div className="text-sm space-y-2 border-t pt-3">
              <p>
                <strong>Registration ID:</strong> {selectedParticipant.registrationCode}
              </p>
              <p>
                <strong>Ticket:</strong> {selectedParticipant.ticketCategoryName}
              </p>
              {(event.formFields || []).map((f) => (
                <p key={f.id}>
                  <strong>{f.label}:</strong>{' '}
                  {Array.isArray(selectedParticipant.responses?.[f.id])
                    ? selectedParticipant.responses[f.id].join(', ')
                    : selectedParticipant.responses?.[f.id] || '—'}
                </p>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Live Preview Modal */}
      {showPreview && (
        <div className="fixed inset-0 bg-black/70 z-50 overflow-y-auto">
          <div className="sticky top-0 z-10 bg-slate-900 text-white px-6 py-3 flex items-center justify-between">
            <span className="text-sm font-semibold">Landing Page Preview</span>
            <button
              onClick={() => setShowPreview(false)}
              className="bg-white text-slate-900 px-3.5 py-1 rounded-lg text-xs font-bold"
            >
              Close Preview
            </button>
          </div>
          <LandingPageRenderer event={event} organization={organization}>
            <div className="bg-white rounded-2xl border border-slate-200 p-6 text-sm text-slate-600">
              <h3 className="font-bold text-slate-900 mb-2">Registration Form Preview</h3>
              <p>Your {event.formFields?.length || 0} dynamic fields & {tickets.length} ticket categories will appear here.</p>
            </div>
          </LandingPageRenderer>
        </div>
      )}
    </div>
  );
}
