import React from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import ManageLayout from "./components/ManageLayout";
import { AuthProvider } from "./context/AuthContext";
import AntiquityPage from "./pages/AntiquityPage";
import ClubPartnerPage from "./pages/ClubPartnerPage";
import ContestDetailPage from "./pages/ContestDetailPage";
import ContestsPage from "./pages/ContestsPage";
import DataProtectionPage from "./pages/DataProtectionPage";
import ExamPage from "./pages/ExamPage";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import PortalPage from "./pages/PortalPage";
import RegisterPage from "./pages/RegisterPage";
import SchedulePage from "./pages/SchedulePage";
import SupportPage from "./pages/SupportPage";
import TrackPage from "./pages/TrackPage";
import ManageClubPartners from "./pages/manage/ManageClubPartners";
import ManageContestEdit from "./pages/manage/ManageContestEdit";
import ManageContestExam from "./pages/manage/ManageContestExam";
import ManageContests from "./pages/manage/ManageContests";
import ManageDashboard from "./pages/manage/ManageDashboard";
import ManageGuestForm from "./pages/manage/ManageGuestForm";
import ManageGuests from "./pages/manage/ManageGuests";
import ManageGuestSectionForm from "./pages/manage/ManageGuestSectionForm";
import ManagePaymentInfoForm from "./pages/manage/ManagePaymentInfoForm";
import ManagePaymentInfos from "./pages/manage/ManagePaymentInfos";
import ManageRegistrationDetail from "./pages/manage/ManageRegistrationDetail";
import ManageRegistrations from "./pages/manage/ManageRegistrations";
import ManageSponsorForm from "./pages/manage/ManageSponsorForm";
import ManageSponsors from "./pages/manage/ManageSponsors";
import ManageSponsorSectionForm from "./pages/manage/ManageSponsorSectionForm";
import ManageSupportInfoForm from "./pages/manage/ManageSupportInfoForm";
import ManageSupportInfos from "./pages/manage/ManageSupportInfos";
import ManageUpdates from "./pages/manage/ManageUpdates";

export default function App() {
  return (
    <AuthProvider>
      <Layout>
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
                  <Route path="*" element={<Navigate to="/fest-manage/" replace />} />
                </Routes>
              </ManageLayout>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </AuthProvider>
  );
}
