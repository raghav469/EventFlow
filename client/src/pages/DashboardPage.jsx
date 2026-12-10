import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Users, Activity, PlusCircle, ExternalLink, ArrowRight } from 'lucide-react';
import api from '../api/client';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/events/dashboard')
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12 text-center text-slate-500">
        Loading organization dashboard...
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl">{error}</div>
      </div>
    );
  }

  const { stats, upcomingEvents, pastEvents, recentRegistrations } = data;

  const badgeClass = (status) => {
    if (status === 'published') return 'bg-emerald-100 text-emerald-800';
    if (status === 'closed') return 'bg-amber-100 text-amber-800';
    if (status === 'cancelled') return 'bg-red-100 text-red-800';
    return 'bg-slate-100 text-slate-700';
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Organization Dashboard</h1>
          <p className="text-sm text-slate-600">Overview of your events and participant registrations.</p>
        </div>
        <Link
          to="/events/new"
          className="inline-flex items-center gap-2 bg-indigo-600 text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-indigo-700 transition w-fit"
        >
          <PlusCircle className="w-4 h-4" />
          Create New Event
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Calendar className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm text-slate-500">Total Events</p>
            <p className="text-2xl font-bold text-slate-900">{stats.totalEvents}</p>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Activity className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm text-slate-500">Active (Published)</p>
            <p className="text-2xl font-bold text-slate-900">{stats.activeEvents}</p>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm text-slate-500">Total Registrations</p>
            <p className="text-2xl font-bold text-slate-900">{stats.totalRegistrations}</p>
          </div>
        </div>
      </div>

      {/* Upcoming Events */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6">
        <h2 className="text-lg font-bold text-slate-900 mb-4">Upcoming Events</h2>
        {upcomingEvents.length === 0 ? (
          <p className="text-sm text-slate-500">No upcoming events. Create one to get started!</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {upcomingEvents.map((ev) => (
              <div key={ev._id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/events/${ev._id}`}
                      className="font-semibold text-slate-900 hover:text-indigo-600"
                    >
                      {ev.title}
                    </Link>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${badgeClass(ev.status)}`}>
                      {ev.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {new Date(ev.date).toLocaleDateString()} · {ev.startTime} · {ev.registrationCount} registered
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {ev.status === 'published' && (
                    <Link
                      to={`/event/${ev.slug}`}
                      target="_blank"
                      className="text-xs font-medium text-slate-600 hover:text-indigo-600 inline-flex items-center gap-1"
                    >
                      Public Link <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  )}
                  <Link
                    to={`/events/${ev._id}`}
                    className="text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 px-3 py-1.5 rounded-lg inline-flex items-center gap-1"
                  >
                    Manage <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Past Events */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Past Events</h2>
          {pastEvents.length === 0 ? (
            <p className="text-sm text-slate-500">No past events yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {pastEvents.map((ev) => (
                <div key={ev._id} className="py-3 flex items-center justify-between">
                  <div>
                    <Link to={`/events/${ev._id}`} className="font-medium text-sm text-slate-900 hover:text-indigo-600">
                      {ev.title}
                    </Link>
                    <p className="text-xs text-slate-500">
                      {new Date(ev.date).toLocaleDateString()} · {ev.registrationCount} attendees
                    </p>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${badgeClass(ev.status)}`}>{ev.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Registrations */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Recent Registrations</h2>
          {recentRegistrations.length === 0 ? (
            <p className="text-sm text-slate-500">No participant registrations yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentRegistrations.map((reg) => (
                <div key={reg._id} className="py-3 flex items-center justify-between text-sm">
                  <div>
                    <p className="font-medium text-slate-900">{reg.participantName}</p>
                    <p className="text-xs text-slate-500">
                      {reg.eventId?.title || 'Event'} · {reg.ticketCategoryName}
                    </p>
                  </div>
                  <span className="font-mono text-xs text-indigo-600 font-semibold">
                    {reg.registrationCode}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
