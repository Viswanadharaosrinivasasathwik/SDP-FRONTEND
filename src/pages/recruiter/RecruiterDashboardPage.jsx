import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Briefcase,
  CheckCircle2,
  Edit3,
  Eye,
  PlusCircle,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { jobService } from '../../api/jobService';
import { applicationService } from '../../api/applicationService';
import { extractApiError } from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { enrichJob } from '../../utils/jobHelpers';
import EmptyState from '../../components/EmptyState';
import { KpiCardSkeleton, TableRowSkeleton } from '../../components/Skeletons';

export default function RecruiterDashboardPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [scopeFilter, setScopeFilter] = useState('ALL');
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    let active = true;
    async function loadRecruiterData() {
      setLoading(true);
      try {
        const [allJobs, allApps] = await Promise.all([
          jobService.getAllJobs().catch(() => []),
          applicationService.getAllApplications().catch(() => []),
        ]);
        if (!active) return;

        setJobs(allJobs.map(enrichJob).sort((a, b) => Number(b.id) - Number(a.id)));
        setApplications(allApps);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadRecruiterData();
    return () => {
      active = false;
    };
  }, []);

  const scopedJobs = useMemo(() => {
    let list = jobs;
    if (scopeFilter === 'MINE' && user?.userId) {
      list = list.filter(
        (j) =>
          Number(j.recruiter?.id) === Number(user.userId) ||
          j.recruiter?.email?.toLowerCase() === user.email?.toLowerCase()
      );
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter((j) =>
        `${j.jobTitle} ${j.companyName} ${j.jobGeo}`.toLowerCase().includes(q)
      );
    }
    return list;
  }, [jobs, scopeFilter, search, user?.userId, user?.email]);

  const appsByJob = useMemo(() => {
    const map = new Map();
    applications.forEach((app) => {
      const jid = Number(app.jobId);
      if (!map.has(jid)) map.set(jid, []);
      map.get(jid).push(app);
    });
    return map;
  }, [applications]);

  const stats = useMemo(() => {
    const activePostings = scopedJobs.length;
    const jobIds = new Set(scopedJobs.map((j) => Number(j.id)));
    const relevantApps = applications.filter((a) => jobIds.has(Number(a.jobId)));
    const totalApplicants = relevantApps.length;
    const shortlisted = relevantApps.filter(
      (a) => String(a.status).toUpperCase() === 'SHORTLISTED'
    ).length;
    const hired = relevantApps.filter(
      (a) => String(a.status).toUpperCase() === 'HIRED'
    ).length;
    return { activePostings, totalApplicants, shortlisted, hired };
  }, [scopedJobs, applications]);

  const handleDeleteJob = async (job) => {
    if (!window.confirm(`Delete job posting "${job.jobTitle}"? This action cannot be undone.`)) {
      return;
    }
    setDeletingId(job.id);
    try {
      await jobService.deleteJob(job.id);
      setJobs((prev) => prev.filter((j) => j.id !== job.id));
      toast.success(`Removed "${job.jobTitle}".`, 'Job Deleted');
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to delete job posting.'));
    } finally {
      setDeletingId(null);
    }
  };

  const kpis = [
    {
      label: 'Active Postings',
      value: stats.activePostings,
      sub: 'Open requisitions',
      icon: Briefcase,
      tone: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Total Applicants',
      value: stats.totalApplicants,
      sub: 'Across listed openings',
      icon: Users,
      tone: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'Shortlisted',
      value: stats.shortlisted,
      sub: 'Ready for interviews',
      icon: Award,
      tone: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Hired',
      value: stats.hired,
      sub: 'Accepted offers',
      icon: CheckCircle2,
      tone: 'bg-emerald-50 text-emerald-600',
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Recruiter ATS Console
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">
            Talent Pipeline Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Signed in as {user?.fullName || user?.email}
            {user?.companyName ? ` • ${user.companyName}` : ''}
          </p>
        </div>

        <Link
          to="/recruiter/jobs/new"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 transition-colors"
        >
          <PlusCircle className="h-4 w-4" />
          Post a New Job
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => <KpiCardSkeleton key={i} />)
          : kpis.map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {kpi.label}
                  </span>
                  <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${kpi.tone}`}>
                    <kpi.icon className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-3 text-3xl font-extrabold text-slate-900">{kpi.value}</p>
                <p className="mt-1 text-xs text-slate-500">{kpi.sub}</p>
              </div>
            ))}
      </div>

      {/* Requisitions Toolbar */}
      <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setScopeFilter('ALL')}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                scopeFilter === 'ALL'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All Postings ({jobs.length})
            </button>
            <button
              type="button"
              onClick={() => setScopeFilter('MINE')}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                scopeFilter === 'MINE'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              My Assigned Postings
            </button>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search postings..."
              className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>
      </div>

      {/* Jobs Table / Cards */}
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
        ) : scopedJobs.length === 0 ? (
          <EmptyState
            icon={Briefcase}
            title="No job postings found"
            description="Create a new job requisition to start receiving qualified candidate applications."
            action={
              <Link
                to="/recruiter/jobs/new"
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                <PlusCircle className="h-4 w-4" />
                Post a Job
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
                      Job Title & Company
                    </th>
                    <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Work Mode & Level
                    </th>
                    <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Applicants
                    </th>
                    <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Location
                    </th>
                    <th className="px-6 py-3.5 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {scopedJobs.map((job) => {
                    const jobApps = appsByJob.get(Number(job.id)) || [];
                    const shortlistedCount = jobApps.filter(
                      (a) => String(a.status).toUpperCase() === 'SHORTLISTED'
                    ).length;

                    return (
                      <tr key={job.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-6 py-4">
                          <Link
                            to={`/jobs/${job.id}`}
                            className="font-bold text-slate-900 hover:text-indigo-600"
                          >
                            {job.jobTitle}
                          </Link>
                          <p className="text-xs text-slate-500">{job.companyName}</p>
                        </td>
                        <td className="px-6 py-4 text-xs">
                          <span className="inline-block rounded-full bg-indigo-50 px-2.5 py-0.5 font-semibold text-indigo-700">
                            {job.workMode}
                          </span>
                          <p className="mt-1 text-slate-500">{job.experienceLevel}</p>
                        </td>
                        <td className="px-6 py-4">
                          <Link
                            to={`/recruiter/jobs/${job.id}/applications`}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-indigo-50 hover:text-indigo-700 transition-colors"
                          >
                            <Users className="h-3.5 w-3.5" />
                            {jobApps.length} Applicant{jobApps.length === 1 ? '' : 's'}
                            {shortlistedCount > 0 && (
                              <span className="ml-1 rounded-full bg-indigo-600 px-1.5 py-0.2 text-[10px] text-white">
                                {shortlistedCount} shortlisted
                              </span>
                            )}
                          </Link>
                        </td>
                        <td className="px-6 py-4 text-xs text-slate-600">
                          {job.jobGeo || 'Remote'}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            <Link
                              to={`/recruiter/jobs/${job.id}/applications`}
                              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Review
                            </Link>
                            <Link
                              to={`/recruiter/jobs/${job.id}/edit`}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                              title="Edit job"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </Link>
                            <button
                              type="button"
                              disabled={deletingId === job.id}
                              onClick={() => handleDeleteJob(job)}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                              title="Delete job"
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
              {scopedJobs.map((job) => {
                const jobApps = appsByJob.get(Number(job.id)) || [];
                return (
                  <div
                    key={job.id}
                    className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">{job.jobTitle}</h3>
                        <p className="text-xs text-slate-500">
                          {job.companyName} • {job.jobGeo || 'Remote'}
                        </p>
                      </div>
                      <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                        {jobApps.length} applicants
                      </span>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                      <Link
                        to={`/recruiter/jobs/${job.id}/applications`}
                        className="flex-1 rounded-xl bg-indigo-600 py-2 text-center text-xs font-semibold text-white"
                      >
                        Review Applicants
                      </Link>
                      <Link
                        to={`/recruiter/jobs/${job.id}/edit`}
                        className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700"
                      >
                        Edit
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDeleteJob(job)}
                        className="rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600"
                      >
                        Delete
                      </button>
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
