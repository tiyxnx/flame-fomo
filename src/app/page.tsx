'use client';

import React from 'react';
import { useApp } from '@/context/AppContext';
import { getUserRole } from '@/lib/permissions';
import { Header } from '@/components/Header';
import { FloatingActionButton } from '@/components/FloatingActionButton';
import { HomeView } from '@/components/HomeView';
import { ExploreView } from '@/components/ExploreView';
import { ApplicationsView } from '@/components/ApplicationsView';
import { MyPlanView } from '@/components/MyPlanView';
import { CampusMap } from '@/components/CampusMap';
import { ProfileView } from '@/components/ProfileView';

// Modals
import { AuthModal } from '@/components/AuthModal';
import { OnboardingModal } from '@/components/OnboardingModal';
import { CreateEventModal } from '@/components/CreateEventModal';
import { EventDetailModal } from '@/components/EventDetailModal';
import { ClashModal } from '@/components/ClashModal';
import { ExternalRegModal } from '@/components/ExternalRegModal';
import { InAppReminder } from '@/components/InAppReminder';
import { FloatingPlanWidget } from '@/components/FloatingPlanWidget';
import { EventFeedbackModal } from '@/components/EventFeedbackModal';
import { AccessibilityModal, ReadingRulerOverlay } from '@/components/AccessibilityMenu';

import { LoginGate } from '@/components/LoginGate';

export default function App() {
  const { currentTab, isAuthenticated, isAuthLoading, user } = useApp();

  const isStudent = Boolean(user && getUserRole(user.flame_email) === 'student');
  const needsQuiz = Boolean(isStudent && !user?.quiz_completed);

  return (
    <div className="min-h-screen flex flex-col bg-scrapbook-board text-neutral-100">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-amber-400 focus:text-neutral-950 focus:font-bold focus:rounded-lg"
      >
        Skip to main content
      </a>

      <ReadingRulerOverlay />

      {/* Persistent Top Header */}
      <Header />

      {/* Main Content Area: Enforce Student Login before viewing campus activities */}
      <main id="main-content" className="flex-1 pb-24">
        {isAuthLoading ? (
          <div className="min-h-[75vh] flex flex-col items-center justify-center px-4 py-12 text-center select-none">
            <div className="max-w-md mx-auto space-y-4">
              <div className="w-12 h-12 rounded-full border-3 border-[#ff2d55] border-t-transparent animate-spin mx-auto" />
              <h2 className="font-editorial text-2xl font-bold text-white">Verifying FLAME University access...</h2>
              <p className="text-xs text-neutral-400 font-sans leading-relaxed">
                Checking your institutional session securely. Just a second.
              </p>
            </div>
          </div>
        ) : isAuthenticated ? (
          needsQuiz ? (
            /* Mandatory Onboarding: student must complete setup quiz before viewing the site */
            <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 py-12 text-center select-none">
              <div className="max-w-md mx-auto space-y-4">
                <div className="w-12 h-12 rounded-full border-3 border-[#ff2d55] border-t-transparent animate-spin mx-auto" />
                <h2 className="font-editorial text-2xl font-bold text-white">Setting up your FLAME student experience...</h2>
                <p className="text-xs text-neutral-400 font-sans leading-relaxed">
                  Please complete the 4-step setup quiz to unlock campus events, personalized timetable clash radar, and club applications.
                </p>
              </div>
            </div>
          ) : (
            <>
              {currentTab === 'home' && <HomeView />}
              {currentTab === 'explore' && <ExploreView />}
              {currentTab === 'applications' && <ApplicationsView />}
              {currentTab === 'my-plan' && <MyPlanView />}
              {currentTab === 'campus-map' && <CampusMap />}
              {currentTab === 'profile' && <ProfileView />}
            </>
          )
        ) : (
          <LoginGate />
        )}
      </main>

      {/* Persistent Floating Action Button for Event Creation (Only for Authenticated Users who completed setup) */}
      {isAuthenticated && !needsQuiz && <FloatingActionButton />}

      {/* System Modals */}
      <AuthModal />
      <AccessibilityModal />
      <OnboardingModal isMandatory={needsQuiz} />
      {isAuthenticated && !needsQuiz && (
        <>
          <CreateEventModal />
          <EventDetailModal />
          <EventFeedbackModal />
          <ClashModal />
          <ExternalRegModal />
          <InAppReminder />
          <FloatingPlanWidget />
        </>
      )}

      {/* Editorial Footer */}
      <footer className="border-t border-white/5 bg-[#09080c] py-8 text-neutral-400 text-xs select-none">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <img src="/brand-logo.png" alt="FLAME For You Logo" className="h-7 w-auto object-contain filter drop-shadow-[0_0_8px_rgba(255,45,85,0.4)]" />
            <span className="font-editorial text-sm font-bold text-white">
              FLAME <span className="inline-block bg-gradient-to-r from-[#ff2d55] via-[#ff4d6d] to-[#f59e0b] bg-clip-text text-transparent italic font-serif pr-2">FOR YOU</span>
            </span>
            <span className="text-neutral-600">·</span>
            <span className="font-medium text-neutral-400">Made by Tiyana</span>
          </div>

          <div className="flex items-center gap-4 text-[11px] text-neutral-500 font-mono">
            <span>Pune, Maharashtra</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
