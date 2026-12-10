import { useCallback, useRef, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import type { DeckPageMeta, HealthLog, HealthLogType } from './types';
import { usePetApi } from './hooks/usePetApi';
import { PawSplashGate } from './components/splash/PawSplashGate';
import { CardDeckContainer } from './components/deck/CardDeckContainer';
import { Page1Overview } from './components/pages/Page1Overview';
import { Page2WeightTrend } from './components/pages/Page2WeightTrend';
import { Page3CareTimeline } from './components/pages/Page3CareTimeline';
import { Page4HealthJournal } from './components/pages/Page4HealthJournal';
import { Page5VetSummary } from './components/pages/Page5VetSummary';
import { VetPrintSheet } from './components/pages/VetPrintSheet';
import { LogWeightModal } from './components/modals/LogWeightModal';
import { LogHealthModal } from './components/modals/LogHealthModal';
import { AddCareModal } from './components/modals/AddCareModal';
import { PhotoCompareModal } from './components/modals/PhotoCompareModal';
import { EditPetModal } from './components/modals/EditPetModal';
import { ModalShell } from './components/modals/ModalShell';
import { PetHubPanel } from './components/modals/PetHubPanel';
import { PawToast } from './components/ui/PawToast';

const DECK_PAGES: DeckPageMeta[] = [
  { index: 0, id: 'page-overview', label: 'Pet Overview', shortLabel: 'Overview' },
  { index: 1, id: 'page-weight', label: 'Weight & Drift Radar', shortLabel: 'Weight' },
  { index: 2, id: 'page-care', label: 'Preventive Care', shortLabel: 'Care' },
  { index: 3, id: 'page-journal', label: 'Meds & Symptoms', shortLabel: 'Journal' },
  { index: 4, id: 'page-vet-export', label: 'Vet Print Report', shortLabel: 'Vet PDF' },
];

type AppStage = 'gate' | 'hub' | 'deck';

export function App() {
  const [stage, setStage] = useState<AppStage>('gate');
  const [petHubModalOpen, setPetHubModalOpen] = useState(false);
  const [weightModalOpen, setWeightModalOpen] = useState(false);
  const [healthModalOpen, setHealthModalOpen] = useState(false);
  const [healthDefaultType, setHealthDefaultType] = useState<HealthLogType>('MEDICATION');
  const [careModalOpen, setCareModalOpen] = useState(false);
  const [editPetOpen, setEditPetOpen] = useState(false);
  const [compareState, setCompareState] = useState<{
    open: boolean;
    initialLog: HealthLog | null;
    photoLogs: HealthLog[];
  }>({ open: false, initialLog: null, photoLogs: [] });

  // Print report toggles shared between Page 5 live preview and top-level VetPrintSheet
  const [includeWeightChart, setIncludeWeightChart] = useState(true);
  const [includeVaccines, setIncludeVaccines] = useState(true);
  const [includeSymptoms, setIncludeSymptoms] = useState(true);

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 2600);
  }, []);

  const {
    pets,
    pet,
    weights,
    careEvents,
    healthLogs,
    loading,
    isOffline,
    error,
    selectPet,
    createPet,
    deletePet,
    addWeight,
    updateWeight,
    deleteWeight,
    addCareEvent,
    rollCareEventForward,
    deleteCareEvent,
    addHealthLog,
    giveDose,
    deleteHealthLog,
    updatePet,
    importBackup,
  } = usePetApi();

  const openHealthModal = (type: HealthLogType = 'MEDICATION') => {
    setHealthDefaultType(type);
    setHealthModalOpen(true);
  };

  const handleQuickAction = (action: 'weight' | 'health' | 'care' | 'pet') => {
    if (action === 'weight') setWeightModalOpen(true);
    else if (action === 'health') openHealthModal('MEDICATION');
    else if (action === 'care') setCareModalOpen(true);
    else setPetHubModalOpen(true);
  };

  return (
    <MotionConfig reducedMotion="user">
      {stage === 'gate' && <PawSplashGate onUnlock={() => setStage('hub')} />}

      {stage === 'hub' && (
        <PetHubPanel
          mode="post-gate"
          pets={pets}
          activePetId={pet?.id ?? null}
          onSelectPet={async (id) => {
            await selectPet(id);
            setStage('deck');
          }}
          onCreatePet={createPet}
          onDeletePet={deletePet}
          onReturnToGate={() => setStage('gate')}
          onShowToast={showToast}
        />
      )}

      {stage === 'deck' && (
        <div>
          {loading && !pet ? (
            <div
              style={{
                height: '100dvh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--ink-secondary)',
                fontWeight: 600,
              }}
            >
              Loading VelvetPaw care log...
            </div>
          ) : error && !pet ? (
            <div
              style={{
                height: '100dvh',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 10,
                padding: 24,
                textAlign: 'center',
              }}
            >
              <h2 style={{ margin: 0 }}>Could not connect to VelvetPaw API</h2>
              <p style={{ color: 'var(--ink-secondary)', margin: 0 }}>{error}</p>
            </div>
          ) : pet ? (
            <>
              <CardDeckContainer
                pages={DECK_PAGES}
                pet={pet}
                petCount={pets.length}
                isOffline={isOffline}
                onReturnToGate={() => setStage('gate')}
                onOpenPetHub={() => setPetHubModalOpen(true)}
                onQuickAction={handleQuickAction}
                renderPage={(pageIndex, scrollToPage) => {
                  if (pageIndex === 0) {
                    return (
                      <Page1Overview
                        pet={pet}
                        weights={weights}
                        careEvents={careEvents}
                        healthLogs={healthLogs}
                        onJumpToPage={scrollToPage}
                        onOpenLogWeight={() => setWeightModalOpen(true)}
                        onOpenLogHealth={openHealthModal}
                        onOpenEditPet={() => setEditPetOpen(true)}
                        onShowToast={showToast}
                      />
                    );
                  }
                  if (pageIndex === 1) {
                    return (
                      <Page2WeightTrend
                        pet={pet}
                        weights={weights}
                        onOpenLogWeight={() => setWeightModalOpen(true)}
                        onUpdateWeight={updateWeight}
                        onDeleteWeight={deleteWeight}
                        onShowToast={showToast}
                      />
                    );
                  }
                  if (pageIndex === 2) {
                    return (
                      <Page3CareTimeline
                        careEvents={careEvents}
                        onOpenAddCare={() => setCareModalOpen(true)}
                        onRollForward={rollCareEventForward}
                        onDeleteCare={deleteCareEvent}
                        onShowToast={showToast}
                      />
                    );
                  }
                  if (pageIndex === 3) {
                    return (
                      <Page4HealthJournal
                        healthLogs={healthLogs}
                        onOpenLogHealth={openHealthModal}
                        onGiveDose={giveDose}
                        onDeleteHealthLog={deleteHealthLog}
                        onOpenPhotoCompare={(initialLog, photoLogs) =>
                          setCompareState({ open: true, initialLog, photoLogs })
                        }
                        onShowToast={showToast}
                      />
                    );
                  }
                  return (
                    <Page5VetSummary
                      pet={pet}
                      weights={weights}
                      careEvents={careEvents}
                      healthLogs={healthLogs}
                      includeWeightChart={includeWeightChart}
                      setIncludeWeightChart={setIncludeWeightChart}
                      includeVaccines={includeVaccines}
                      setIncludeVaccines={setIncludeVaccines}
                      includeSymptoms={includeSymptoms}
                      setIncludeSymptoms={setIncludeSymptoms}
                      onImportBackup={importBackup}
                      onShowToast={showToast}
                    />
                  );
                }}
              />

              {/* Dedicated Top-Level Print Sheet (outside .deck-scroll-container) */}
              <VetPrintSheet
                pet={pet}
                weights={weights}
                careEvents={careEvents}
                healthLogs={healthLogs}
                includeWeightChart={includeWeightChart}
                includeVaccines={includeVaccines}
                includeSymptoms={includeSymptoms}
              />

              {/* Modals */}
              <ModalShell
                open={petHubModalOpen}
                onClose={() => setPetHubModalOpen(false)}
                title="Switch or Add Pet"
                maxWidth={960}
              >
                <PetHubPanel
                  mode="modal"
                  pets={pets}
                  activePetId={pet.id}
                  onSelectPet={async (id) => {
                    await selectPet(id);
                    setPetHubModalOpen(false);
                  }}
                  onCreatePet={createPet}
                  onDeletePet={deletePet}
                  onClose={() => setPetHubModalOpen(false)}
                  onShowToast={showToast}
                />
              </ModalShell>

              <LogWeightModal
                open={weightModalOpen}
                onClose={() => setWeightModalOpen(false)}
                onSubmit={addWeight}
                onShowToast={showToast}
              />
              <LogHealthModal
                open={healthModalOpen}
                defaultType={healthDefaultType}
                onClose={() => setHealthModalOpen(false)}
                onSubmit={addHealthLog}
                onShowToast={showToast}
              />
              <AddCareModal
                open={careModalOpen}
                onClose={() => setCareModalOpen(false)}
                onSubmit={addCareEvent}
                onShowToast={showToast}
              />
              <PhotoCompareModal
                open={compareState.open}
                onClose={() => setCompareState((prev) => ({ ...prev, open: false }))}
                initialLog={compareState.initialLog}
                photoLogs={compareState.photoLogs}
              />
              <EditPetModal
                open={editPetOpen}
                pet={pet}
                onClose={() => setEditPetOpen(false)}
                onSave={updatePet}
                onShowToast={showToast}
              />
            </>
          ) : null}
        </div>
      )}

      <PawToast message={toastMsg} />
    </MotionConfig>
  );
}

export default App;
