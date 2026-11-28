import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  Plus,
  Save,
  X,
} from 'lucide-react';
import { jobService } from '../../api/jobService';
import { extractApiError } from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { enrichJob, saveJobMeta } from '../../utils/jobHelpers';

const WORK_MODES = ['Full-time', 'Remote', 'Hybrid', 'Contract'];
const LEVELS = ['Entry Level', 'Mid-Level', 'Senior', 'Lead / Principal'];
const INDUSTRIES = [
  'Enterprise Software',
  'AI & Data',
  'Cloud & Security',
  'FinTech & Finance',
  'Design & Product',
  'HealthTech',
  'E-Commerce',
];

export default function RecruiterJobFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    jobTitle: '',
    companyName: user?.companyName || '',
    jobGeo: 'Remote / US',
    workMode: 'Full-time',
    experienceLevel: 'Mid-Level',
    industry: 'Enterprise Software',
    salaryMin: '110',
    salaryMax: '150',
    url: '',
    jobDescription: '',
    recruiterId: String(user?.userId || 1),
  });
  const [skillInput, setSkillInput] = useState('');
  const [skills, setSkills] = useState(['React', 'Java', 'Spring Boot']);

  useEffect(() => {
    if (!isEdit) return;
    let active = true;
    async function loadExisting() {
      setLoading(true);
      try {
        const raw = await jobService.getJobById(id);
        if (!active || !raw) return;
        const job = enrichJob(raw);
        setForm({
          jobTitle: job.jobTitle || '',
          companyName: job.companyName || '',
          jobGeo: job.jobGeo || '',
          workMode: job.workMode || 'Full-time',
          experienceLevel: job.experienceLevel || 'Mid-Level',
          industry: job.industry || 'Enterprise Software',
          salaryMin: String(job.salaryMin || 100),
          salaryMax: String(job.salaryMax || 140),
          url: job.url || '',
          jobDescription: job.plainDescription || job.jobDescription || '',
          recruiterId: String(job.recruiter?.id || user?.userId || 1),
        });
        setSkills(job.skills || []);
      } catch (err) {
        if (active) setError(extractApiError(err, 'Unable to load job posting.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadExisting();
    return () => {
      active = false;
    };
  }, [id, isEdit, user?.userId]);

  const addSkill = () => {
    const cleaned = skillInput.trim();
    if (!cleaned) return;
    const parts = cleaned
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    setSkills((prev) => Array.from(new Set([...prev, ...parts])));
    setSkillInput('');
  };

  const removeSkill = (tag) => {
    setSkills((prev) => prev.filter((s) => s !== tag));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.jobTitle.trim() || !form.companyName.trim() || !form.jobGeo.trim()) {
      setError('Job title, company name, and location are required.');
      return;
    }
    if (!form.jobDescription.trim()) {
      setError('Please provide a clear job description.');
      return;
    }

    setSubmitting(true);
    try {
      let savedJob;
      if (isEdit) {
        savedJob = await jobService.updateJob({
          id: Number(id),
          jobTitle: form.jobTitle.trim(),
          companyName: form.companyName.trim(),
          jobGeo: form.jobGeo.trim(),
          jobDescription: form.jobDescription.trim(),
          jobType: form.workMode,
          jobLevel: form.experienceLevel,
          url: form.url.trim(),
        });
      } else {
        savedJob = await jobService.createJob({
          jobTitle: form.jobTitle.trim(),
          companyName: form.companyName.trim(),
          jobGeo: form.jobGeo.trim(),
          jobDescription: form.jobDescription.trim(),
          jobType: form.workMode,
          jobLevel: form.experienceLevel,
          url: form.url.trim(),
          recruiterId: Number(form.recruiterId) || 1,
        });
      }

      saveJobMeta(savedJob?.id || id, {
        workMode: form.workMode,
        experienceLevel: form.experienceLevel,
        industry: form.industry,
        salaryMin: Number(form.salaryMin) || 90,
        salaryMax: Number(form.salaryMax) || 130,
        skills,
        postedDate: new Date().toISOString(),
      });

      toast.success(
        isEdit
          ? `Updated "${form.jobTitle}".`
          : `Published "${form.jobTitle}" to the CareerLink Job Board.`,
        isEdit ? 'Job Updated' : 'Job Published'
      );
      navigate('/recruiter/dashboard');
    } catch (err) {
      const msg = extractApiError(err, 'Failed to save job posting.');
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <div className="h-96 rounded-2xl border border-slate-200 bg-white animate-pulse" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/recruiter/dashboard"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Recruiter Dashboard
      </Link>

      <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Briefcase className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">
              {isEdit ? 'Edit Job Posting' : 'Create New Job Posting'}
            </h1>
            <p className="text-xs text-slate-500">
              Changes sync directly with Job Service and appear on the public catalog.
            </p>
          </div>
        </div>

        {error && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Job Title *
              </label>
              <input
                type="text"
                value={form.jobTitle}
                onChange={(e) => setForm({ ...form, jobTitle: e.target.value })}
                placeholder="Staff Backend Engineer"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Company Name *
              </label>
              <input
                type="text"
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                placeholder="CareerLink Partner Corp"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Location *
              </label>
              <input
                type="text"
                value={form.jobGeo}
                onChange={(e) => setForm({ ...form, jobGeo: e.target.value })}
                placeholder="New York, NY / Remote"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Work Mode
              </label>
              <select
                value={form.workMode}
                onChange={(e) => setForm({ ...form, workMode: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                {WORK_MODES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Experience Level
              </label>
              <select
                value={form.experienceLevel}
                onChange={(e) =>
                  setForm({ ...form, experienceLevel: e.target.value })
                }
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                {LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Industry
              </label>
              <select
                value={form.industry}
                onChange={(e) => setForm({ ...form, industry: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                {INDUSTRIES.map((ind) => (
                  <option key={ind} value={ind}>
                    {ind}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Min Salary ($k / yr)
              </label>
              <input
                type="number"
                min="20"
                value={form.salaryMin}
                onChange={(e) => setForm({ ...form, salaryMin: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Max Salary ($k / yr)
              </label>
              <input
                type="number"
                min="20"
                value={form.salaryMax}
                onChange={(e) => setForm({ ...form, salaryMax: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          {/* Required Skills */}
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Required Skill Tags
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {skills.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700"
                >
                  {tag}
                  <button
                    type="button"
                    onClick={() => removeSkill(tag)}
                    className="rounded-full hover:bg-indigo-200/60"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="mt-2.5 flex gap-2">
              <input
                type="text"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addSkill();
                  }
                }}
                placeholder="Add skill tag and press Enter"
                className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              <button
                type="button"
                onClick={addSkill}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Plus className="h-4 w-4" />
                Add
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                External Reference URL{' '}
                <span className="font-normal text-slate-400">(Optional)</span>
              </label>
              <input
                type="url"
                value={form.url}
                onChange={(e) => setForm({ ...form, url: e.target.value })}
                placeholder="https://company.com/careers/role"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            {!isEdit && (
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Recruiter ID (Job Service)
                </label>
                <input
                  type="number"
                  min="1"
                  value={form.recruiterId}
                  onChange={(e) =>
                    setForm({ ...form, recruiterId: e.target.value })
                  }
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Job Description *
            </label>
            <textarea
              rows={7}
              value={form.jobDescription}
              onChange={(e) =>
                setForm({ ...form, jobDescription: e.target.value })
              }
              placeholder="Outline key responsibilities, architecture challenges, team structure, and qualifications..."
              className="mt-1.5 w-full rounded-xl border border-slate-300 p-3.5 text-sm leading-relaxed focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-5">
            <Link
              to="/recruiter/dashboard"
              className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  {isEdit ? 'Save Updates' : 'Publish Job'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
