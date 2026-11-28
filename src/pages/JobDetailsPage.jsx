import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  DollarSign,
  Edit3,
  ExternalLink,
  Globe,
  Layers,
  MapPin,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { jobService } from '../api/jobService';
import { applicationService } from '../api/applicationService';
import { extractApiError } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { enrichJob, formatRelativeDate } from '../utils/jobHelpers';
import ApplyModal from '../components/ApplyModal';
import EmptyState from '../components/EmptyState';

export default function JobDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, role, user } = useAuth();
  const toast = useToast();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [hasApplied, setHasApplied] = useState(false);
  const [applyOpen, setApplyOpen] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadDetails() {
      setLoading(true);
      setError('');
      try {
        const raw = await jobService.getJobById(id);
        if (active) setJob(enrichJob(raw));
      } catch (err) {
        if (active) setError(extractApiError(err, 'Job opening not found.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDetails();
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    let active = true;
    async function checkIfApplied() {
      if (!isAuthenticated || role !== 'CANDIDATE' || !user?.userId || !id) return;
      try {
        const apps = await applicationService.getAllApplications();
        const found = apps.some(
          (a) =>
            Number(a.jobId) === Number(id) &&
            Number(a.profileId) === Number(user.userId)
        );
        if (active) setHasApplied(found);
      } catch {
        // non-blocking
      }
    }
    checkIfApplied();
    return () => {
      active = false;
    };
  }, [id, isAuthenticated, role, user?.userId]);

  const handleApplyClick = () => {
    if (!isAuthenticated) {
      toast.info('Please sign in as a Candidate to apply for this job.', 'Login Required');
      navigate('/login', { state: { from: { pathname: `/jobs/${id}` } } });
      return;
    }
    if (role !== 'CANDIDATE') {
      toast.warning('Recruiter accounts cannot submit candidate applications.');
      return;
    }
    setApplyOpen(true);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="animate-pulse space-y-6">
          <div className="h-5 w-32 rounded bg-slate-200" />
          <div className="h-44 rounded-2xl bg-white border border-slate-200 p-6" />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="h-80 rounded-2xl bg-white border border-slate-200 lg:col-span-2" />
            <div className="h-60 rounded-2xl bg-white border border-slate-200" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <EmptyState
          icon={Briefcase}
          title="Job Opening Not Found"
          description={error || 'This requisition may have been closed or removed.'}
          action={
            <Link
              to="/jobs"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Back to Job Board
            </Link>
          }
        />
      </div>
    );
  }

  const companyInitials = (job.companyName || 'CL')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

  const paragraphs = (job.plainDescription || '')
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 pb-28 sm:px-6 lg:px-8 lg:pb-12">
      <Link
        to="/jobs"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-indigo-600 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to all jobs
      </Link>

      {/* Header Banner */}
      <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="flex items-start gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-gradient-to-br from-indigo-50 to-blue-50 text-lg font-bold text-indigo-700">
              {companyInitials}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-indigo-50 px-3 py-0.5 text-xs font-semibold text-indigo-700">
                  {job.workMode}
                </span>
                <span className="rounded-full bg-slate-100 px-3 py-0.5 text-xs font-semibold text-slate-700">
                  {job.experienceLevel}
                </span>
                <span className="rounded-full bg-emerald-50 px-3 py-0.5 text-xs font-semibold text-emerald-700">
                  {job.industry}
                </span>
              </div>
              <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                {job.jobTitle}
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                  <Building2 className="h-4 w-4 text-slate-400" />
                  {job.companyName}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-slate-400" />
                  {job.jobGeo || 'Remote / Global'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <DollarSign className="h-4 w-4 text-emerald-600" />
                  {job.salaryLabel}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-slate-400" />
                  Posted {formatRelativeDate(job.postedDate)}
                </span>
              </div>
            </div>
          </div>

          {role === 'RECRUITER' && (
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                to={`/recruiter/jobs/${job.id}/edit`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Edit3 className="h-4 w-4" />
                Edit Job
              </Link>
              <Link
                to={`/recruiter/jobs/${job.id}/applications`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Review Applicants
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Content + Sticky Sidebar */}
      <div className="mt-7 grid grid-cols-1 gap-7 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
            <h2 className="text-lg font-bold text-slate-900">
              Role Overview & Responsibilities
            </h2>
            <div className="mt-4 space-y-4 text-sm leading-7 text-slate-700">
              {paragraphs.length > 0 ? (
                paragraphs.map((para, idx) => <p key={idx}>{para}</p>)
              ) : (
                <p>
                  Join {job.companyName} as a {job.jobTitle} working in a{' '}
                  {job.workMode.toLowerCase()} capacity. Collaborate across engineering,
                  product, and architecture teams to deliver scalable enterprise solutions.
                </p>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
            <h2 className="text-lg font-bold text-slate-900">
              Required Skills & Qualifications
            </h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {job.skills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center rounded-xl border border-indigo-100 bg-indigo-50/70 px-3.5 py-1.5 text-xs font-semibold text-indigo-700"
                >
                  {skill}
                </span>
              ))}
            </div>
            <ul className="mt-5 space-y-2.5 text-sm text-slate-700">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>Experience aligned with {job.experienceLevel} expectations.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>Strong communication and cross-functional collaboration skills.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>Ability to thrive in a {job.workMode.toLowerCase()} operating model.</span>
              </li>
            </ul>
          </section>
        </div>

        {/* Desktop Sticky Sidebar */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 space-y-5">
            <div className="hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:block">
              <h3 className="text-base font-bold text-slate-900">
                Ready to take the next step?
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                Your CareerLink profile and resume are pre-filled automatically when you
                apply.
              </p>

              {role !== 'RECRUITER' && (
                <button
                  type="button"
                  disabled={hasApplied}
                  onClick={handleApplyClick}
                  className={`mt-5 flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition-colors ${
                    hasApplied
                      ? 'cursor-default border border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'bg-indigo-600 text-white shadow-sm hover:bg-indigo-700'
                  }`}
                >
                  {hasApplied ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      Application Submitted
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      Apply Now
                    </>
                  )}
                </button>
              )}

              {job.url && (
                <a
                  href={job.url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Company Posting Reference
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h3 className="text-sm font-bold text-slate-900">About {job.companyName}</h3>
              <dl className="mt-4 space-y-3 text-xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <dt className="text-slate-500 flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5" />
                    Industry
                  </dt>
                  <dd className="font-semibold text-slate-800">{job.industry}</dd>
                </div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <dt className="text-slate-500 flex items-center gap-1.5">
                    <Globe className="h-3.5 w-3.5" />
                    Location
                  </dt>
                  <dd className="font-semibold text-slate-800">{job.jobGeo || 'Remote'}</dd>
                </div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <dt className="text-slate-500 flex items-center gap-1.5">
                    <Briefcase className="h-3.5 w-3.5" />
                    Work Mode
                  </dt>
                  <dd className="font-semibold text-slate-800">{job.workMode}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500 flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Verified Partner
                  </dt>
                  <dd className="font-semibold text-emerald-600">Active Requisition</dd>
                </div>
              </dl>
            </div>
          </div>
        </aside>
      </div>

      {/* Mobile Fixed Bottom Action Bar */}
      {role !== 'RECRUITER' && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 p-3 backdrop-blur-md lg:hidden">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-900">{job.jobTitle}</p>
              <p className="text-xs font-medium text-emerald-700">{job.salaryLabel}</p>
            </div>
            <button
              type="button"
              disabled={hasApplied}
              onClick={handleApplyClick}
              className={`shrink-0 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold ${
                hasApplied
                  ? 'border border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'bg-indigo-600 text-white hover:bg-indigo-700'
              }`}
            >
              {hasApplied ? (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  Applied
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Apply Now
                </>
              )}
            </button>
          </div>
        </div>
      )}

      <ApplyModal
        job={job}
        isOpen={applyOpen}
        onClose={() => setApplyOpen(false)}
        onApplied={() => setHasApplied(true)}
      />
    </div>
  );
}
