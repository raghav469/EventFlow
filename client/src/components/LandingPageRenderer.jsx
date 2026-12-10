import { Calendar, Clock, MapPin, Globe, Check } from 'lucide-react';
import { resolveAssetUrl } from '../api/client';

export default function LandingPageRenderer({ event, organization, children }) {
  const lp = event?.landingPage || {};
  const template = lp.template || 'modern';
  const primaryColor = lp.theme?.primaryColor || '#4f46e5';
  const fontFamily = lp.theme?.fontFamily || 'Inter, sans-serif';
  const hero = lp.hero || {};
  const sections = (lp.sections || []).filter((s) => s.visible !== false);

  const fontStyle = {
    fontFamily:
      fontFamily === 'Georgia'
        ? 'Georgia, serif'
        : fontFamily === 'monospace'
          ? 'ui-monospace, SFMono-Regular, monospace'
          : 'Inter, system-ui, sans-serif',
  };

  return (
    <div style={fontStyle} className="min-h-screen bg-slate-50 text-slate-900">
      {/* Hero Section */}
      {template === 'modern' ? (
        <div
          className="relative text-white py-16 px-4 sm:px-8"
          style={{
            background: event.bannerUrl
              ? `linear-gradient(rgba(15,23,42,0.72), rgba(15,23,42,0.82)), url(${resolveAssetUrl(
                  event.bannerUrl
                )}) center/cover no-repeat`
              : `linear-gradient(135deg, ${primaryColor}, #0f172a)`,
          }}
        >
          <div className="max-w-5xl mx-auto">
            <div className="flex items-center gap-3 mb-5">
              {(event.logoUrl || organization?.logoUrl) && (
                <img
                  src={resolveAssetUrl(event.logoUrl || organization?.logoUrl)}
                  alt={event.title}
                  className="w-12 h-12 rounded-xl object-cover bg-white p-1"
                />
              )}
              <div>
                <span className="text-xs uppercase tracking-wider font-semibold px-2.5 py-1 rounded-full bg-white/20">
                  {event.category}
                </span>
                {organization?.name && (
                  <p className="text-sm text-slate-200 mt-1">Hosted by {organization.name}</p>
                )}
              </div>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight">
              {hero.heading || event.title}
            </h1>
            {hero.subheading && (
              <p className="mt-4 text-lg sm:text-xl text-slate-200 max-w-3xl">{hero.subheading}</p>
            )}

            <div className="mt-6 flex flex-wrap gap-4 text-sm text-slate-100">
              <span className="inline-flex items-center gap-1.5 bg-white/15 px-3 py-1.5 rounded-lg">
                <Calendar className="w-4 h-4" />
                {event.date ? new Date(event.date).toLocaleDateString() : 'TBA'}
              </span>
              <span className="inline-flex items-center gap-1.5 bg-white/15 px-3 py-1.5 rounded-lg">
                <Clock className="w-4 h-4" />
                {event.startTime} – {event.endTime}
              </span>
              <span className="inline-flex items-center gap-1.5 bg-white/15 px-3 py-1.5 rounded-lg">
                {event.mode === 'online' ? <Globe className="w-4 h-4" /> : <MapPin className="w-4 h-4" />}
                {event.venue}
              </span>
            </div>

            {hero.highlights?.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-2">
                {hero.highlights.map((h, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1 text-xs font-medium bg-emerald-500/20 text-emerald-100 border border-emerald-400/30 px-3 py-1 rounded-full"
                  >
                    <Check className="w-3.5 h-3.5" /> {h}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Classic Editorial Template */
        <div className="bg-white border-b border-slate-200">
          <div className="max-w-5xl mx-auto px-4 sm:px-8 py-12">
            {event.bannerUrl && (
              <img
                src={resolveAssetUrl(event.bannerUrl)}
                alt={event.title}
                className="w-full h-64 sm:h-80 object-cover rounded-2xl mb-8 border border-slate-200"
              />
            )}
            <span
              className="inline-block text-xs font-bold uppercase tracking-widest px-3 py-1 rounded-md text-white mb-3"
              style={{ backgroundColor: primaryColor }}
            >
              {event.category}
            </span>
            <h1 className="text-3xl sm:text-5xl font-bold text-slate-900">
              {hero.heading || event.title}
            </h1>
            {hero.subheading && (
              <p className="mt-3 text-lg text-slate-600 max-w-3xl">{hero.subheading}</p>
            )}
            <div className="mt-6 flex flex-wrap gap-5 text-sm text-slate-700 border-t border-slate-100 pt-5">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4" style={{ color: primaryColor }} />
                {event.date ? new Date(event.date).toLocaleDateString() : 'TBA'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4" style={{ color: primaryColor }} />
                {event.startTime} – {event.endTime}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4" style={{ color: primaryColor }} />
                {event.venue}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Main Content + Registration Form Slot */}
      <div className="max-w-5xl mx-auto px-4 sm:px-8 py-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          {sections.map((sec) => (
            <section key={sec.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h2
                className="text-xl font-bold mb-3 pb-2 border-b border-slate-100"
                style={{ color: primaryColor }}
              >
                {sec.title}
              </h2>

              {sec.type === 'about' && (
                <p className="text-slate-700 whitespace-pre-line leading-relaxed">
                  {sec.content?.text || event.description}
                </p>
              )}

              {sec.type === 'schedule' && (
                <div className="space-y-3">
                  {(sec.content?.items || []).map((item, idx) => (
                    <div key={idx} className="flex flex-col sm:flex-row sm:items-center gap-2 p-3 rounded-xl bg-slate-50">
                      <span className="text-xs font-bold px-2.5 py-1 rounded bg-white border border-slate-200 text-slate-700 w-fit">
                        {item.time}
                      </span>
                      <div>
                        <p className="font-semibold text-slate-900">{item.title}</p>
                        {item.speaker && <p className="text-xs text-slate-500">{item.speaker}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {sec.type === 'speakers' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {(sec.content?.items || []).map((sp, idx) => (
                    <div key={idx} className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                      <p className="font-bold text-slate-900">{sp.name}</p>
                      <p className="text-sm text-slate-600">{sp.role}</p>
                    </div>
                  ))}
                </div>
              )}

              {sec.type === 'sponsors' && (
                <div className="flex flex-wrap gap-3">
                  {(sec.content?.items || []).map((sp, idx) => (
                    <div key={idx} className="px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-800">
                      {sp.name} {sp.tier ? `· ${sp.tier}` : ''}
                    </div>
                  ))}
                </div>
              )}

              {sec.type === 'venue' && (
                <div className="space-y-1.5 text-slate-700 text-sm">
                  <p>
                    <strong>Mode:</strong> {sec.content?.mode || event.mode}
                  </p>
                  <p>
                    <strong>Location / Link:</strong> {sec.content?.address || event.venue}
                  </p>
                  {sec.content?.notes && <p className="text-slate-600">{sec.content.notes}</p>}
                </div>
              )}

              {sec.type === 'faqs' && (
                <div className="space-y-3">
                  {(sec.content?.items || []).map((faq, idx) => (
                    <div key={idx} className="border-b border-slate-100 pb-3 last:border-0 last:pb-0">
                      <p className="font-semibold text-slate-900">{faq.question}</p>
                      <p className="text-sm text-slate-600 mt-1">{faq.answer}</p>
                    </div>
                  ))}
                </div>
              )}

              {sec.type === 'contact' && (
                <div className="text-sm text-slate-700 space-y-1">
                  <p>
                    <strong>Organizer:</strong> {sec.content?.organizer || event.organizerDetails || organization?.name}
                  </p>
                  <p>
                    <strong>Contact:</strong> {sec.content?.contact || event.contactInfo || organization?.email}
                  </p>
                </div>
              )}
            </section>
          ))}
        </div>

        {/* Sidebar slot for Registration Form */}
        <div className="lg:col-span-1">{children}</div>
      </div>
    </div>
  );
}
