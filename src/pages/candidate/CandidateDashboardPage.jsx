import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Briefcase,
  CheckCircle2,
  Clock,
  FileText,
  Sparkles,
  UserCircle2,
} from 'lucide-react';
import { applicationService } from '../../api/applicationService';
import { jobService } from '../../api/jobService';
import { profileService } from '../../api/profileService';
import { useAuth } from '../../context/AuthContext';
import { computeSkillMatch, enrichJob, formatRelativeDate } from '../../utils/jobHelpers';
import { computeProfileCompletion, getProfileMeta } from '../../utils/profileHelpers';
import StatusBadge from '../../components/StatusBadge';
import JobCard from '../../components/JobCard';
import ApplyModal from '../../components/ApplyModal';
import EmptyState from '../../components/EmptyState';
import { JobCardSkeleton, KpiCardSkeleton } from '../../components/Skeletons';

export default function CandidateDashboardPage() {
  const { user } = useAuth();

  const [profile, setProfile] = useState(user?.profile || null);
  const [applications, setApplications] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedJob, setSelectedJob] = useState(null);

  useEffect(() => {
    let active = true;
    async function loadDashboardData() {
      setLoading(true);
      try {
        const [allJobs, allApps, allProfiles] = await Promise.all([
          jobService.getAllJobs().catch(() => []),
          applicationService.getAllApplications().catch(() => []),
          profileService.getAllProfiles().catch(() => []),
        ]);

        if (!active) return;

        const matchedProfile =
          allProfiles.find(
            (p) => p.email?.toLowerCase() === user?.email?.toLowerCase()
          ) || user?.profile;

        const meta = getProfileMeta(user?.email);
        const mergedProfile = matchedProfile ? { ...matchedProfile, ...meta } : null;
        setProfile(mergedProfile);

        const resolvedProfileId = mergedProfile?.id || user?.userId;
        const myApps = resolvedProfileId
          ? allApps.filter((a) => Number(a.profileId) === Number(resolvedProfileId))
          : [];

        setApplications(
          myApps.sort((a, b) => new Date(b.appliedDate) - new Date(a.appliedDate))
        );
        setJobs(allJobs.map(enrichJob));
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDashboardData();
    return () => {
      active = false;
    };
  }, [user?.email, user?.userId]);

  const jobMap = useMemo(() => {
    const map = new Map();
    jobs.forEach((j) => map.set(Number(j.id), j));
    return map;
  }, [jobs]);

  const appliedJobIds = useMemo(
    () => new Set(applications.map((a) => Number(a.jobId))),
    [applications]
  );

  const profileCompletion = useMemo(
    () => computeProfileCompletion(profile, getProfileMeta(user?.email)),
    [profile, user?.email]
  );

  const stats = useMemo(() => {
    const total = applications.length;
    const underReview = applications.filter(
      (a) => String(a.status).toUpperCase() === 'UNDER_REVIEW'
    ).length;
    const shortlisted = applications.filter((a) =>
      ['SHORTLISTED', 'HIRED'].includes(String(a.status).toUpperCase())
    ).length;
    return { total, underReview, shortlisted };
  }, [applications]);

  const recommendedJobs = useMemo(() => {
    const skillsStr = profile?.skills || '';
    return jobs
      .filter((j) => !appliedJobIds.has(Number(j.id)))
      .map((job) => ({
        job,
        match: computeSkillMatch(job.skills, skillsStr) ?? 0,
      }))
      .sort((a, b) => b.match - a.match || Number(b.job.id) - Number(a.job.id))
      .slice(0, 4);
  }, [jobs, appliedJobIds, profile?.skills]);

  const kpis = [
    {
      label: 'Total Applications',
      value: stats.total,
      sub: 'Submitted across CareerLink',
      icon: FileText,
      tone: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'Under Review',
      value: stats.underReview,
      sub: 'Active recruiter screening',
      icon: Clock,
      tone: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Shortlisted',
      value: stats.shortlisted,
      sub: 'Shortlisted or hired',
      icon: Award,
      tone: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Profile Completion',
      value: `${profileCompletion}%`,
      sub: profileCompletion < 100 ? 'Complete profile for better matches' : 'Profile ready',
      icon: CheckCircle2,
      tone: 'bg-emerald-50 text-emerald-600',
      progress: profileCompletion,
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Greeting Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Candidate Workspace
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">
            Welcome back, {profile?.fullName || user?.fullName || 'Candidate'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {profile?.headline || 'Track your active job applications and discover skill-matched roles.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/candidate/profile"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <UserCircle2 className="h-4 w-4 text-indigo-600" />
            Update Profile
          </Link>
          <Link
            to="/jobs"
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700"
          >
            <Briefcase className="h-4 w-4" />
            Browse Jobs
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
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
                {typeof kpi.progress === 'number' && (
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all"
                      style={{ width: `${kpi.progress}%` }}
                    />
                  </div>
                )}
                <p className="mt-2 text-xs text-slate-500">{kpi.sub}</p>
              </div>
            ))}
      </div>

      {/* Recent Application Status Tracker */}
      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Recent Application Tracker
            </h2>
            <p className="text-xs text-slate-500">
              Live statuses synchronized from the Application Service.
            </p>
          </div>
          <Link
            to="/candidate/applications"
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            View all
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-5">
          {loading ? (
            <div className="space-y-3 animate-pulse">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-14 rounded-xl bg-slate-100" />
              ))}
            </div>
          ) : applications.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No applications submitted yet"
              description="Browse enterprise openings and submit your first pre-filled application."
              action={
                <Link
                  to="/jobs"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  Explore Open Roles
                </Link>
              }
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {applications.slice(0, 5).map((app) => {
                const job = jobMap.get(Number(app.jobId));
                return (
                  <div
                    key={app.id}
                    className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <Link
                        to={`/jobs/${app.jobId}`}
                        className="text-sm font-bold text-slate-900 hover:text-indigo-600"
                      >
                        {job?.jobTitle || `Position #${app.jobId}`}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {job?.companyName || 'Enterprise Partner'} • Applied{' '}
                        {formatRelativeDate(app.appliedDate)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusBadge status={app.status} />
                      <Link
                        to={`/jobs/${app.jobId}`}
                        className="text-xs font-semibold text-slate-600 hover:text-indigo-600"
                      >
                        Details
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Recommended Jobs */}
      <section className="mt-8">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-indigo-600" />
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Recommended for Your Skills
              </h2>
              <p className="text-xs text-slate-500">
                Ranked using your profile skill tags ({profile?.skills || 'Add skills in profile'}).
              </p>
            </div>
          </div>
          <Link
            to="/jobs"
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            Browse all →
          </Link>
        </div>

        <div className="mt-5">
          {loading ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {Array.from({ length: 2 }).map((_, i) => (
                <JobCardSkeleton key={i} />
              ))}
            </div>
          ) : recommendedJobs.length === 0 ? (
            <EmptyState
              icon={Briefcase}
              title="No new recommendations right now"
              description="Check the full Job Board or update your skills to unlock tailored matches."
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {recommendedJobs.map(({ job, match }) => (
                <JobCard
                  key={job.id}
                  job={job}
                  matchScore={match}
                  hasApplied={appliedJobIds.has(Number(job.id))}
                  onQuickApply={(j) => setSelectedJob(j)}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <ApplyModal
        job={selectedJob}
        isOpen={Boolean(selectedJob)}
        onClose={() => setSelectedJob(null)}
        onApplied={(created) => {
          if (created) {
            setApplications((prev) => [created, ...prev]);
          }
        }}
      />
    </div>
  );
}
