import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, ArrowRight, Sparkles } from 'lucide-react';
import api, { resolveAssetUrl } from '../api/client';

export default function HomePage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/public/events')
      .then((res) => setEvents(res.data.events || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-indigo-600 via-indigo-700 to-slate-900 text-white py-20 px-4">
        <div className="max-w-5xl mx-auto text-center">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider bg-white/15 px-3 py-1 rounded-full mb-4">
            <Sparkles className="w-3.5 h-3.5" /> Free Event Hosting & Registration
          </span>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight">
            Launch Beautiful Event Pages & Collect Registrations in Minutes
          </h1>
          <p className="mt-4 text-lg text-indigo-100 max-w-2xl mx-auto">
            Organizations can design custom no-code landing pages, build dynamic registration forms, manage free ticket capacity, and export attendees effortlessly.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              to="/signup"
              className="bg-white text-indigo-700 font-semibold px-6 py-3 rounded-xl hover:bg-indigo-50 transition inline-flex items-center gap-2"
            >
              Get Started Free <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/login"
              className="border border-white/30 text-white font-semibold px-6 py-3 rounded-xl hover:bg-white/10 transition"
            >
              Organization Login
            </Link>
          </div>
        </div>
      </section>

      {/* Public Events Directory */}
      <section className="max-w-6xl mx-auto px-4 py-14">
        <h2 className="text-2xl font-bold text-slate-900 mb-6">Upcoming Public Events</h2>
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-64 bg-slate-200 animate-pulse rounded-2xl" />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-slate-500">
            No published events yet. Sign up as an organization to publish the first event!
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map((ev) => (
              <Link
                key={ev._id}
                to={`/event/${ev.slug}`}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden hover:shadow-md transition flex flex-col"
              >
                <div className="h-40 bg-indigo-100 relative">
                  {ev.bannerUrl ? (
                    <img
                      src={resolveAssetUrl(ev.bannerUrl)}
                      alt={ev.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-r from-indigo-500 to-purple-600" />
                  )}
                  <span className="absolute top-3 left-3 text-xs font-semibold bg-white/90 text-slate-800 px-2.5 py-1 rounded-full">
                    {ev.category}
                  </span>
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <p className="text-xs text-indigo-600 font-medium">
                    {ev.organizationId?.name || 'Organizer'}
                  </p>
                  <h3 className="text-lg font-bold text-slate-900 mt-1 line-clamp-2">{ev.title}</h3>
                  <div className="mt-auto pt-4 space-y-1 text-xs text-slate-600">
                    <p className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      {new Date(ev.date).toLocaleDateString()} · {ev.startTime}
                    </p>
                    <p className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5" />
                      {ev.venue}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
