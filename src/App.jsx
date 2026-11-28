import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';

import LandingPage from './pages/LandingPage';
import JobBoardPage from './pages/JobBoardPage';
import JobDetailsPage from './pages/JobDetailsPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import UnauthorizedPage from './pages/UnauthorizedPage';
import NotFoundPage from './pages/NotFoundPage';

import CandidateDashboardPage from './pages/candidate/CandidateDashboardPage';
import CandidateProfilePage from './pages/candidate/CandidateProfilePage';
import CandidateApplicationsPage from './pages/candidate/CandidateApplicationsPage';

import RecruiterDashboardPage from './pages/recruiter/RecruiterDashboardPage';
import RecruiterJobFormPage from './pages/recruiter/RecruiterJobFormPage';
import RecruiterApplicationsReviewPage from './pages/recruiter/RecruiterApplicationsReviewPage';

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              {/* Public Routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/jobs" element={<JobBoardPage />} />
              <Route path="/jobs/:id" element={<JobDetailsPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              {/* Protected Candidate Routes */}
              <Route element={<ProtectedRoute allowedRoles={['CANDIDATE']} />}>
                <Route path="/candidate/dashboard" element={<CandidateDashboardPage />} />
                <Route path="/candidate/profile" element={<CandidateProfilePage />} />
                <Route
                  path="/candidate/applications"
                  element={<CandidateApplicationsPage />}
                />
              </Route>

              {/* Protected Recruiter Routes */}
              <Route element={<ProtectedRoute allowedRoles={['RECRUITER']} />}>
                <Route path="/recruiter/dashboard" element={<RecruiterDashboardPage />} />
                <Route path="/recruiter/jobs/new" element={<RecruiterJobFormPage />} />
                <Route
                  path="/recruiter/jobs/:id/edit"
                  element={<RecruiterJobFormPage />}
                />
                <Route
                  path="/recruiter/jobs/:jobId/applications"
                  element={<RecruiterApplicationsReviewPage />}
                />
              </Route>

              {/* Utility Routes */}
              <Route path="/unauthorized" element={<UnauthorizedPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
