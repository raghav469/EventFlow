import { useEffect, useState } from 'react';
import axios from 'axios';
import { Shield, Building2, Calendar, Users } from 'lucide-react';
import { API_BASE } from '../api/client';

export default function AdminPage() {
  const [token, setToken] = useState(() => localStorage.getItem('admin_token') || '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [data, setData] = useState(null);

  const loadOverview = async (adminToken) => {
    try {
      const res = await axios.get(`${API_BASE}/admin/overview`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      setData(res.data);
    } catch {
      localStorage.removeItem('admin_token');
      setToken('');
    }
  };

  useEffect(() => {
    if (token) loadOverview(token);
  }, [token]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await axios.post(`${API_BASE}/admin/login`, { email, password });
      localStorage.setItem('admin_token', res.data.token);
      setToken(res.data.token);
    } catch (err) {
      setError(err.response?.data?.message || 'Admin login failed');
    }
  };

  const toggleOrg = async (id) => {
    await axios.patch(
      `${API_BASE}/admin/organizations/${id}/toggle`,
      {},
      { headers: { Authorization: `Bearer ${token}` } }
    );
    loadOverview(token);
  };

  const takedownEvent = async (id) => {
    await axios.patch(
      `${API_BASE}/admin/events/${id}/takedown`,
      {},
      { headers: { Authorization: `Bearer ${token}` } }
    );
    loadOverview(token);
  };

  if (!token) {
    return (
      <div className="max-w-md mx-auto px-4 py-14">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm">
          <div className="flex items-center gap-2 text-indigo-600 mb-2">
            <Shield className="w-5 h-5" />
            <span className="text-xs font-bold uppercase tracking-wider">Platform Admin</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Sign In</h1>
          {error && (
            <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}
          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Admin Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm"
                placeholder="admin@eventflow.local"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full bg-slate-900 text-white py-2.5 rounded-lg font-semibold text-sm hover:bg-slate-800"
            >
              Sign In as Admin
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (!data) return <div className="p-10 text-center text-slate-500">Loading platform data...</div>;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Platform Admin Panel</h1>
        <button
          onClick={() => {
            localStorage.removeItem('admin_token');
            setToken('');
            setData(null);
          }}
          className="text-sm text-red-600 font-medium hover:underline"
        >
          Logout Admin
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center gap-4">
          <Building2 className="w-8 h-8 text-indigo-600" />
          <div>
            <p className="text-sm text-slate-500">Organizations</p>
            <p className="text-2xl font-bold">{data.stats.totalOrganizations}</p>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center gap-4">
          <Calendar className="w-8 h-8 text-emerald-600" />
          <div>
            <p className="text-sm text-slate-500">Total Events</p>
            <p className="text-2xl font-bold">{data.stats.totalEvents}</p>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center gap-4">
          <Users className="w-8 h-8 text-purple-600" />
          <div>
            <p className="text-sm text-slate-500">Total Registrations</p>
            <p className="text-2xl font-bold">{data.stats.totalRegistrations}</p>
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6">
        <h2 className="text-lg font-bold mb-4">Organizations</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs uppercase text-slate-500 border-b">
              <tr>
                <th className="py-2">Name</th>
                <th className="py-2">Email</th>
                <th className="py-2">Status</th>
                <th className="py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.organizations.map((org) => (
                <tr key={org._id}>
                  <td className="py-3 font-medium">{org.name}</td>
                  <td className="py-3 text-slate-600">{org.email}</td>
                  <td className="py-3">
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full ${
                        org.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {org.isActive ? 'Active' : 'Deactivated'}
                    </span>
                  </td>
                  <td className="py-3 text-right">
                    <button
                      onClick={() => toggleOrg(org._id)}
                      className="text-xs font-semibold px-3 py-1 rounded-lg border border-slate-300 hover:bg-slate-50"
                    >
                      {org.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6">
        <h2 className="text-lg font-bold mb-4">All Platform Events</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs uppercase text-slate-500 border-b">
              <tr>
                <th className="py-2">Event</th>
                <th className="py-2">Organization</th>
                <th className="py-2">Status</th>
                <th className="py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.events.map((ev) => (
                <tr key={ev._id}>
                  <td className="py-3 font-medium">{ev.title}</td>
                  <td className="py-3 text-slate-600">{ev.organizationId?.name || 'N/A'}</td>
                  <td className="py-3">{ev.status}</td>
                  <td className="py-3 text-right">
                    <button
                      onClick={() => takedownEvent(ev._id)}
                      className="text-xs font-semibold px-3 py-1 rounded-lg border border-red-200 text-red-700 hover:bg-red-50"
                    >
                      {ev.status === 'cancelled' ? 'Restore to Draft' : 'Take Down'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
