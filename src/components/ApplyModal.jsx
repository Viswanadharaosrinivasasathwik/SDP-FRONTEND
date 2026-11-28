import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  FileText,
  Mail,
  MapPin,
  Phone,
  Send,
  X,
} from 'lucide-react';
import { applicationService } from '../api/applicationService';
import { profileService } from '../api/profileService';
import { extractApiError } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getProfileMeta, parseSkillTags } from '../utils/profileHelpers';

export default function ApplyModal({ job, isOpen, onClose, onApplied }) {
  const { user, refreshProfile } = useAuth();
  const toast = useToast();

  const [profile, setProfile] = useState(user?.profile || null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [coverNote, setCoverNote] = useState('');
  const [resumeUrlOverride, setResumeUrlOverride] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setCoverNote('');

    let active = true;
    async function loadLatestProfile() {
      if (!user) return;
      setLoadingProfile(true);
      try {
        let fetched = null;
        if (user.userId) {
          fetched = await profileService.getProfileById(user.userId);
        } else {
          const all = await profileService.getAllProfiles();
          fetched = all.find(
            (p) => p.email?.toLowerCase() === user.email?.toLowerCase()
          );
        }
        if (active && fetched) {
          const meta = getProfileMeta(fetched.email);
          const merged = { ...fetched, ...meta };
          setProfile(merged);
          setResumeUrlOverride(merged.resumeUrl || '');
        }
      } catch {
        if (active && user.profile) {
          setProfile(user.profile);
          setResumeUrlOverride(user.profile.resumeUrl || '');
        }
      } finally {
        if (active) setLoadingProfile(false);
      }
    }

    loadLatestProfile();
    return () => {
      active = false;
    };
  }, [isOpen, user]);

  if (!isOpen || !job) return null;

  const skillsList = parseSkillTags(profile?.skills);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const resolvedProfileId = profile?.id || user?.userId;
    if (!resolvedProfileId) {
      setError('Your candidate profile ID could not be resolved. Please complete your profile first.');
      return;
    }

    setSubmitting(true);
    try {
      const effectiveProfile = {
        ...profile,
        resumeUrl: resumeUrlOverride || profile?.resumeUrl || '',
      };

      const created = await applicationService.createApplication({
        jobId: job.id,
        profileId: resolvedProfileId,
        coverNote: coverNote.trim(),
        candidateSnapshot: {
          id: resolvedProfileId,
          fullName: effectiveProfile.fullName || user?.fullName,
          email: effectiveProfile.email || user?.email,
          contact: effectiveProfile.contact || '',
          location: effectiveProfile.location || '',
          skills: effectiveProfile.skills || '',
          education: effectiveProfile.education || '',
          experience: effectiveProfile.experience || '',
          resumeUrl: effectiveProfile.resumeUrl || '',
          headline: effectiveProfile.headline || '',
          linkedinUrl: effectiveProfile.linkedinUrl || '',
          portfolioUrl: effectiveProfile.portfolioUrl || '',
        },
      });

      toast.success(
        `Application submitted for ${job.jobTitle} at ${job.companyName}.`,
        'Application Sent'
      );
      refreshProfile?.();
      onApplied?.(created);
      onClose();
    } catch (err) {
      const msg = extractApiError(err, 'Failed to submit application.');
      setError(msg);
      toast.error(msg, 'Submission Failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
        onClick={onClose}
      />
      <div className="relative z-10 max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-start justify-between border-b border-slate-100 bg-white px-6 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              Submit Application
            </p>
            <h2 className="mt-0.5 text-lg font-bold text-slate-900">
              {job.jobTitle}
            </h2>
            <p className="text-xs text-slate-500">
              {job.companyName} • {job.jobGeo || 'Remote'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          {error && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Pre-filled Candidate Profile Summary */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                Pre-filled Profile Snapshot
              </h3>
              <Link
                to="/candidate/profile"
                onClick={onClose}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                Edit Profile
              </Link>
            </div>

            {loadingProfile ? (
              <div className="mt-3 space-y-2 animate-pulse">
                <div className="h-4 w-40 rounded bg-slate-200" />
                <div className="h-3 w-56 rounded bg-slate-200" />
              </div>
            ) : profile ? (
              <div className="mt-3 space-y-3">
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {profile.fullName}
                  </p>
                  {profile.headline && (
                    <p className="text-xs text-slate-600">{profile.headline}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-2 text-xs text-slate-600 sm:grid-cols-2">
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <Mail className="h-3.5 w-3.5 text-slate-400" />
                    {profile.email}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    {profile.contact || 'Not provided'}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    {profile.location || 'Not provided'}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                    {profile.experience || 'Experience listed in profile'}
                  </span>
                </div>

                {skillsList.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {skillsList.slice(0, 6).map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md border border-indigo-100 bg-white px-2 py-0.5 text-[11px] font-medium text-indigo-700"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <p className="mt-2 text-xs text-amber-700">
                Profile details could not be loaded. Update your profile for stronger matches.
              </p>
            )}
          </div>

          {/* Resume Link */}
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Resume / CV Link
            </label>
            <div className="relative mt-1.5">
              <FileText className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="url"
                value={resumeUrlOverride}
                onChange={(e) => setResumeUrlOverride(e.target.value)}
                placeholder="https://drive.google.com/... or portfolio resume link"
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              {resumeUrlOverride && (
                <a
                  href={resumeUrlOverride}
                  target="_blank"
                  rel="noreferrer"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-indigo-600"
                  title="Preview resume link"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
            </div>
            {profile?.resumeFileName && (
              <p className="mt-1.5 inline-flex items-center gap-1 text-xs text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Attached from profile: {profile.resumeFileName}
              </p>
            )}
          </div>

          {/* Cover Note */}
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Cover Note to Hiring Team{' '}
              <span className="font-normal text-slate-400">(Optional)</span>
            </label>
            <textarea
              rows={4}
              value={coverNote}
              onChange={(e) => setCoverNote(e.target.value)}
              placeholder="Briefly highlight relevant projects, leadership, or why you are excited about this role..."
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 transition-colors"
            >
              {submitting ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  Submitting...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Submit Application
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
