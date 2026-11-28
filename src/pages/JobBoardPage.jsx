import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Briefcase,
  Filter,
  MapPin,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { jobService } from '../api/jobService';
import { applicationService } from '../api/applicationService';
import { extractApiError } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { computeSkillMatch, enrichJob } from '../utils/jobHelpers';
import JobCard from '../components/JobCard';
import ApplyModal from '../components/ApplyModal';
import EmptyState from '../components/EmptyState';
import { JobCardSkeleton } from '../components/Skeletons';

const EMPLOYMENT_TYPES = ['Full-time', 'Remote', 'Hybrid', 'Contract'];
const EXPERIENCE_LEVELS = ['Entry Level', 'Mid-Level', 'Senior', 'Lead / Principal'];
const SALARY_RANGES = [
  { label: 'Any Salary', min: 0 },
  { label: '$60k+', min: 60 },
  { label: '$100k+', min: 100 },
  { label: '$140k+', min: 140 },
  { label: '$170k+', min: 170 },
];
const INDUSTRIES = [
  'Enterprise Software',
  'AI & Data',
  'Cloud & Security',
  'FinTech & Finance',
  'Design & Product',
  'HealthTech',
  'E-Commerce',
];

export default function JobBoardPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isAuthenticated, role, user } = useAuth();
  const toast = useToast();

  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState('');
  const [appliedJobIds, setAppliedJobIds] = useState(new Set());
  const [selectedJob, setSelectedJob] = useState(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [query, setQuery] = useState(() => searchParams.get('q') || '');
  const [locationFilter, setLocationFilter] = useState(() => searchParams.get('loc') || '');
  const [selectedModes, setSelectedModes] = useState(() => {
    const mode = searchParams.get('mode');
    return mode ? [mode] : [];
  });
  const [selectedLevels, setSelectedLevels] = useState([]);
  const [minSalary, setMinSalary] = useState(0);
  const [selectedIndustries, setSelectedIndustries] = useState(() => {
    const ind = searchParams.get('industry');
    return ind ? [ind] : [];
  });

  const loadJobs = async () => {
    setLoading(true);
    setError('');
    try {
      const raw = await jobService.getAllJobs();
      setJobs(raw.map(enrichJob).sort((a, b) => Number(b.id) - Number(a.id)));
    } catch (err) {
      setError(extractApiError(err, 'Unable to load job catalog.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJobs();
  }, []);

  useEffect(() => {
    let active = true;
    async function loadApplications() {
      if (!isAuthenticated || role !== 'CANDIDATE' || !user?.userId) return;
      try {
        const apps = await applicationService.getAllApplications();
        if (active) {
          setAppliedJobIds(
            new Set(
              apps
                .filter((a) => Number(a.profileId) === Number(user.userId))
                .map((a) => Number(a.jobId))
            )
          );
        }
      } catch {
        // non-blocking
      }
    }
    loadApplications();
    return () => {
      active = false;
    };
  }, [isAuthenticated, role, user?.userId]);

  const toggleItem = (list, setList, value) => {
    setList((prev) =>
      prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]
    );
  };

  const clearAllFilters = () => {
    setQuery('');
    setLocationFilter('');
    setSelectedModes([]);
    setSelectedLevels([]);
    setMinSalary(0);
    setSelectedIndustries([]);
    setSearchParams({});
  };

  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const text = `${job.jobTitle} ${job.companyName} ${job.plainDescription} ${job.skills.join(' ')}`.toLowerCase();
        if (!text.includes(q)) return false;
      }

      if (locationFilter.trim()) {
        const loc = locationFilter.trim().toLowerCase();
        const geo = `${job.jobGeo || ''} ${job.workMode || ''}`.toLowerCase();
        if (!geo.includes(loc)) return false;
      }

      if (selectedModes.length > 0 && !selectedModes.includes(job.workMode)) {
        return false;
      }

      if (selectedLevels.length > 0 && !selectedLevels.includes(job.experienceLevel)) {
        return false;
      }

      if (minSalary > 0 && job.salaryMax < minSalary) {
        return false;
      }

      if (
        selectedIndustries.length > 0 &&
        !selectedIndustries.includes(job.industry)
      ) {
        return false;
      }

      return true;
    });
  }, [
    jobs,
    query,
    locationFilter,
    selectedModes,
    selectedLevels,
    minSalary,
    selectedIndustries,
  ]);

  const activeTags = [
    ...(query.trim() ? [{ key: 'q', label: `Search: ${query.trim()}`, clear: () => setQuery('') }] : []),
    ...(locationFilter.trim()
      ? [{ key: 'loc', label: `Location: ${locationFilter.trim()}`, clear: () => setLocationFilter('') }]
      : []),
    ...selectedModes.map((m) => ({
      key: `mode_${m}`,
      label: m,
      clear: () => toggleItem(selectedModes, setSelectedModes, m),
    })),
    ...selectedLevels.map((lvl) => ({
      key: `lvl_${lvl}`,
      label: lvl,
      clear: () => toggleItem(selectedLevels, setSelectedLevels, lvl),
    })),
    ...(minSalary > 0
      ? [{ key: 'sal', label: `$${minSalary}k+`, clear: () => setMinSalary(0) }]
      : []),
    ...selectedIndustries.map((ind) => ({
      key: `ind_${ind}`,
      label: ind,
      clear: () => toggleItem(selectedIndustries, setSelectedIndustries, ind),
    })),
  ];

  const handleQuickApply = (job) => {
    if (!isAuthenticated) {
      toast.info('Sign in with your Candidate account to apply.', 'Authentication Needed');
      navigate('/login', { state: { from: { pathname: `/jobs/${job.id}` } } });
      return;
    }
    if (role !== 'CANDIDATE') {
      toast.warning('Only Candidate accounts can submit job applications.');
      return;
    }
    setSelectedJob(job);
  };

  const handleSyncExternal = async () => {
    setSyncing(true);
    try {
      const fetched = await jobService.fetchExternalJobs();
      toast.success(`Synced ${fetched.length} remote jobs from external feed.`);
      await loadJobs();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to sync external jobs.'));
    } finally {
      setSyncing(false);
    }
  };

  const filterSidebarContent = (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <SlidersHorizontal className="h-4 w-4 text-indigo-600" />
          Filters
        </div>
        {activeTags.length > 0 && (
          <button
            type="button"
            onClick={clearAllFilters}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            Reset all
          </button>
        )}
      </div>

      {/* Employment Type */}
      <div className="border-t border-slate-100 pt-5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
          Employment Type
        </h3>
        <div className="mt-3 space-y-2.5">
          {EMPLOYMENT_TYPES.map((type) => (
            <label
              key={type}
              className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-700 hover:text-slate-900"
            >
              <input
                type="checkbox"
                checked={selectedModes.includes(type)}
                onChange={() => toggleItem(selectedModes, setSelectedModes, type)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span>{type}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Experience Level */}
      <div className="border-t border-slate-100 pt-5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
          Experience Level
        </h3>
        <div className="mt-3 space-y-2.5">
          {EXPERIENCE_LEVELS.map((level) => (
            <label
              key={level}
              className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-700 hover:text-slate-900"
            >
              <input
                type="checkbox"
                checked={selectedLevels.includes(level)}
                onChange={() => toggleItem(selectedLevels, setSelectedLevels, level)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span>{level}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Salary Range */}
      <div className="border-t border-slate-100 pt-5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
          Minimum Salary
        </h3>
        <div className="mt-3 space-y-2">
          {SALARY_RANGES.map((range) => (
            <label
              key={range.min}
              className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-700 hover:text-slate-900"
            >
              <input
                type="radio"
                name="salaryRange"
                checked={minSalary === range.min}
                onChange={() => setMinSalary(range.min)}
                className="h-4 w-4 border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span>{range.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Industry */}
      <div className="border-t border-slate-100 pt-5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
          Industry
        </h3>
        <div className="mt-3 space-y-2.5">
          {INDUSTRIES.map((industry) => (
            <label
              key={industry}
              className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-700 hover:text-slate-900"
            >
              <input
                type="checkbox"
                checked={selectedIndustries.includes(industry)}
                onChange={() =>
                  toggleItem(selectedIndustries, setSelectedIndustries, industry)
                }
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span>{industry}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header + Search Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Enterprise Job Catalog
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {loading
                ? 'Loading active openings...'
                : `Showing ${filteredJobs.length} of ${jobs.length} active positions`}
            </p>
          </div>
          {role === 'RECRUITER' && (
            <button
              type="button"
              onClick={handleSyncExternal}
              disabled={syncing}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
              {syncing ? 'Syncing Feed...' : 'Import External Jobs'}
            </button>
          )}
        </div>

        <div className="mt-5 flex flex-col gap-3 md:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by title, company, or skill..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <div className="relative md:w-64">
            <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              placeholder="Location or Remote"
              className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 lg:hidden"
          >
            <Filter className="h-4 w-4 text-indigo-600" />
            Filters
            {activeTags.length > 0 && (
              <span className="rounded-full bg-indigo-600 px-1.5 py-0.5 text-[10px] text-white">
                {activeTags.length}
              </span>
            )}
          </button>
        </div>

        {/* Active Filter Chips */}
        {activeTags.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {activeTags.map((tag) => (
              <button
                key={tag.key}
                type="button"
                onClick={tag.clear}
                className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
              >
                <span>{tag.label}</span>
                <X className="h-3.5 w-3.5" />
              </button>
            ))}
            <button
              type="button"
              onClick={clearAllFilters}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 ml-1"
            >
              Clear all
            </button>
          </div>
        )}
      </div>

      {/* Main Layout */}
      <div className="mt-7 grid grid-cols-1 gap-7 lg:grid-cols-12">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            {filterSidebarContent}
          </div>
        </aside>

        {/* Job Results */}
        <div className="lg:col-span-9">
          {error && (
            <div className="mb-5 flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              <span>{error}</span>
              <button
                type="button"
                onClick={loadJobs}
                className="font-semibold underline hover:text-rose-900"
              >
                Retry
              </button>
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {Array.from({ length: 6 }).map((_, idx) => (
                <JobCardSkeleton key={idx} />
              ))}
            </div>
          ) : filteredJobs.length === 0 ? (
            <EmptyState
              icon={Briefcase}
              title="No matching jobs found"
              description="Try widening your search keywords, clearing location restrictions, or resetting sidebar filters."
              action={
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  Clear All Filters
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {filteredJobs.map((job) => (
                <JobCard
                  key={job.id}
                  job={job}
                  hasApplied={appliedJobIds.has(Number(job.id))}
                  matchScore={
                    role === 'CANDIDATE'
                      ? computeSkillMatch(job.skills, user?.profile?.skills)
                      : null
                  }
                  showQuickApply={role !== 'RECRUITER'}
                  onQuickApply={handleQuickApply}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 flex w-full max-w-xs flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <span className="font-bold text-slate-900">Filter Jobs</span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">{filterSidebarContent}</div>
            <div className="border-t border-slate-200 p-4">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Show {filteredJobs.length} Jobs
              </button>
            </div>
          </div>
        </div>
      )}

      <ApplyModal
        job={selectedJob}
        isOpen={Boolean(selectedJob)}
        onClose={() => setSelectedJob(null)}
        onApplied={(created) => {
          if (created?.jobId) {
            setAppliedJobIds((prev) => new Set([...prev, Number(created.jobId)]));
          }
        }}
      />
    </div>
  );
}
