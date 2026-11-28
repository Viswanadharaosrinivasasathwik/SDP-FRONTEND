import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Building2,
  Clock,
  DollarSign,
  MapPin,
  Sparkles,
  Zap,
} from 'lucide-react';
import { formatRelativeDate } from '../utils/jobHelpers';

export default function JobCard({
  job,
  onQuickApply,
  hasApplied = false,
  matchScore = null,
  showQuickApply = true,
}) {
  const companyInitials = (job.companyName || 'CL')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md hover:shadow-indigo-950/5">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-gradient-to-br from-slate-50 to-indigo-50 text-sm font-bold text-indigo-700">
              {companyInitials || 'CL'}
            </div>
            <div className="min-w-0">
              <Link
                to={`/jobs/${job.id}`}
                className="block truncate text-base font-bold text-slate-900 group-hover:text-indigo-600 transition-colors"
              >
                {job.jobTitle}
              </Link>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                  <Building2 className="h-3.5 w-3.5 text-slate-400" />
                  {job.companyName || 'Enterprise Partner'}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" />
                  {job.jobGeo || 'Global / Remote'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-end gap-1.5">
            <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
              {job.workMode}
            </span>
            {matchScore !== null && matchScore > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                <Sparkles className="h-3 w-3" />
                {matchScore}% match
              </span>
            )}
          </div>
        </div>

        <p className="mt-3.5 line-clamp-2 text-sm leading-relaxed text-slate-600">
          {job.plainDescription || 'Explore responsibilities, qualifications, and team culture for this role.'}
        </p>

        <div className="mt-4 flex flex-wrap gap-1.5">
          <span className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-700">
            {job.experienceLevel}
          </span>
          {(job.skills || []).slice(0, 3).map((skill) => (
            <span
              key={skill}
              className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-600"
            >
              {skill}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
            <DollarSign className="h-3.5 w-3.5 text-emerald-600" />
            {job.salaryLabel}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            {formatRelativeDate(job.postedDate)}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to={`/jobs/${job.id}`}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-slate-300 hover:bg-slate-50 transition-colors"
          >
            View Details
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          {showQuickApply && (
            <button
              type="button"
              disabled={hasApplied}
              onClick={() => onQuickApply?.(job)}
              className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                hasApplied
                  ? 'cursor-default bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-xs'
              }`}
            >
              <Zap className="h-3.5 w-3.5" />
              {hasApplied ? 'Applied' : 'Quick Apply'}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
