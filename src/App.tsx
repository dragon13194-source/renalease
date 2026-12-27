import { useEffect, useState } from 'react';
import { AppHeader } from './components/layout/AppHeader';
import { BottomNav } from './components/layout/BottomNav';
import { UndoToast } from './components/layout/UndoToast';
import { OnboardingGate } from './components/onboarding/OnboardingGate';
import { DialysisTab } from './features/dialysis/DialysisTab';
import { LabsMedsTab } from './features/labs/LabsMedsTab';
import { ProfileTab } from './features/profile/ProfileTab';
import { TodayTab } from './features/today/TodayTab';
import { RenalEaseProvider, useRenalEase } from './store/RenalEaseContext';
import { NavTab } from './types';

const TAB_TITLES: Record<NavTab, string> = {
  today: 'Today | RenalEase',
  dialysis: 'Dialysis Log | RenalEase',
  labs: 'Labs & Meds | RenalEase',
  profile: 'Profile & Export | RenalEase',
};

function RenalEaseShell() {
  const { state } = useRenalEase();
  const [activeTab, setActiveTab] = useState<NavTab>('today');

  const needsOnboarding =
    !state.profile.disclaimerAccepted || !state.profile.onboardingCompleted;

  useEffect(() => {
    document.title = needsOnboarding ? 'Welcome | RenalEase' : TAB_TITLES[activeTab];
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [activeTab, needsOnboarding]);

  if (needsOnboarding) {
    return <OnboardingGate />;
  }

  return (
    <div className="min-h-screen flex flex-col">
      <AppHeader />

      <main
        id="main-content"
        className="flex-1 w-full max-w-2xl mx-auto px-3 pt-4"
        style={{ paddingBottom: 'calc(6.5rem + env(safe-area-inset-bottom, 0px))' }}
      >
        {activeTab === 'today' && <TodayTab onNavigateTab={setActiveTab} />}
        {activeTab === 'dialysis' && <DialysisTab />}
        {activeTab === 'labs' && <LabsMedsTab />}
        {activeTab === 'profile' && <ProfileTab />}
      </main>

      <UndoToast />
      <BottomNav activeTab={activeTab} onSelectTab={setActiveTab} />
    </div>
  );
}

export function App() {
  return (
    <RenalEaseProvider>
      <RenalEaseShell />
    </RenalEaseProvider>
  );
}

export default App;
