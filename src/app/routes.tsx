import React, { Suspense, lazy } from "react";
import { createBrowserRouter } from "react-router-dom";
import { Landing } from "./components/Landing";
import { Login } from "./components/Login";
import { ProtectedRoute } from "../components/ProtectedRoute";

const Dashboard = lazy(() => import("./components/Dashboard").then((m) => ({ default: m.Dashboard })));
const PostUtmeHub = lazy(() => import("./components/PostUtmeHub").then((m) => ({ default: m.PostUtmeHub })));
const AspirantServices = lazy(() => import("./components/AspirantServices").then((m) => ({ default: m.AspirantServices })));
const Accommodation = lazy(() => import("./components/Accommodation").then((m) => ({ default: m.Accommodation })));
const AccommodationDetail = lazy(() => import("./components/AccommodationDetail").then((m) => ({ default: m.AccommodationDetail })));
const Events = lazy(() => import("./components/Events").then((m) => ({ default: m.Events })));
const About = lazy(() => import("./components/About").then((m) => ({ default: m.About })));
const Privacy = lazy(() => import("./components/Privacy").then((m) => ({ default: m.Privacy })));
const Terms = lazy(() => import("./components/Terms").then((m) => ({ default: m.Terms })));
const TestInterface = lazy(() => import("./components/TestInterface").then((m) => ({ default: m.TestInterface })));
const Results = lazy(() => import("./components/Results").then((m) => ({ default: m.Results })));
const Contact = lazy(() => import("./components/Contact").then((m) => ({ default: m.Contact })));
const TestWarning = lazy(() => import("./components/TestWarning").then((m) => ({ default: m.TestWarning })));
const ExamReview = lazy(() => import("./components/ExamReview").then((m) => ({ default: m.ExamReview })));
const PaymentConfirmation = lazy(() => import("./components/PaymentConfirmation").then((m) => ({ default: m.PaymentConfirmation })));
const Updates = lazy(() => import("./components/Updates").then((m) => ({ default: m.Updates })));
const ImportantDates = lazy(() => import("./components/ImportantDates").then((m) => ({ default: m.ImportantDates })));
const FreshersHub = lazy(() => import("./components/FreshersHub").then((m) => ({ default: m.FreshersHub })));
const AskCampusGuide = lazy(() => import("./components/AskCampusGuide").then((m) => ({ default: m.AskCampusGuide })));
const NotFound = lazy(() => import("./components/NotFound").then((m) => ({ default: m.NotFound })));
const OrganizerDashboard = lazy(() => import("./components/OrganizerDashboard").then((m) => ({ default: m.OrganizerDashboard })));
const ResetPassword = lazy(() => import("./components/ResetPassword").then((m) => ({ default: m.ResetPassword })));
const JambLobby = lazy(() => import("./components/jamb/JambLobby").then((m) => ({ default: m.JambLobby })));
const JambExam = lazy(() => import("./components/jamb/JambExam").then((m) => ({ default: m.JambExam })));
const JambResults = lazy(() => import("./components/jamb/JambResults").then((m) => ({ default: m.JambResults })));
const JambReview = lazy(() => import("./components/jamb/JambReview").then((m) => ({ default: m.JambReview })));
const JambScoreShare = lazy(() => import("./components/jamb/JambScoreShare").then((m) => ({ default: m.JambScoreShare })));

function LazyPage({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      {children}
    </Suspense>
  );
}

export const router = createBrowserRouter([
  { path: "/", element: <Landing /> },
  { path: "/login", element: <Login /> },
  { path: "/reset-password", element: <LazyPage><ResetPassword /></LazyPage> },
  { path: "/dashboard", element: <ProtectedRoute><LazyPage><Dashboard /></LazyPage></ProtectedRoute> },
  { path: "/post-utme", element: <ProtectedRoute><LazyPage><PostUtmeHub /></LazyPage></ProtectedRoute> },
  { path: "/aspirant-services", element: <ProtectedRoute><LazyPage><AspirantServices /></LazyPage></ProtectedRoute> },
  { path: "/accommodation", element: <ProtectedRoute><LazyPage><Accommodation /></LazyPage></ProtectedRoute> },
  { path: "/accommodation/:id", element: <ProtectedRoute><LazyPage><AccommodationDetail /></LazyPage></ProtectedRoute> },
  { path: "/events", element: <ProtectedRoute><LazyPage><Events /></LazyPage></ProtectedRoute> },
  { path: "/organizers", element: <LazyPage><OrganizerDashboard /></LazyPage> },
  { path: "/admin", element: <LazyPage><OrganizerDashboard /></LazyPage> },
  { path: "/updates", element: <ProtectedRoute><LazyPage><Updates /></LazyPage></ProtectedRoute> },
  { path: "/dates", element: <ProtectedRoute><LazyPage><ImportantDates /></LazyPage></ProtectedRoute> },
  { path: "/freshers", element: <ProtectedRoute><LazyPage><FreshersHub /></LazyPage></ProtectedRoute> },
  { path: "/ask", element: <ProtectedRoute><LazyPage><AskCampusGuide /></LazyPage></ProtectedRoute> },
  { path: "/about", element: <LazyPage><About /></LazyPage> },
  { path: "/privacy", element: <LazyPage><Privacy /></LazyPage> },
  { path: "/terms", element: <LazyPage><Terms /></LazyPage> },
  { path: "/payment/confirm", element: <LazyPage><PaymentConfirmation /></LazyPage> },
  { path: "/contact", element: <LazyPage><Contact /></LazyPage> },
  { path: "/test-warning", element: <LazyPage><TestWarning /></LazyPage> },
  { path: "/test", element: <LazyPage><TestInterface /></LazyPage> },
  { path: "/results", element: <LazyPage><Results /></LazyPage> },
  { path: "/review/:resultId", element: <LazyPage><ExamReview /></LazyPage> },
  { path: "/jamb", element: <ProtectedRoute><LazyPage><JambLobby /></LazyPage></ProtectedRoute> },
  { path: "/jamb/exam", element: <ProtectedRoute><LazyPage><JambExam /></LazyPage></ProtectedRoute> },
  { path: "/jamb/results", element: <ProtectedRoute><LazyPage><JambResults /></LazyPage></ProtectedRoute> },
  { path: "/jamb/review", element: <ProtectedRoute><LazyPage><JambReview /></LazyPage></ProtectedRoute> },
  { path: "/jamb/review/:examId", element: <ProtectedRoute><LazyPage><JambReview /></LazyPage></ProtectedRoute> },
  { path: "/jamb/share", element: <LazyPage><JambScoreShare /></LazyPage> },
  { path: "*", element: <LazyPage><NotFound /></LazyPage> },
]);
