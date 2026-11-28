import React from 'react';
import { Link } from 'react-router-dom';
import { BriefcaseBusiness, ShieldCheck } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
                <BriefcaseBusiness className="h-4 w-4" />
              </div>
              <span className="text-base font-bold text-slate-900">
                CareerLink Networks
              </span>
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-500">
              Enterprise talent acquisition platform connecting high-impact candidates
              with global engineering, product, and corporate recruiting teams.
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600">
              <ShieldCheck className="h-3.5 w-3.5 text-indigo-600" />
              Secured via Spring Cloud Gateway & JWT
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Platform
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link to="/jobs" className="hover:text-indigo-600 transition-colors">
                  Browse Jobs
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-indigo-600 transition-colors">
                  Create Candidate Profile
                </Link>
              </li>
              <li>
                <Link to="/recruiter/jobs/new" className="hover:text-indigo-600 transition-colors">
                  Post an Opening
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Access
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link to="/login" className="hover:text-indigo-600 transition-colors">
                  Sign In
                </Link>
              </li>
              <li>
                <Link to="/candidate/dashboard" className="hover:text-indigo-600 transition-colors">
                  Candidate Portal
                </Link>
              </li>
              <li>
                <Link to="/recruiter/dashboard" className="hover:text-indigo-600 transition-colors">
                  Recruiter ATS
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} CareerLink Networks Inc. All rights reserved.</p>
          <p>Microservices Architecture • API Gateway Port 2029</p>
        </div>
      </div>
    </footer>
  );
}
