import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractApiError } from '../api/axiosClient';

export default function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [role, setRole] = useState('CANDIDATE');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    contact: '',
    location: '',
    headline: '',
    skills: '',
    education: '',
    experience: '',
    resumeUrl: '',
    companyName: '',
  });

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const validate = () => {
    if (!form.fullName.trim()) return 'Full name is required.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      return 'Please enter a valid email address.';
    }
    if (!form.password || form.password.length < 6) {
      return 'Password must be at least 6 characters.';
    }
    if (!form.contact.trim() || form.contact.trim().length < 7) {
      return 'Please provide a valid contact phone number.';
    }
    if (!form.location.trim()) return 'Location is required.';
    if (role === 'CANDIDATE') {
      if (!form.skills.trim()) return 'Please list at least one core skill.';
      if (!form.education.trim()) return 'Education summary is required.';
      if (!form.experience.trim()) return 'Experience level or summary is required.';
    } else if (!form.companyName.trim()) {
      return 'Company name is required for recruiters.';
    }
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const sessionUser = await register({ ...form, role });
      toast.success(
        `Account created! Welcome to CareerLink Networks.`,
        'Registration Complete'
      );
      navigate(
        sessionUser?.role === 'RECRUITER'
          ? '/recruiter/dashboard'
          : '/candidate/dashboard',
        { replace: true }
      );
    } catch (err) {
      setError(extractApiError(err, 'Registration failed. Email or contact may already be registered.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] grid grid-cols-1 lg:grid-cols-12">
      {/* Left Enterprise Info Panel */}
      <div className="hidden lg:col-span-4 lg:flex flex-col justify-between bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-10 text-white">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-200">
            <BriefcaseBusiness className="h-3.5 w-3.5" />
            CareerLink Onboarding
          </div>
          <h2 className="mt-6 text-3xl font-extrabold leading-tight">
            {role === 'CANDIDATE'
              ? 'Launch your next career move.'
              : 'Build high-performing teams faster.'}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            {role === 'CANDIDATE'
              ? 'Create a verified candidate profile once and apply to enterprise engineering, product, and leadership roles in seconds.'
              : 'Publish curated job postings, manage your applicant pipeline, and review candidate resumes in one place.'}
          </p>

          <ul className="mt-8 space-y-3.5 text-sm text-slate-200">
            {(role === 'CANDIDATE'
              ? [
                  'Instant profile-to-application prefill',
                  'Skill matching against open enterprise roles',
                  'Real-time status alerts from hiring teams',
                ]
              : [
                  'Role-based ATS workspace for hiring teams',
                  'Split-screen applicant & resume review',
                  'One-click Shortlist, Hire, and Review actions',
                ]
            ).map((item, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-slate-400">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-indigo-300 hover:text-white">
            Sign in here
          </Link>
        </p>
      </div>

      {/* Right Registration Form */}
      <div className="flex items-center justify-center px-4 py-10 sm:px-8 lg:col-span-8">
        <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
                Create your account
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Choose your role to customize your CareerLink experience.
              </p>
            </div>
            <Link
              to="/login"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Already registered? Sign in
            </Link>
          </div>

          {/* Role Selector Cards */}
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setRole('CANDIDATE')}
              className={`flex items-start gap-3.5 rounded-2xl border p-4 text-left transition-all ${
                role === 'CANDIDATE'
                  ? 'border-indigo-600 bg-indigo-50/60 ring-2 ring-indigo-600/15'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  role === 'CANDIDATE'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                <UserCheck className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">I am a Job Seeker</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Browse openings, manage profile & track applications.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setRole('RECRUITER')}
              className={`flex items-start gap-3.5 rounded-2xl border p-4 text-left transition-all ${
                role === 'RECRUITER'
                  ? 'border-indigo-600 bg-indigo-50/60 ring-2 ring-indigo-600/15'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  role === 'RECRUITER'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">I am a Recruiter</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Post roles, review resumes & manage hiring pipelines.
                </p>
              </div>
            </button>
          </div>

          {error && (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Full Name *
                </label>
                <input
                  type="text"
                  value={form.fullName}
                  onChange={(e) => updateField('fullName', e.target.value)}
                  placeholder="Alex Rivera"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Email Address *
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  placeholder="alex@company.com"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Password *
                </label>
                <div className="relative mt-1.5">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={form.password}
                    onChange={(e) => updateField('password', e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 pr-10 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Phone Contact *
                </label>
                <input
                  type="tel"
                  value={form.contact}
                  onChange={(e) => updateField('contact', e.target.value)}
                  placeholder="+1 555 019 2834"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Location *
                </label>
                <input
                  type="text"
                  value={form.location}
                  onChange={(e) => updateField('location', e.target.value)}
                  placeholder="San Francisco, CA or Remote"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              {role === 'RECRUITER' ? (
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Company Name *
                  </label>
                  <input
                    type="text"
                    value={form.companyName}
                    onChange={(e) => updateField('companyName', e.target.value)}
                    placeholder="Acme Cloud Systems"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Professional Headline
                  </label>
                  <input
                    type="text"
                    value={form.headline}
                    onChange={(e) => updateField('headline', e.target.value)}
                    placeholder="Senior Full-Stack Engineer"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              )}
            </div>

            {role === 'CANDIDATE' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Core Skills *{' '}
                    <span className="font-normal text-slate-400">(Comma-separated)</span>
                  </label>
                  <input
                    type="text"
                    value={form.skills}
                    onChange={(e) => updateField('skills', e.target.value)}
                    placeholder="React, Java, Spring Boot, PostgreSQL, Docker"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Education *
                    </label>
                    <input
                      type="text"
                      value={form.education}
                      onChange={(e) => updateField('education', e.target.value)}
                      placeholder="B.S. Computer Science"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Experience *
                    </label>
                    <input
                      type="text"
                      value={form.experience}
                      onChange={(e) => updateField('experience', e.target.value)}
                      placeholder="4+ years in distributed systems"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Resume URL{' '}
                    <span className="font-normal text-slate-400">(Optional)</span>
                  </label>
                  <input
                    type="url"
                    value={form.resumeUrl}
                    onChange={(e) => updateField('resumeUrl', e.target.value)}
                    placeholder="https://drive.google.com/file/..."
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 transition-colors"
            >
              {submitting ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  Creating Account...
                </>
              ) : (
                <>
                  Create {role === 'CANDIDATE' ? 'Candidate' : 'Recruiter'} Account
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
