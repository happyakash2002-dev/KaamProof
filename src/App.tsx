import React, { useCallback, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  db,
  getAccessToken,
  googleSignIn,
  initAuth,
  isBootstrapAdminEmail,
  logout,
  testConnection,
} from './lib/firebase';
import { NotificationDoc, UserDoc, UserRole } from './types/kaamproof';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SignedOutLanding } from './components/SignedOutLanding';
import { RoleOnboarding } from './components/RoleOnboarding';
import { AppShell } from './components/AppShell';
import { OfflineIndicator } from './components/PWAInstallButton';
import { ToastMessage, ToastStack } from './components/Toast';
import { CANDIDATE_NAV, CandidatePortal } from './portals/CandidatePortal';
import { EMPLOYER_NAV, EmployerPortal } from './portals/EmployerPortal';
import { TRAINING_NAV, TrainingPartnerPortal } from './portals/TrainingPartnerPortal';
import { EVALUATOR_NAV, EvaluatorPortal } from './portals/EvaluatorPortal';
import { ADMIN_NAV, SuperAdminPortal } from './portals/SuperAdminPortal';

function defaultTabForRole(role: UserRole): string {
  switch (role) {
    case 'candidate': return 'dashboard';
    case 'employer_owner':
    case 'employer_recruiter': return 'dashboard';
    case 'training_partner': return 'overview';
    case 'evaluator': return 'queue';
    case 'super_admin': return 'analytics';
  }
}

export default function App() {
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserDoc | null>(null);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [calendarConnected, setCalendarConnected] = useState(false);

  const [activePortal, setActivePortal] = useState<UserRole>('candidate');
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [notifications, setNotifications] = useState<NotificationDoc[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback((type: ToastMessage['type'], text: string) => {
    setToasts((prev) => [...prev.slice(-3), { id: `${Date.now()}_${Math.random()}`, type, text }]);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const loadUserProfile = useCallback(async (u: User) => {
    const isAdminMail = isBootstrapAdminEmail(u.email);
    const snap = await getDoc(doc(db, 'users', u.uid));
    if (snap.exists()) {
      const profile = snap.data() as UserDoc;
      setUserProfile(profile);
      setNeedsOnboarding(false);
      const role: UserRole = isAdminMail ? 'super_admin' : profile.role;
      setActivePortal(role);
      setActiveTab(defaultTabForRole(role));
    } else if (isAdminMail && u.emailVerified) {
      const adminDoc: UserDoc = {
        uid: u.uid,
        email: u.email || '',
        displayName: u.displayName || 'KaamProof Admin',
        role: 'super_admin',
        status: 'active',
        photoURL: u.photoURL || '',
      };
      await setDoc(doc(db, 'users', u.uid), {
        ...adminDoc,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setUserProfile(adminDoc);
      setNeedsOnboarding(false);
      setActivePortal('super_admin');
      setActiveTab('analytics');
    } else {
      setUserProfile(null);
      setNeedsOnboarding(true);
    }
  }, []);

  useEffect(() => {
    testConnection();
    const unsub = initAuth(
      async (user, token) => {
        setAuthUser(user);
        setCalendarConnected(Boolean(token));
        try {
          await loadUserProfile(user);
        } catch (err) {
          console.error('Failed to load profile:', err);
        } finally {
          setIsCheckingAuth(false);
        }
      },
      () => {
        setAuthUser(null);
        setUserProfile(null);
        setCalendarConnected(false);
        setNeedsOnboarding(false);
        setIsCheckingAuth(false);
      },
    );
    return unsub;
  }, [loadUserProfile]);

  // Live notifications scoped strictly to signed-in user
  useEffect(() => {
    if (!authUser) {
      setNotifications([]);
      return;
    }
    const q = query(
      collection(db, 'notifications'),
      where('recipientId', '==', authUser.uid),
      limit(30),
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NotificationDoc, 'id'>) }));
        items.sort((a, b) => {
          const at = a.createdAt && typeof a.createdAt === 'object' && 'seconds' in a.createdAt ? Number((a.createdAt as { seconds: number }).seconds) : 0;
          const bt = b.createdAt && typeof b.createdAt === 'object' && 'seconds' in b.createdAt ? Number((b.createdAt as { seconds: number }).seconds) : 0;
          return bt - at;
        });
        setNotifications(items.slice(0, 20));
      },
      () => {
        // Ignore transient permission errors silently on empty notifications
      },
    );
    return unsub;
  }, [authUser]);

  const handleSignIn = async () => {
    setIsSigningIn(true);
    setAuthNotice(null);
    try {
      const { user, accessToken } = await googleSignIn();
      setAuthUser(user);
      setCalendarConnected(Boolean(accessToken));
      await loadUserProfile(user);
      if (accessToken) {
        addToast('success', 'Signed in with Google and connected Google Calendar.');
      }
    } catch (err) {
      console.error('Sign-in failed:', err);
      setAuthNotice('Sign-in was cancelled or blocked. Please allow pop-ups and try again.');
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    setAuthUser(null);
    setUserProfile(null);
    setCalendarConnected(false);
    addToast('info', 'Signed out of KaamProof.');
  };

  const handleSwitchPortal = (role: UserRole) => {
    if (!isSuperAdmin) return;
    setActivePortal(role);
    setActiveTab(defaultTabForRole(role));
  };

  const handleMarkNotificationRead = async (id: string) => {
    try {
      await updateDoc(doc(db, 'notifications', id), { read: true });
    } catch {
      // Non-fatal
    }
  };

  const isSuperAdmin = Boolean(
    authUser && (isBootstrapAdminEmail(authUser.email) || userProfile?.role === 'super_admin'),
  );

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-[#F7F9FC] flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-[#142B4A] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium text-[#142B4A]">Loading KaamProof...</p>
        </div>
      </div>
    );
  }

  if (!authUser) {
    return (
      <ErrorBoundary>
        <SignedOutLanding onSignIn={handleSignIn} isSigningIn={isSigningIn} notice={authNotice} />
        <OfflineIndicator />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </ErrorBoundary>
    );
  }

  if (needsOnboarding) {
    return (
      <ErrorBoundary>
        <RoleOnboarding
          user={authUser}
          onComplete={async () => {
            await loadUserProfile(authUser);
            addToast('success', 'Your KaamProof workspace is ready.');
          }}
          onSignOut={handleSignOut}
        />
        <OfflineIndicator />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </ErrorBoundary>
    );
  }

  const navConfig =
    activePortal === 'candidate'
      ? { name: 'Candidate Portal', items: CANDIDATE_NAV }
      : activePortal === 'employer_owner' || activePortal === 'employer_recruiter'
        ? { name: 'Employer Portal', items: EMPLOYER_NAV }
        : activePortal === 'training_partner'
          ? { name: 'Training Partner Portal', items: TRAINING_NAV }
          : activePortal === 'evaluator'
            ? { name: 'Evaluator Portal', items: EVALUATOR_NAV }
            : { name: 'Super Admin Portal', items: ADMIN_NAV };

  return (
    <ErrorBoundary>
      <AppShell
        portalName={navConfig.name}
        activePortal={activePortal}
        isSuperAdmin={isSuperAdmin}
        onSwitchPortal={handleSwitchPortal}
        navItems={navConfig.items}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        userEmail={authUser.email || ''}
        userDisplayName={userProfile?.displayName || authUser.displayName || 'KaamProof User'}
        notifications={notifications}
        onMarkRead={handleMarkNotificationRead}
        onSignOut={handleSignOut}
        onReconnectCalendar={handleSignIn}
        calendarConnected={calendarConnected || Boolean(getAccessToken())}
      >
        {activePortal === 'candidate' && (
          <CandidatePortal
            userId={authUser.uid}
            userEmail={authUser.email || ''}
            displayName={userProfile?.displayName || authUser.displayName || 'Candidate'}
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            onToast={addToast}
            onReconnectCalendar={handleSignIn}
          />
        )}
        {(activePortal === 'employer_owner' || activePortal === 'employer_recruiter') && (
          <EmployerPortal
            userId={authUser.uid}
            userEmail={authUser.email || ''}
            isSuperAdmin={isSuperAdmin}
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            onToast={addToast}
            onReconnectCalendar={handleSignIn}
          />
        )}
        {activePortal === 'training_partner' && (
          <TrainingPartnerPortal
            userId={authUser.uid}
            isSuperAdmin={isSuperAdmin}
            activeTab={activeTab}
            onToast={addToast}
          />
        )}
        {activePortal === 'evaluator' && (
          <EvaluatorPortal userId={authUser.uid} onToast={addToast} />
        )}
        {activePortal === 'super_admin' && isSuperAdmin && (
          <SuperAdminPortal
            adminUid={authUser.uid}
            adminEmail={authUser.email || ''}
            activeTab={activeTab}
            onToast={addToast}
          />
        )}
      </AppShell>
      <OfflineIndicator />
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </ErrorBoundary>
  );
}
