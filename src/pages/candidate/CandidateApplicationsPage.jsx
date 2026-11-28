import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Calendar,
  ExternalLink,
  FileText,
  Search,
  Trash2,
} from 'lucide-react';
import { applicationService } from '../../api/applicationService';
import { jobService } from '../../api/jobService';
import { extractApiError } from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { enrichJob } from '../../utils/jobHelpers';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import { TableRowSkeleton } from '../../components/Skeletons';

const STATUS_TABS = [
  { key: 'ALL', label: 'All' },
  { key: 'APPLIED', label: 'Applied' },
  { key: 'UNDER_REVIEW', label: 'Under Review' },
  { key: 'SHORTLISTED', label: 'Shortlisted' },
  { key: 'HIRED', label: 'Hired' },
  { key: 'REJECTED', label: 'Rejected' },
];

export default function CandidateApplicationsPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [applications, setApplications] = useState([]);
  const [jobsMap, setJobsMap] = useState(new Map());
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [withdrawingId, setWithdrawingId] = useState(null);

  useEffect(() => {
    let active = true;
    async function loadData() {
      setLoading(true);
      try {
        const [allApps, allJobs] = await Promise.all([
          applicationService.getAllApplications(),
          jobService.getAllJobs().catch(() => []),
        ]);
        if (!active) return;

        const map = new Map();
        allJobs.map(enrichJob).forEach((j) => map.set(Number(j.id), j));
        setJobsMap(map);

        const mine = user?.userId
          ? allApps.filter((a) => Number(a.profileId) === Number(user.userId))
          : [];
        setApplications(
          mine.sort((a, b) => new Date(b.appliedDate) - new Date(a.appliedDate))
        );
      } catch (err) {
        toast.error(extractApiError(err, 'Failed to load applications.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadData();
    return () => {
      active = false;
    };
  }, [user?.userId]);

  const filteredApps = useMemo(() => {
    return applications.filter((app) => {
      const normalizedStatus = String(app.status || 'APPLIED').toUpperCase();
      if (statusFilter !== 'ALL' && normalizedStatus !== statusFilter) {
        return false;
      }
      if (search.trim()) {
        const job = jobsMap.get(Number(app.jobId));
        const text = `${job?.jobTitle || ''} ${job?.companyName || ''} ${app.id}`.toLowerCase();
        if (!text.includes(search.trim().toLowerCase())) return false;
      }
      return true;
    });
  }, [applications, statusFilter, search, jobsMap]);

  const handleWithdraw = async (id) => {
    setWithdrawingId(id);
    try {
      await applicationService.deleteApplication(id);
      setApplications((prev) => prev.filter((a) => a.id !== id));
      toast.info('Application withdrawn.', 'Removed');
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to withdraw application.'));
    } finally {
      setWithdrawingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Application History
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
            My Applications
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Monitor hiring progress and recruiter status updates in real time.
          </p>
        </div>
        <Link
          to="/jobs"
          className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Browse More Jobs
        </Link>
      </div>

      {/* Filters & Search */}
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex flex-wrap gap-1.5">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  statusFilter === tab.key
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by role or company..."
              className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>
      </div>

      {/* Table / Cards */}
      <div className="mt-6">
        {loading ? (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <table className="w-full">
              <tbody>
                {Array.from({ length: 4 }).map((_, i) => (
                  <TableRowSkeleton key={i} cols={5} />
                ))}
              </tbody>
            </table>
          </div>
        ) : filteredApps.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No applications match this filter"
            description="Try selecting another status filter or explore open positions on the Job Board."
            action={
              <Link
                to="/jobs"
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Explore Jobs
              </Link>
            }
          />
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs md:block">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Role & Company
                    </th>
                    <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Location / Type
                    </th>
                    <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Applied Date
                    </th>
                    <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Status
                    </th>
                    <th className="px-6 py-3.5 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {filteredApps.map((app) => {
                    const job = jobsMap.get(Number(app.jobId));
                    const formattedDate = app.appliedDate
                      ? new Date(app.appliedDate).toLocaleString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                          hour: 'numeric',
                          minute: '2-digit',
                        })
                      : 'Recently';

                    return (
                      <tr key={app.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-6 py-4">
                          <Link
                            to={`/jobs/${app.jobId}`}
                            className="font-bold text-slate-900 hover:text-indigo-600"
                          >
                            {job?.jobTitle || `Job Requisition #${app.jobId}`}
                          </Link>
                          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                            <Building2 className="h-3.5 w-3.5" />
                            {job?.companyName || 'Enterprise Partner'}
                          </p>
                        </td>
                        <td className="px-6 py-4 text-xs text-slate-600">
                          <p className="font-medium text-slate-800">
                            {job?.jobGeo || 'Global'}
                          </p>
                          <p className="text-slate-500">{job?.workMode || 'Full-time'}</p>
                        </td>
                        <td className="px-6 py-4 text-xs text-slate-600">
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5 text-slate-400" />
                            {formattedDate}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <StatusBadge status={app.status} />
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            <Link
                              to={`/jobs/${app.jobId}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              View
                              <ExternalLink className="h-3 w-3" />
                            </Link>
                            <button
                              type="button"
                              disabled={withdrawingId === app.id}
                              onClick={() => handleWithdraw(app.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                              title="Withdraw application"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked Cards */}
            <div className="space-y-3 md:hidden">
              {filteredApps.map((app) => {
                const job = jobsMap.get(Number(app.jobId));
                return (
                  <div
                    key={app.id}
                    className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link
                          to={`/jobs/${app.jobId}`}
                          className="text-sm font-bold text-slate-900"
                        >
                          {job?.jobTitle || `Position #${app.jobId}`}
                        </Link>
                        <p className="text-xs text-slate-500">
                          {job?.companyName || 'Enterprise Partner'} • {job?.jobGeo || 'Remote'}
                        </p>
                      </div>
                      <StatusBadge status={app.status} />
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                      <span>
                        {app.appliedDate
                          ? new Date(app.appliedDate).toLocaleDateString()
                          : 'Recently'}
                      </span>
                      <div className="flex items-center gap-2">
                        <Link
                          to={`/jobs/${app.jobId}`}
                          className="font-semibold text-indigo-600"
                        >
                          View Job
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleWithdraw(app.id)}
                          className="font-semibold text-rose-600"
                        >
                          Withdraw
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
