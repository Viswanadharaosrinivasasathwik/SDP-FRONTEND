import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function UnauthorizedPage() {
  const { role } = useAuth();
  const homeRoute =
    role === 'RECRUITER'
      ? '/recruiter/dashboard'
      : role === 'CANDIDATE'
      ? '/candidate/dashboard'
      : '/';

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center px-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
        <ShieldAlert className="h-8 w-8" />
      </div>
      <p className="mt-5 text-xs font-semibold uppercase tracking-wider text-rose-600">
        403 • Access Restricted
      </p>
      <h1 className="mt-2 text-2xl font-extrabold text-slate-900">
        You do not have permission to view this page
      </h1>
      <p className="mt-2 text-sm text-slate-500">
        Your current account role ({role || 'Guest'}) is not authorized for this
        workspace route.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          to={homeRoute}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Go to My Workspace
        </Link>
        <Link
          to="/jobs"
          className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Browse Jobs
        </Link>
      </div>
    </div>
  );
}
