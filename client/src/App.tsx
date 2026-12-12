import { useCallback, useEffect, useRef, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import type {
  CareCategory,
  CareEvent,
  DeckPageMeta,
  DocumentCategory,
  HealthLog,
  HealthLogType,
  PetDocument,
} from './types';
import { usePetApi } from './hooks/usePetApi';
import { soundEngine } from './lib/soundEffects';
import {
  createLocalCareRecord,
  createLocalDocumentRecord,
  createLocalDoseRecord,
  createLocalHealthRecord,
  createLocalWeightRecord,
  fileToOptimizedDataUrl,
} from './lib/localStore';
import { createMochiSampleBundle, type SamplePetBundle } from './lib/sampleMochi';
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
import { DocumentScannerModal } from './components/modals/DocumentScannerModal';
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
  const [sampleBundle, setSampleBundle] = useState<SamplePetBundle | null>(null);
  const [petHubModalOpen, setPetHubModalOpen] = useState(false);
  const [weightModalOpen, setWeightModalOpen] = useState(false);
  const [healthModalOpen, setHealthModalOpen] = useState(false);
  const [healthDefaultType, setHealthDefaultType] = useState<HealthLogType>('MEDICATION');
  const [careModalOpen, setCareModalOpen] = useState(false);
  const [docScannerOpen, setDocScannerOpen] = useState(false);
  const [sampleDocuments, setSampleDocuments] = useState<PetDocument[]>([]);
  const [editPetOpen, setEditPetOpen] = useState(false);
  const [compareState, setCompareState] = useState<{
    open: boolean;
    initialLog: HealthLog | null;
    photoLogs: HealthLog[];
  }>({ open: false, initialLog: null, photoLogs: [] });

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
    documents,
    preferences,
    isOffline,
    updatePreferences,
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
    applyScannedDocument,
    deleteDocument,
  } = usePetApi();

  useEffect(() => {
    soundEngine.setEnabled(preferences.soundEnabled);
  }, [preferences.soundEnabled]);

  const toggleSound = useCallback(() => {
    const next = !preferences.soundEnabled;
    soundEngine.setEnabled(next);
    updatePreferences({ soundEnabled: next });
    if (next) {
      soundEngine.playTapPopSound();
    }
    showToast(next ? 'Sound effects enabled' : 'Sound effects muted');
  }, [preferences.soundEnabled, updatePreferences, showToast]);

  const launchSampleMode = useCallback(() => {
    setSampleBundle(createMochiSampleBundle());
    setSampleDocuments([]);
    setPetHubModalOpen(false);
    setStage('deck');
    showToast("Opened Mochi's live sample care log");
  }, [showToast]);

  const exitSampleMode = useCallback(() => {
    setSampleBundle(null);
    setSampleDocuments([]);
    setStage('hub');
  }, []);

  const isSampleMode = sampleBundle !== null;
  const activePet = isSampleMode ? sampleBundle.pet : pet;
  const activeWeights = isSampleMode ? sampleBundle.weights : weights;
  const activeCareEvents = isSampleMode ? sampleBundle.careEvents : careEvents;
  const activeHealthLogs = isSampleMode ? sampleBundle.healthLogs : healthLogs;
  const activeDocuments = isSampleMode ? sampleDocuments : documents;

  // Sample-aware interactive handlers (Sample Mode edits in memory only; Personal Mode persists in localStorage)
  const handleAddWeight = async (data: { weight_kg: number; recorded_at?: string; note?: string | null }) => {
    if (isSampleMode) {
      setSampleBundle((prev) =>
        prev
          ? {
              ...prev,
              weights: [...prev.weights, createLocalWeightRecord(prev.pet.id, data)],
            }
          : null
      );
      return;
    }
    await addWeight(data);
  };

  const handleUpdateWeight = async (
    id: string,
    data: { weight_kg?: number; recorded_at?: string; note?: string | null }
  ) => {
    if (isSampleMode) {
      setSampleBundle((prev) =>
        prev
          ? {
              ...prev,
              weights: prev.weights.map((w) =>
                w.id === id
                  ? {
                      ...w,
                      ...(data.weight_kg !== undefined
                        ? { weight_kg: Number(data.weight_kg.toFixed(2)) }
                        : {}),
                      ...(data.note !== undefined ? { note: data.note } : {}),
                    }
                  : w
              ),
            }
          : null
      );
      return;
    }
    await updateWeight(id, data);
  };

  const handleDeleteWeight = async (id: string) => {
    if (isSampleMode) {
      setSampleBundle((prev) =>
        prev ? { ...prev, weights: prev.weights.filter((w) => w.id !== id) } : null
      );
      return;
    }
    await deleteWeight(id);
  };

  const handleAddCareEvent = async (data: {
    category: CareCategory;
    title: string;
    date_given: string;
    next_due_date?: string | null;
    clinic_name?: string | null;
    notes?: string | null;
  }) => {
    if (isSampleMode) {
      setSampleBundle((prev) =>
        prev
          ? { ...prev, careEvents: [...prev.careEvents, createLocalCareRecord(prev.pet.id, data)] }
          : null
      );
      return;
    }
    await addCareEvent(data);
  };

  const handleRollCareForward = async (ev: CareEvent) => {
    if (isSampleMode) {
      const today = new Date();
      const nextDue = new Date(today);
      nextDue.setDate(nextDue.getDate() + 90);
      setSampleBundle((prev) =>
        prev
          ? {
              ...prev,
              careEvents: prev.careEvents.map((c) =>
                c.id === ev.id
                  ? { ...c, date_given: today.toISOString(), next_due_date: nextDue.toISOString() }
                  : c
              ),
            }
          : null
      );
      return;
    }
    await rollCareEventForward(ev);
  };

  const handleDeleteCare = async (id: string) => {
    if (isSampleMode) {
      setSampleBundle((prev) =>
        prev ? { ...prev, careEvents: prev.careEvents.filter((c) => c.id !== id) } : null
      );
      return;
    }
    await deleteCareEvent(id);
  };

  const handleAddHealthLog = async (payload: FormData) => {
    if (isSampleMode) {
      const logType = String(payload.get('log_type') ?? 'SYMPTOM') as HealthLogType;
      const title = String(payload.get('title') ?? '').trim();
      const detail = String(payload.get('dosage_or_detail') ?? '').trim() || null;
      const frequency = String(payload.get('frequency') ?? '').trim() || null;
      const isActiveMed = String(payload.get('is_active_med') ?? 'false') === 'true';
      const photoFile = payload.get('photo');
      const photoUrl =
        photoFile instanceof File && photoFile.size > 0
          ? await fileToOptimizedDataUrl(photoFile)
          : null;

      setSampleBundle((prev) =>
        prev
          ? {
              ...prev,
              healthLogs: [
                createLocalHealthRecord(prev.pet.id, {
                  log_type: logType,
                  title,
                  dosage_or_detail: detail,
                  frequency,
                  is_active_med: isActiveMed,
                  photo_url: photoUrl,
                }),
                ...prev.healthLogs,
              ],
            }
          : null
      );
      return;
    }
    await addHealthLog(payload);
  };

  const handleGiveDose = async (healthLogId: string) => {
    if (isSampleMode) {
      const dose = createLocalDoseRecord(healthLogId, 'GIVEN');
      setSampleBundle((prev) =>
        prev
          ? {
              ...prev,
              healthLogs: prev.healthLogs.map((h) =>
                h.id === healthLogId ? { ...h, doses: [dose, ...(h.doses ?? [])] } : h
              ),
            }
          : null
      );
      return;
    }
    await giveDose(healthLogId);
  };

  const handleDeleteHealthLog = async (id: string) => {
    if (isSampleMode) {
      setSampleBundle((prev) =>
        prev ? { ...prev, healthLogs: prev.healthLogs.filter((h) => h.id !== id) } : null
      );
      return;
    }
    await deleteHealthLog(id);
  };

  const handleUpdatePet = async (fd: FormData) => {
    if (isSampleMode) {
      const name = String(fd.get('name') ?? sampleBundle?.pet.name ?? 'Mochi').trim();
      const species = String(fd.get('species') ?? 'Cat').trim();
      const breed = String(fd.get('breed') ?? '').trim() || null;
      setSampleBundle((prev) =>
        prev
          ? {
              ...prev,
              pet: { ...prev.pet, name, species, breed },
            }
          : null
      );
      return;
    }
    await updatePet(fd);
  };

  const handleApplyDocument = async (input: {
    fileName: string;
    docCategory: DocumentCategory;
    fileUrl: string;
    extractedText: string;
    microchipId: string | null;
    weights: Array<{ weight_kg: number; recorded_at?: string; note?: string | null }>;
    careEvents: Array<{
      category: CareCategory;
      title: string;
      date_given: string;
      next_due_date?: string | null;
      clinic_name?: string | null;
      notes?: string | null;
    }>;
    healthLogs: Array<{
      log_type: HealthLogType;
      title: string;
      dosage_or_detail?: string | null;
      frequency?: string | null;
      is_active_med: boolean;
      attach_doc_photo?: boolean;
    }>;
  }) => {
    if (isSampleMode) {
      const petId = sampleBundle!.pet.id;
      const newW = input.weights.map((w) => createLocalWeightRecord(petId, w));
      const newC = input.careEvents.map((c) => createLocalCareRecord(petId, c));
      const newH = input.healthLogs.map((h) =>
        createLocalHealthRecord(petId, {
          log_type: h.log_type,
          title: h.title,
          dosage_or_detail: h.dosage_or_detail ?? null,
          frequency: h.frequency ?? null,
          is_active_med: h.is_active_med,
          photo_url:
            h.attach_doc_photo && input.fileUrl.startsWith('data:image/') ? input.fileUrl : null,
        })
      );
      const count = newW.length + newC.length + newH.length + (input.microchipId ? 1 : 0);
      setSampleBundle((prev) =>
        prev
          ? {
              ...prev,
              pet: input.microchipId ? { ...prev.pet, microchip_id: input.microchipId } : prev.pet,
              weights: [...prev.weights, ...newW],
              careEvents: [...prev.careEvents, ...newC],
              healthLogs: [...newH, ...prev.healthLogs],
            }
          : null
      );
      setSampleDocuments((prev) => [
        createLocalDocumentRecord(petId, {
          file_name: input.fileName,
          doc_category: input.docCategory,
          file_url: input.fileUrl,
          extracted_text: input.extractedText,
          auto_logged_count: count,
        }),
        ...prev,
      ]);
      return count;
    }
    return applyScannedDocument(input);
  };

  const handleDeleteDocument = async (id: string) => {
    if (isSampleMode) {
      setSampleDocuments((prev) => prev.filter((d) => d.id !== id));
      return;
    }
    await deleteDocument(id);
  };

  const openHealthModal = (type: HealthLogType = 'MEDICATION') => {
    soundEngine.playTapPopSound();
    setHealthDefaultType(type);
    setHealthModalOpen(true);
  };

  const handleQuickAction = (action: 'weight' | 'health' | 'care' | 'doc' | 'pet') => {
    soundEngine.playTapPopSound();
    if (action === 'weight') setWeightModalOpen(true);
    else if (action === 'health') openHealthModal('MEDICATION');
    else if (action === 'care') setCareModalOpen(true);
    else if (action === 'doc') setDocScannerOpen(true);
    else if (isSampleMode) exitSampleMode();
    else setPetHubModalOpen(true);
  };

  return (
    <MotionConfig reducedMotion="user">
      {stage === 'gate' && (
        <PawSplashGate
          soundEnabled={preferences.soundEnabled}
          onToggleSound={toggleSound}
          onUnlock={() => {
            setSampleBundle(null);
            setStage('hub');
          }}
        />
      )}

      {stage === 'hub' && (
        <PetHubPanel
          mode="post-gate"
          pets={pets}
          activePetId={pet?.id ?? null}
          soundEnabled={preferences.soundEnabled}
          onToggleSound={toggleSound}
          onSelectPet={async (id) => {
            setSampleBundle(null);
            await selectPet(id);
            setStage('deck');
          }}
          onCreatePet={async (fd) => {
            setSampleBundle(null);
            return createPet(fd);
          }}
          onDeletePet={deletePet}
          onLaunchSample={launchSampleMode}
          onReturnToGate={() => setStage('gate')}
          onShowToast={showToast}
        />
      )}

      {stage === 'deck' && (
        <div>
          {activePet ? (
            <>
              <CardDeckContainer
                pages={DECK_PAGES}
                pet={activePet}
                petCount={pets.length}
                isOffline={isOffline}
                isSampleMode={isSampleMode}
                onExitSample={exitSampleMode}
                soundEnabled={preferences.soundEnabled}
                onToggleSound={toggleSound}
                onReturnToGate={() => {
                  setSampleBundle(null);
                  setStage('gate');
                }}
                onOpenPetHub={() => setPetHubModalOpen(true)}
                onQuickAction={handleQuickAction}
                renderPage={(pageIndex, scrollToPage) => {
                  if (pageIndex === 0) {
                    return (
                      <Page1Overview
                        pet={activePet}
                        weights={activeWeights}
                        careEvents={activeCareEvents}
                        healthLogs={activeHealthLogs}
                        documentsCount={activeDocuments.length}
                        onJumpToPage={scrollToPage}
                        onOpenLogWeight={() => {
                          soundEngine.playTapPopSound();
                          setWeightModalOpen(true);
                        }}
                        onOpenLogHealth={openHealthModal}
                        onOpenDocScanner={() => {
                          soundEngine.playTapPopSound();
                          setDocScannerOpen(true);
                        }}
                        onOpenEditPet={() => {
                          soundEngine.playTapPopSound();
                          setEditPetOpen(true);
                        }}
                        onShowToast={showToast}
                      />
                    );
                  }
                  if (pageIndex === 1) {
                    return (
                      <Page2WeightTrend
                        pet={activePet}
                        weights={activeWeights}
                        onOpenLogWeight={() => {
                          soundEngine.playTapPopSound();
                          setWeightModalOpen(true);
                        }}
                        onUpdateWeight={handleUpdateWeight}
                        onDeleteWeight={handleDeleteWeight}
                        onShowToast={showToast}
                      />
                    );
                  }
                  if (pageIndex === 2) {
                    return (
                      <Page3CareTimeline
                        careEvents={activeCareEvents}
                        onOpenAddCare={() => {
                          soundEngine.playTapPopSound();
                          setCareModalOpen(true);
                        }}
                        onRollForward={handleRollCareForward}
                        onDeleteCare={handleDeleteCare}
                        onShowToast={showToast}
                      />
                    );
                  }
                  if (pageIndex === 3) {
                    return (
                      <Page4HealthJournal
                        healthLogs={activeHealthLogs}
                        onOpenLogHealth={openHealthModal}
                        onGiveDose={handleGiveDose}
                        onDeleteHealthLog={handleDeleteHealthLog}
                        onOpenPhotoCompare={(initialLog, photoLogs) => {
                          soundEngine.playTapPopSound();
                          setCompareState({ open: true, initialLog, photoLogs });
                        }}
                        onShowToast={showToast}
                      />
                    );
                  }
                  return (
                    <Page5VetSummary
                      pet={activePet}
                      weights={activeWeights}
                      careEvents={activeCareEvents}
                      healthLogs={activeHealthLogs}
                      includeWeightChart={preferences.includeWeightChart}
                      setIncludeWeightChart={(v) => updatePreferences({ includeWeightChart: v })}
                      includeVaccines={preferences.includeVaccines}
                      setIncludeVaccines={(v) => updatePreferences({ includeVaccines: v })}
                      includeSymptoms={preferences.includeSymptoms}
                      setIncludeSymptoms={(v) => updatePreferences({ includeSymptoms: v })}
                      onImportBackup={async (json) => {
                        if (isSampleMode) {
                          showToast('Exit Sample Mode to restore backup into your saved pet');
                          return;
                        }
                        await importBackup(json);
                        soundEngine.playSuccessChimeSound();
                      }}
                      onShowToast={showToast}
                    />
                  );
                }}
              />

              {/* Dedicated Top-Level Print Sheet (outside .deck-scroll-container) */}
              <VetPrintSheet
                pet={activePet}
                weights={activeWeights}
                careEvents={activeCareEvents}
                healthLogs={activeHealthLogs}
                includeWeightChart={preferences.includeWeightChart}
                includeVaccines={preferences.includeVaccines}
                includeSymptoms={preferences.includeSymptoms}
              />

              {/* Modals */}
              <ModalShell
                open={petHubModalOpen}
                onClose={() => setPetHubModalOpen(false)}
                title="Switch Pet, Add New, or Open Sample Guide"
                maxWidth={980}
              >
                <PetHubPanel
                  mode="modal"
                  pets={pets}
                  activePetId={pet?.id ?? null}
                  onSelectPet={async (id) => {
                    setSampleBundle(null);
                    await selectPet(id);
                    setPetHubModalOpen(false);
                  }}
                  onCreatePet={async (fd) => {
                    setSampleBundle(null);
                    return createPet(fd);
                  }}
                  onDeletePet={deletePet}
                  onLaunchSample={launchSampleMode}
                  onClose={() => setPetHubModalOpen(false)}
                  onShowToast={showToast}
                />
              </ModalShell>

              <LogWeightModal
                open={weightModalOpen}
                onClose={() => setWeightModalOpen(false)}
                onSubmit={async (data) => {
                  await handleAddWeight(data);
                  soundEngine.playSuccessChimeSound();
                }}
                onShowToast={showToast}
              />
              <LogHealthModal
                open={healthModalOpen}
                defaultType={healthDefaultType}
                onClose={() => setHealthModalOpen(false)}
                onSubmit={async (fd) => {
                  await handleAddHealthLog(fd);
                  soundEngine.playSuccessChimeSound();
                }}
                onShowToast={showToast}
              />
              <AddCareModal
                open={careModalOpen}
                onClose={() => setCareModalOpen(false)}
                onSubmit={async (data) => {
                  await handleAddCareEvent(data);
                  soundEngine.playSuccessChimeSound();
                }}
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
                pet={activePet}
                onClose={() => setEditPetOpen(false)}
                onSave={async (fd) => {
                  await handleUpdatePet(fd);
                  soundEngine.playSuccessChimeSound();
                }}
                onShowToast={showToast}
              />
              <DocumentScannerModal
                open={docScannerOpen}
                pet={activePet}
                documents={activeDocuments}
                onClose={() => setDocScannerOpen(false)}
                onApplyDocument={handleApplyDocument}
                onDeleteDocument={handleDeleteDocument}
                onShowToast={showToast}
              />
            </>
          ) : (
            <PetHubPanel
              mode="post-gate"
              pets={pets}
              activePetId={null}
              soundEnabled={preferences.soundEnabled}
              onToggleSound={toggleSound}
              onSelectPet={async (id) => {
                setSampleBundle(null);
                await selectPet(id);
                setStage('deck');
              }}
              onCreatePet={async (fd) => {
                setSampleBundle(null);
                return createPet(fd);
              }}
              onDeletePet={deletePet}
              onLaunchSample={launchSampleMode}
              onReturnToGate={() => setStage('gate')}
              onShowToast={showToast}
            />
          )}
        </div>
      )}

      <PawToast message={toastMsg} />
    </MotionConfig>
  );
}

export default App;
