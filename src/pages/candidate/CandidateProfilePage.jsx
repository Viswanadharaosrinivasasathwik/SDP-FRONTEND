import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  FileText,
  GraduationCap,
  Link2,
  Plus,
  Save,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';
import { profileService } from '../../api/profileService';
import { extractApiError } from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  computeProfileCompletion,
  getProfileMeta,
  parseSkillTags,
  saveProfileMeta,
} from '../../utils/profileHelpers';

export default function CandidateProfilePage() {
  const { user, updateLocalUserProfile } = useAuth();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [profileId, setProfileId] = useState(user?.userId || null);
  const [form, setForm] = useState({
    fullName: '',
    email: user?.email || '',
    contact: '',
    location: '',
    headline: '',
    experience: '',
    education: '',
    resumeUrl: '',
    linkedinUrl: '',
    portfolioUrl: '',
    resumeFileName: '',
  });
  const [skillInput, setSkillInput] = useState('');
  const [skillTags, setSkillTags] = useState([]);
  const [workExperiences, setWorkExperiences] = useState([]);
  const [educationHistory, setEducationHistory] = useState([]);

  useEffect(() => {
    let active = true;
    async function loadProfile() {
      setLoading(true);
      setError('');
      try {
        const all = await profileService.getAllProfiles();
        const found = all.find(
          (p) => p.email?.toLowerCase() === user?.email?.toLowerCase()
        );
        if (!active) return;

        const meta = getProfileMeta(user?.email);
        const source = found || user?.profile || {};
        setProfileId(found?.id || user?.userId || null);
        setForm({
          fullName: source.fullName || user?.fullName || '',
          email: source.email || user?.email || '',
          contact: source.contact || '',
          location: source.location || '',
          headline: meta.headline || '',
          experience: source.experience || '',
          education: source.education || '',
          resumeUrl: source.resumeUrl || '',
          linkedinUrl: meta.linkedinUrl || '',
          portfolioUrl: meta.portfolioUrl || '',
          resumeFileName: meta.resumeFileName || '',
        });
        setSkillTags(parseSkillTags(source.skills));
        setWorkExperiences(
          Array.isArray(meta.workExperiences) && meta.workExperiences.length > 0
            ? meta.workExperiences
            : source.experience
            ? [{ role: source.experience, company: '', duration: '', summary: '' }]
            : []
        );
        setEducationHistory(
          Array.isArray(meta.educationHistory) && meta.educationHistory.length > 0
            ? meta.educationHistory
            : source.education
            ? [{ degree: source.education, institution: '', year: '' }]
            : []
        );
      } catch (err) {
        if (active) {
          setError(extractApiError(err, 'Unable to load your profile from Profile Service.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProfile();
    return () => {
      active = false;
    };
  }, [user?.email, user?.fullName, user?.userId]);

  const addSkillTag = () => {
    const cleaned = skillInput.trim();
    if (!cleaned) return;
    const parts = cleaned
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    setSkillTags((prev) => Array.from(new Set([...prev, ...parts])));
    setSkillInput('');
  };

  const removeSkillTag = (tag) => {
    setSkillTags((prev) => prev.filter((t) => t !== tag));
  };

  const handleResumeUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setForm((prev) => ({
      ...prev,
      resumeFileName: file.name,
      resumeUrl:
        prev.resumeUrl ||
        `https://careerlink.local/resumes/${encodeURIComponent(file.name)}`,
    }));
    toast.info(`Selected "${file.name}". Save profile to persist changes.`);
  };

  const addWorkItem = () => {
    setWorkExperiences((prev) => [
      ...prev,
      { role: '', company: '', duration: '', summary: '' },
    ]);
  };

  const updateWorkItem = (idx, field, value) => {
    setWorkExperiences((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [field]: value } : item))
    );
  };

  const removeWorkItem = (idx) => {
    setWorkExperiences((prev) => prev.filter((_, i) => i !== idx));
  };

  const addEduItem = () => {
    setEducationHistory((prev) => [
      ...prev,
      { degree: '', institution: '', year: '' },
    ]);
  };

  const updateEduItem = (idx, field, value) => {
    setEducationHistory((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [field]: value } : item))
    );
  };

  const removeEduItem = (idx) => {
    setEducationHistory((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.fullName.trim() || !form.contact.trim() || !form.location.trim()) {
      setError('Full name, phone contact, and location are required.');
      return;
    }
    if (skillTags.length === 0) {
      setError('Please add at least one skill tag.');
      return;
    }

    const derivedExperience =
      form.experience.trim() ||
      workExperiences
        .filter((w) => w.role.trim())
        .map((w) => (w.company ? `${w.role} @ ${w.company}` : w.role))
        .join('; ') ||
      'Professional Experience';

    const derivedEducation =
      form.education.trim() ||
      educationHistory
        .filter((ed) => ed.degree.trim())
        .map((ed) => (ed.institution ? `${ed.degree}, ${ed.institution}` : ed.degree))
        .join('; ') ||
      'Higher Education';

    const skillsStr = skillTags.join(', ');

    setSaving(true);
    try {
      const payload = {
        id: profileId,
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        contact: form.contact.trim(),
        location: form.location.trim(),
        skills: skillsStr,
        education: derivedEducation,
        experience: derivedExperience,
        resumeUrl: form.resumeUrl.trim(),
      };

      let saved;
      if (profileId) {
        saved = await profileService.updateProfile(payload);
      } else {
        saved = await profileService.createProfile({
          ...payload,
          password: 'ChangeMe123!',
          role: 'JOB_SEEKER',
        });
        setProfileId(saved.id);
      }

      const meta = {
        headline: form.headline.trim(),
        linkedinUrl: form.linkedinUrl.trim(),
        portfolioUrl: form.portfolioUrl.trim(),
        resumeFileName: form.resumeFileName,
        workExperiences,
        educationHistory,
      };
      saveProfileMeta(form.email.trim(), meta);
      updateLocalUserProfile({ ...saved, ...meta });

      toast.success('Your candidate profile has been updated.', 'Profile Saved');
    } catch (err) {
      const msg = extractApiError(err, 'Failed to save profile.');
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const completion = computeProfileCompletion(
    { ...form, skills: skillTags.join(', ') },
    form
  );

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div className="space-y-4 animate-pulse">
          <div className="h-24 rounded-2xl bg-white border border-slate-200" />
          <div className="h-64 rounded-2xl bg-white border border-slate-200" />
          <div className="h-48 rounded-2xl bg-white border border-slate-200" />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header + Completion Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              Profile Management
            </p>
            <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
              Candidate Profile & Resume
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Keep your skills and resume up to date for faster application reviews.
            </p>
          </div>
          <div className="min-w-[180px] rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-slate-600">Completion</span>
              <span className="text-indigo-600">{completion}%</span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all"
                style={{ width: `${completion}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="mt-6 space-y-6">
        {/* Personal Details */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
            <User className="h-5 w-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">
              Personal Details & Headline
            </h2>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Full Name *
              </label>
              <input
                type="text"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Email Address
              </label>
              <input
                type="email"
                value={form.email}
                readOnly
                className="mt-1.5 w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Phone Contact *
              </label>
              <input
                type="tel"
                value={form.contact}
                onChange={(e) => setForm({ ...form, contact: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Location *
              </label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="City, Country or Remote"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">
                Professional Headline
              </label>
              <input
                type="text"
                value={form.headline}
                onChange={(e) => setForm({ ...form, headline: e.target.value })}
                placeholder="e.g. Senior Java & React Microservices Architect"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>
        </section>

        {/* Dynamic Skill Tags */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="text-base font-bold text-slate-900">Skills & Tech Stack *</h2>
            <span className="text-xs text-slate-500">{skillTags.length} tags</span>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {skillTags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700"
              >
                {tag}
                <button
                  type="button"
                  onClick={() => removeSkillTag(tag)}
                  className="rounded-full p-0.5 hover:bg-indigo-200/70"
                  aria-label={`Remove ${tag}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>

          <div className="mt-4 flex gap-2">
            <input
              type="text"
              value={skillInput}
              onChange={(e) => setSkillInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addSkillTag();
                }
              }}
              placeholder="Add skill (e.g. Spring Boot, Kubernetes) and press Enter"
              className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <button
              type="button"
              onClick={addSkillTag}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Plus className="h-4 w-4" />
              Add
            </button>
          </div>
        </section>

        {/* Work Experience */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              <Briefcase className="h-5 w-5 text-indigo-600" />
              <h2 className="text-base font-bold text-slate-900">Work Experience</h2>
            </div>
            <button
              type="button"
              onClick={addWorkItem}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Role
            </button>
          </div>

          <div className="mt-4">
            <label className="block text-xs font-semibold text-slate-700">
              Experience Summary *
            </label>
            <input
              type="text"
              value={form.experience}
              onChange={(e) => setForm({ ...form, experience: e.target.value })}
              placeholder="e.g. 5+ years in Enterprise Full-Stack Development"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          {workExperiences.length > 0 && (
            <div className="mt-4 space-y-4">
              {workExperiences.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold text-slate-600">
                      Position #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeWorkItem(idx)}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <input
                      type="text"
                      value={item.role}
                      onChange={(e) => updateWorkItem(idx, 'role', e.target.value)}
                      placeholder="Job Title"
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                    />
                    <input
                      type="text"
                      value={item.company}
                      onChange={(e) => updateWorkItem(idx, 'company', e.target.value)}
                      placeholder="Company"
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                    />
                    <input
                      type="text"
                      value={item.duration}
                      onChange={(e) => updateWorkItem(idx, 'duration', e.target.value)}
                      placeholder="2022 – Present"
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={item.summary}
                    onChange={(e) => updateWorkItem(idx, 'summary', e.target.value)}
                    placeholder="Key impact and achievements..."
                    className="mt-2.5 w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs"
                  />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Education */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              <GraduationCap className="h-5 w-5 text-indigo-600" />
              <h2 className="text-base font-bold text-slate-900">Education</h2>
            </div>
            <button
              type="button"
              onClick={addEduItem}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Degree
            </button>
          </div>

          <div className="mt-4">
            <label className="block text-xs font-semibold text-slate-700">
              Primary Education *
            </label>
            <input
              type="text"
              value={form.education}
              onChange={(e) => setForm({ ...form, education: e.target.value })}
              placeholder="e.g. B.Tech in Computer Science & Engineering"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          {educationHistory.length > 0 && (
            <div className="mt-4 space-y-3">
              {educationHistory.map((item, idx) => (
                <div
                  key={idx}
                  className="flex flex-col gap-2.5 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 sm:flex-row sm:items-center"
                >
                  <input
                    type="text"
                    value={item.degree}
                    onChange={(e) => updateEduItem(idx, 'degree', e.target.value)}
                    placeholder="Degree / Certification"
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={item.institution}
                    onChange={(e) => updateEduItem(idx, 'institution', e.target.value)}
                    placeholder="University / Institution"
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={item.year}
                    onChange={(e) => updateEduItem(idx, 'year', e.target.value)}
                    placeholder="Year"
                    className="w-full sm:w-24 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => removeEduItem(idx)}
                    className="self-end sm:self-center text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Links & Resume */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
            <Link2 className="h-5 w-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">
              Portfolio, LinkedIn & Resume
            </h2>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                LinkedIn Profile URL
              </label>
              <input
                type="url"
                value={form.linkedinUrl}
                onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })}
                placeholder="https://linkedin.com/in/username"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Portfolio / GitHub URL
              </label>
              <input
                type="url"
                value={form.portfolioUrl}
                onChange={(e) => setForm({ ...form, portfolioUrl: e.target.value })}
                placeholder="https://github.com/username"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">
                Resume Link (Stored in Profile Service)
              </label>
              <div className="mt-1.5 flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <FileText className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="url"
                    value={form.resumeUrl}
                    onChange={(e) => setForm({ ...form, resumeUrl: e.target.value })}
                    placeholder="https://drive.google.com/file/..."
                    className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-4 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
                <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                  <Upload className="h-4 w-4 text-indigo-600" />
                  Upload Resume File
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onChange={handleResumeUpload}
                    className="hidden"
                  />
                </label>
              </div>
              {form.resumeFileName && (
                <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Attached document: {form.resumeFileName}
                </p>
              )}
            </div>
          </div>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 transition-colors"
          >
            {saving ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                Saving Profile...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Save Changes
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
