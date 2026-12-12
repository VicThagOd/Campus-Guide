import React, { Suspense, lazy } from "react";
import { createBrowserRouter, useRouteError } from "react-router-dom";
import { Landing } from "./components/Landing";
import { Login } from "./components/Login";
import { ProtectedRoute } from "../components/ProtectedRoute";

function lazyWithRetry<T extends React.ComponentType<any>>(
  factory: () => Promise<{ default: T }>
) {
  return lazy(async () => {
    try {
      const mod = await factory();
      try {
        sessionStorage.removeItem("cg_chunk_reload");
      } catch {}
      return mod;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const isChunkError =
        msg.includes("Failed to fetch dynamically imported module") ||
        msg.includes("Importing a module script failed") ||
        msg.includes("Loading chunk");
      if (isChunkError) {
        let alreadyReloaded = false;
        try {
          alreadyReloaded = sessionStorage.getItem("cg_chunk_reload") === "1";
          if (!alreadyReloaded) sessionStorage.setItem("cg_chunk_reload", "1");
        } catch {}
        if (!alreadyReloaded) {
          window.location.reload();
          return new Promise<never>(() => {});
        }
      }
      throw err;
    }
  });
}

function RouteErrorFallback() {
  const error = useRouteError();
  const isChunkError =
    error instanceof Error &&
    (error.message.includes("Failed to fetch dynamically imported module") ||
      error.message.includes("Importing a module script failed"));

  return (
    <div className="min-h-screen bg-white flex items-center justify-center px-4">
      <div className="max-w-sm w-full rounded-xl border border-[#BFC3C6] bg-white p-6 text-center space-y-4">
        <h1 className="text-lg font-bold text-[#111827]">
          {isChunkError ? "New update available" : "Something went wrong"}
        </h1>
        <p className="text-sm text-[#6B7280]">
          {isChunkError
            ? "Campus Guide was just updated. Refresh to load the latest version."
            : "Please refresh the page to continue."}
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="w-full rounded-lg bg-[#2F4EA2] hover:bg-blue-800 px-4 py-2.5 text-sm font-semibold text-white transition-colors cursor-pointer"
        >
          Refresh Page
        </button>
      </div>
    </div>
  );
}

const Dashboard = lazyWithRetry(() => import("./components/Dashboard").then((m) => ({ default: m.Dashboard })));
const PostUtmeHub = lazyWithRetry(() => import("./components/PostUtmeHub").then((m) => ({ default: m.PostUtmeHub })));
const AspirantServices = lazyWithRetry(() => import("./components/AspirantServices").then((m) => ({ default: m.AspirantServices })));
const Accommodation = lazyWithRetry(() => import("./components/Accommodation").then((m) => ({ default: m.Accommodation })));
const AccommodationDetail = lazyWithRetry(() => import("./components/AccommodationDetail").then((m) => ({ default: m.AccommodationDetail })));
const Events = lazyWithRetry(() => import("./components/Events").then((m) => ({ default: m.Events })));
const About = lazyWithRetry(() => import("./components/About").then((m) => ({ default: m.About })));
const Privacy = lazyWithRetry(() => import("./components/Privacy").then((m) => ({ default: m.Privacy })));
const Terms = lazyWithRetry(() => import("./components/Terms").then((m) => ({ default: m.Terms })));
const TestInterface = lazyWithRetry(() => import("./components/TestInterface").then((m) => ({ default: m.TestInterface })));
const Results = lazyWithRetry(() => import("./components/Results").then((m) => ({ default: m.Results })));
const Contact = lazyWithRetry(() => import("./components/Contact").then((m) => ({ default: m.Contact })));
const TestWarning = lazyWithRetry(() => import("./components/TestWarning").then((m) => ({ default: m.TestWarning })));
const ExamReview = lazyWithRetry(() => import("./components/ExamReview").then((m) => ({ default: m.ExamReview })));
const PaymentConfirmation = lazyWithRetry(() => import("./components/PaymentConfirmation").then((m) => ({ default: m.PaymentConfirmation })));
const Updates = lazyWithRetry(() => import("./components/Updates").then((m) => ({ default: m.Updates })));
const ImportantDates = lazyWithRetry(() => import("./components/ImportantDates").then((m) => ({ default: m.ImportantDates })));
const FreshersHub = lazyWithRetry(() => import("./components/FreshersHub").then((m) => ({ default: m.FreshersHub })));
const AskCampusGuide = lazyWithRetry(() => import("./components/AskCampusGuide").then((m) => ({ default: m.AskCampusGuide })));
const NotFound = lazyWithRetry(() => import("./components/NotFound").then((m) => ({ default: m.NotFound })));
const OrganizerDashboard = lazyWithRetry(() => import("./components/OrganizerDashboard").then((m) => ({ default: m.OrganizerDashboard })));
const ResetPassword = lazyWithRetry(() => import("./components/ResetPassword").then((m) => ({ default: m.ResetPassword })));
const JambLobby = lazyWithRetry(() => import("./components/jamb/JambLobby").then((m) => ({ default: m.JambLobby })));
const JambExam = lazyWithRetry(() => import("./components/jamb/JambExam").then((m) => ({ default: m.JambExam })));
const JambResults = lazyWithRetry(() => import("./components/jamb/JambResults").then((m) => ({ default: m.JambResults })));
const JambReview = lazyWithRetry(() => import("./components/jamb/JambReview").then((m) => ({ default: m.JambReview })));
const JambScoreShare = lazyWithRetry(() => import("./components/jamb/JambScoreShare").then((m) => ({ default: m.JambScoreShare })));

function LazyPage({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      {children}
    </Suspense>
  );
}

const errorElement = <RouteErrorFallback />;

export const router = createBrowserRouter([
  { path: "/", element: <Landing />, errorElement },
  { path: "/login", element: <Login />, errorElement },
  { path: "/reset-password", element: <LazyPage><ResetPassword /></LazyPage>, errorElement },
  { path: "/dashboard", element: <ProtectedRoute><LazyPage><Dashboard /></LazyPage></ProtectedRoute>, errorElement },
  { path: "/post-utme", element: <ProtectedRoute><LazyPage><PostUtmeHub /></LazyPage></ProtectedRoute>, errorElement },
  { path: "/aspirant-services", element: <ProtectedRoute><LazyPage><AspirantServices /></LazyPage></ProtectedRoute>, errorElement },
  { path: "/accommodation", element: <ProtectedRoute><LazyPage><Accommodation /></LazyPage></ProtectedRoute>, errorElement },
  { path: "/accommodation/:id", element: <ProtectedRoute><LazyPage><AccommodationDetail /></LazyPage></ProtectedRoute>, errorElement },
  { path: "/events", element: <ProtectedRoute><LazyPage><Events /></LazyPage></ProtectedRoute>, errorElement },
  { path: "/organizers", element: <LazyPage><OrganizerDashboard /></LazyPage>, errorElement },
  { path: "/admin", element: <LazyPage><OrganizerDashboard /></LazyPage>, errorElement },
  { path: "/updates", element: <ProtectedRoute><LazyPage><Updates /></LazyPage></ProtectedRoute>, errorElement },
  { path: "/dates", element: <ProtectedRoute><LazyPage><ImportantDates /></LazyPage></ProtectedRoute>, errorElement },
  { path: "/freshers", element: <ProtectedRoute><LazyPage><FreshersHub /></LazyPage></ProtectedRoute>, errorElement },
  { path: "/ask", element: <ProtectedRoute><LazyPage><AskCampusGuide /></LazyPage></ProtectedRoute>, errorElement },
  { path: "/about", element: <LazyPage><About /></LazyPage>, errorElement },
  { path: "/privacy", element: <LazyPage><Privacy /></LazyPage>, errorElement },
  { path: "/terms", element: <LazyPage><Terms /></LazyPage>, errorElement },
  { path: "/payment/confirm", element: <LazyPage><PaymentConfirmation /></LazyPage>, errorElement },
  { path: "/contact", element: <LazyPage><Contact /></LazyPage>, errorElement },
  { path: "/test-warning", element: <LazyPage><TestWarning /></LazyPage>, errorElement },
  { path: "/test", element: <LazyPage><TestInterface /></LazyPage>, errorElement },
  { path: "/results", element: <LazyPage><Results /></LazyPage>, errorElement },
  { path: "/review/:resultId", element: <LazyPage><ExamReview /></LazyPage>, errorElement },
  { path: "/jamb", element: <ProtectedRoute><LazyPage><JambLobby /></LazyPage></ProtectedRoute>, errorElement },
  { path: "/jamb/exam", element: <ProtectedRoute><LazyPage><JambExam /></LazyPage></ProtectedRoute>, errorElement },
  { path: "/jamb/results", element: <ProtectedRoute><LazyPage><JambResults /></LazyPage></ProtectedRoute>, errorElement },
  { path: "/jamb/review", element: <ProtectedRoute><LazyPage><JambReview /></LazyPage></ProtectedRoute>, errorElement },
  { path: "/jamb/review/:examId", element: <ProtectedRoute><LazyPage><JambReview /></LazyPage></ProtectedRoute>, errorElement },
  { path: "/jamb/share", element: <LazyPage><JambScoreShare /></LazyPage>, errorElement },
  { path: "*", element: <LazyPage><NotFound /></LazyPage>, errorElement },
]);
