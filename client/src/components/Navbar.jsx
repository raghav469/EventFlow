import { Link, useNavigate } from 'react-router-dom';
import { Calendar, LogOut, PlusCircle, LayoutDashboard, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { resolveAssetUrl } from '../api/client';

export default function Navbar() {
  const { organization, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 font-bold text-xl text-indigo-600">
          <Calendar className="w-6 h-6" />
          <span>EventFlow</span>
        </Link>

        <nav className="flex items-center gap-3 sm:gap-5">
          {organization ? (
            <>
              <Link
                to="/dashboard"
                className="flex items-center gap-1.5 text-sm font-medium text-slate-700 hover:text-indigo-600"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span className="hidden sm:inline">Dashboard</span>
              </Link>
              <Link
                to="/events/new"
                className="flex items-center gap-1.5 text-sm font-medium bg-indigo-600 text-white px-3.5 py-2 rounded-lg hover:bg-indigo-700 transition"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Create Event</span>
              </Link>
              <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
                {organization.logoUrl ? (
                  <img
                    src={resolveAssetUrl(organization.logoUrl)}
                    alt={organization.name}
                    className="w-8 h-8 rounded-full object-cover border border-slate-200"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-bold">
                    {organization.name?.[0]?.toUpperCase()}
                  </div>
                )}
                <span className="hidden md:inline text-sm font-medium text-slate-700">
                  {organization.name}
                </span>
                <button
                  onClick={handleLogout}
                  title="Logout"
                  className="p-2 text-slate-500 hover:text-red-600 rounded-lg hover:bg-slate-100"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </>
          ) : (
            <>
              <Link
                to="/admin"
                className="flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                <Shield className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Admin</span>
              </Link>
              <Link
                to="/login"
                className="text-sm font-medium text-slate-700 hover:text-indigo-600"
              >
                Log in
              </Link>
              <Link
                to="/signup"
                className="text-sm font-medium bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition"
              >
                Org Sign Up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
