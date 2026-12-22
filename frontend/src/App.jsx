import React, { Suspense, lazy } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import { AuthProvider } from "./context/AuthContext";
import HomePage from "./pages/HomePage";

const ContestsPage = lazy(() => import("./pages/ContestsPage"));
const ContestDetailPage = lazy(() => import("./pages/ContestDetailPage"));
const RegisterPage = lazy(() => import("./pages/RegisterPage"));
const TrackPage = lazy(() => import("./pages/TrackPage"));
const SchedulePage = lazy(() => import("./pages/SchedulePage"));
const AntiquityPage = lazy(() => import("./pages/AntiquityPage"));
const ClubPartnerPage = lazy(() => import("./pages/ClubPartnerPage"));
const SupportPage = lazy(() => import("./pages/SupportPage"));
const DataProtectionPage = lazy(() => import("./pages/DataProtectionPage"));
const LoginPage = lazy(() => import("./pages/LoginPage"));
const PortalPage = lazy(() => import("./pages/PortalPage"));
const ExamPage = lazy(() => import("./pages/ExamPage"));

const ManageLayout = lazy(() => import("./components/ManageLayout"));
const ManageDashboard = lazy(() => import("./pages/manage/ManageDashboard"));
const ManageRegistrations = lazy(() => import("./pages/manage/ManageRegistrations"));
const ManageRegistrationDetail = lazy(() => import("./pages/manage/ManageRegistrationDetail"));
const ManageContests = lazy(() => import("./pages/manage/ManageContests"));
const ManageContestEdit = lazy(() => import("./pages/manage/ManageContestEdit"));
const ManageContestExam = lazy(() => import("./pages/manage/ManageContestExam"));
const ManageUpdates = lazy(() => import("./pages/manage/ManageUpdates"));
const ManageSponsors = lazy(() => import("./pages/manage/ManageSponsors"));
const ManageSponsorForm = lazy(() => import("./pages/manage/ManageSponsorForm"));
const ManageSponsorSectionForm = lazy(() => import("./pages/manage/ManageSponsorSectionForm"));
const ManageGuests = lazy(() => import("./pages/manage/ManageGuests"));
const ManageGuestForm = lazy(() => import("./pages/manage/ManageGuestForm"));
const ManageGuestSectionForm = lazy(() => import("./pages/manage/ManageGuestSectionForm"));
const ManageClubPartners = lazy(() => import("./pages/manage/ManageClubPartners"));
const ManagePaymentInfos = lazy(() => import("./pages/manage/ManagePaymentInfos"));
const ManagePaymentInfoForm = lazy(() => import("./pages/manage/ManagePaymentInfoForm"));
const ManageSupportInfos = lazy(() => import("./pages/manage/ManageSupportInfos"));
const ManageSupportInfoForm = lazy(() => import("./pages/manage/ManageSupportInfoForm"));
const ManageAntiquities = lazy(() => import("./pages/manage/ManageAntiquities"));
const ManageAntiquityForm = lazy(() => import("./pages/manage/ManageAntiquityForm"));
const ManageSiteSettings = lazy(() => import("./pages/manage/ManageSiteSettings"));

function PageFallback() {
  return (
    <section className="section-pad bg-poster">
      <div className="container">
        <p className="t-label">Loading...</p>
      </div>
    </section>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Layout>
        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/contests/" element={<ContestsPage />} />
            <Route path="/contests/:slug/" element={<ContestDetailPage />} />
            <Route path="/register/" element={<RegisterPage />} />
            <Route path="/track/" element={<TrackPage />} />
            <Route path="/schedule/" element={<SchedulePage />} />
            <Route path="/antiquity/" element={<AntiquityPage />} />
            <Route path="/club-partner/" element={<ClubPartnerPage />} />
            <Route path="/support/" element={<SupportPage />} />
            <Route path="/data-protection/" element={<DataProtectionPage />} />
            <Route path="/login/" element={<LoginPage />} />
            <Route path="/portal/" element={<PortalPage />} />
            <Route path="/portal/exam/:contestId/" element={<ExamPage />} />

            <Route
              path="/fest-manage/*"
              element={
                <ManageLayout>
                  <Routes>
                    <Route index element={<ManageDashboard />} />
                    <Route path="registrations" element={<ManageRegistrations />} />
                    <Route path="registrations/:regId" element={<ManageRegistrationDetail />} />
                    <Route path="contests" element={<ManageContests />} />
                    <Route path="contests/new" element={<ManageContestEdit isNew />} />
                    <Route path="contests/:contestId/edit" element={<ManageContestEdit />} />
                    <Route path="contests/:contestId/manage" element={<ManageContestExam />} />
                    <Route path="updates" element={<ManageUpdates />} />
                    <Route path="sponsors" element={<ManageSponsors />} />
                    <Route path="sponsors/new" element={<ManageSponsorForm />} />
                    <Route path="sponsors/:spId/edit" element={<ManageSponsorForm />} />
                    <Route path="sponsors/section/new" element={<ManageSponsorSectionForm />} />
                    <Route path="sponsors/section/:secId/edit" element={<ManageSponsorSectionForm />} />
                    <Route path="guests" element={<ManageGuests />} />
                    <Route path="guests/new" element={<ManageGuestForm />} />
                    <Route path="guests/:guestId/edit" element={<ManageGuestForm />} />
                    <Route path="guests/section/:secId/edit" element={<ManageGuestSectionForm />} />
                    <Route path="club-partners" element={<ManageClubPartners />} />
                    <Route path="payment-infos" element={<ManagePaymentInfos />} />
                    <Route path="payment-infos/new" element={<ManagePaymentInfoForm />} />
                    <Route path="payment-infos/:piId/edit" element={<ManagePaymentInfoForm />} />
                    <Route path="support-infos" element={<ManageSupportInfos />} />
                    <Route path="support-infos/new" element={<ManageSupportInfoForm />} />
                    <Route path="support-infos/:siId/edit" element={<ManageSupportInfoForm />} />
                    <Route path="antiquities" element={<ManageAntiquities />} />
                    <Route path="antiquities/new" element={<ManageAntiquityForm />} />
                    <Route path="antiquities/:antId/edit" element={<ManageAntiquityForm />} />
                    <Route path="settings" element={<ManageSiteSettings />} />
                    <Route path="*" element={<Navigate to="/fest-manage/" replace />} />
                  </Routes>
                </ManageLayout>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </Layout>
    </AuthProvider>
  );
}
