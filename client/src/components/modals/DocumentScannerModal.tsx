import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { motion } from 'framer-motion';
import {
  Camera,
  Check,
  FileText,
  FolderOpen,
  HeartPulse,
  Loader2,
  Scale,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import type { CareCategory, DocumentCategory, HealthLogType, Pet, PetDocument } from '../../types';
import { formatShortDate } from '../../lib/dateUtils';
import { fileToOptimizedDataUrl } from '../../lib/localStore';
import { soundEngine } from '../../lib/soundEffects';
import {
  extractTextFromFile,
  parseVetDocumentText,
  SAMPLE_SCAN_TEMPLATES,
  type ParsedVetDocument,
} from '../../lib/vetDocParser';
import { ModalShell } from './ModalShell';
import { MagneticButton } from '../ui/MagneticButton';

interface DocumentScannerModalProps {
  open: boolean;
  pet: Pet;
  documents: PetDocument[];
  onClose: () => void;
  onApplyDocument: (payload: {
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
  }) => Promise<number>;
  onDeleteDocument: (id: string) => Promise<void>;
  onShowToast: (msg: string) => void;
}

const DOC_CATEGORY_LABELS: Record<DocumentCategory, string> = {
  VACCINE_CARD: 'Vaccine Card',
  PRESCRIPTION: 'Prescription (Rx)',
  VET_REPORT: 'Vet Visit Report',
  OTHER: 'Pet Document',
};

export function DocumentScannerModal({
  open,
  pet,
  documents,
  onClose,
  onApplyDocument,
  onDeleteDocument,
  onShowToast,
}: DocumentScannerModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const [fileName, setFileName] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [rawText, setRawText] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanStatus, setScanStatus] = useState('');
  const [scanWarning, setScanWarning] = useState<string | null>(null);
  const [parsed, setParsed] = useState<ParsedVetDocument | null>(null);
  const [applyMicrochip, setApplyMicrochip] = useState(true);
  const [saving, setSaving] = useState(false);

  const runParse = (text: string, name = fileName) => {
    const result = parseVetDocumentText(text, name);
    setParsed(result);
    setApplyMicrochip(Boolean(result.microchipId));
  };

  const processSelectedFile = async (file: File) => {
    soundEngine.playTapPopSound();
    setFileName(file.name);
    setScanWarning(null);
    setScanning(true);
    setScanProgress(10);
    setScanStatus('Loading file...');

    try {
      if (file.type.startsWith('image/')) {
        const preview = await fileToOptimizedDataUrl(file);
        setFileUrl(preview);
      } else {
        setFileUrl('');
      }

      const { text, ocrWarning } = await extractTextFromFile(file, (pct, status) => {
        setScanProgress(pct);
        setScanStatus(status);
      });

      if (ocrWarning) setScanWarning(ocrWarning);
      setRawText(text);
      runParse(text, file.name);
      if (text.trim()) {
        soundEngine.playSuccessChimeSound();
      }
    } finally {
      setScanning(false);
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processSelectedFile(file);
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) processSelectedFile(file);
  };

  const handleLoadTemplate = (label: string, text: string) => {
    soundEngine.playTapPopSound();
    const slug = label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    setFileName(`${slug}.txt`);
    setFileUrl('');
    setScanWarning(null);
    setRawText(text);
    runParse(text, `${slug}.txt`);
  };

  const selectedCount = parsed
    ? (parsed.microchipId && applyMicrochip ? 1 : 0) +
      parsed.weights.filter((w) => w.selected).length +
      parsed.careEvents.filter((c) => c.selected).length +
      parsed.healthLogs.filter((h) => h.selected).length
    : 0;

  const handleAutoLog = async () => {
    if (!parsed) return;
    setSaving(true);
    try {
      const count = await onApplyDocument({
        fileName: fileName || 'Scanned Vet Note',
        docCategory: parsed.docCategory,
        fileUrl,
        extractedText: rawText,
        microchipId: parsed.microchipId && applyMicrochip ? parsed.microchipId : null,
        weights: parsed.weights
          .filter((w) => w.selected)
          .map((w) => ({ weight_kg: w.weight_kg, recorded_at: w.recorded_at, note: w.note })),
        careEvents: parsed.careEvents
          .filter((c) => c.selected)
          .map((c) => ({
            category: c.category,
            title: c.title,
            date_given: c.date_given,
            next_due_date: c.next_due_date,
            clinic_name: c.clinic_name,
            notes: c.notes,
          })),
        healthLogs: parsed.healthLogs
          .filter((h) => h.selected)
          .map((h) => ({
            log_type: h.log_type,
            title: h.title,
            dosage_or_detail: h.dosage_or_detail,
            frequency: h.frequency,
            is_active_med: h.is_active_med,
            attach_doc_photo: h.attach_doc_photo,
          })),
      });

      soundEngine.playSuccessChimeSound();
      onShowToast(
        count > 0
          ? `Saved document & auto-logged ${count} item${count === 1 ? '' : 's'} to ${pet.name}'s cards!`
          : `Saved document to ${pet.name}'s Document Vault`
      );
      setFileName('');
      setFileUrl('');
      setRawText('');
      setParsed(null);
      setScanWarning(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={`Document Scanner & Vault · ${pet.name}`}
      subtitle="Upload or scan vaccine cards, vet prescriptions, or visit reports to auto-log across all cards."
      maxWidth={920}
    >
      <style>{`
        @media (max-width: 820px) {
          .doc-scanner-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
      <div
        className="doc-scanner-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: '1.05fr 1fr',
          gap: 18,
          alignItems: 'start',
        }}
      >
        {/* Left: Upload / Camera Scan / Text Review + Vault */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            style={{
              border: '2px dashed var(--accent-coral)',
              borderRadius: '18px',
              background: 'var(--bg-card-2)',
              padding: '16px 16px',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: '14px',
                background: 'var(--accent-coral-soft)',
                color: 'var(--accent-coral)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ScanLine size={22} />
            </div>
            <div>
              <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--ink-primary)' }}>
                Drop Vaccine Card, Prescription, or Vet Sheet
              </div>
              <div style={{ fontSize: '0.76rem', color: 'var(--ink-secondary)', marginTop: 2 }}>
                Supports JPG, PNG, PDF, or TXT · OCR scans text &amp; auto-fills cards
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
              <MagneticButton
                type="button"
                size="sm"
                variant="primary"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={14} />
                <span>Upload File / Photo</span>
              </MagneticButton>
              <MagneticButton
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => cameraInputRef.current?.click()}
              >
                <Camera size={14} />
                <span>Scan with Camera</span>
              </MagneticButton>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,.pdf,.txt,.md,.csv"
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />
          </div>

          {/* Quick Templates for Instant Testing / Paste */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--ink-secondary)' }}>
              Quick Fill:
            </span>
            {SAMPLE_SCAN_TEMPLATES.map((tpl) => (
              <button
                key={tpl.label}
                type="button"
                onClick={() => handleLoadTemplate(tpl.label, tpl.text)}
                style={{
                  border: '1px solid var(--border-subtle)',
                  background: 'var(--bg-surface-alt)',
                  borderRadius: '999px',
                  padding: '4px 10px',
                  fontSize: '0.73rem',
                  fontWeight: 600,
                  color: 'var(--ink-primary)',
                  cursor: 'pointer',
                }}
              >
                {tpl.label}
              </button>
            ))}
          </div>

          {scanning && (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: '14px',
                background: 'var(--accent-coral-soft)',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                fontSize: '0.8rem',
                fontWeight: 600,
                color: 'var(--accent-coral)',
              }}
            >
              <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
              <div style={{ flex: 1 }}>
                <div>{scanStatus} ({scanProgress}%)</div>
                <div style={{ height: 4, borderRadius: 99, background: 'rgba(232,122,93,0.2)', marginTop: 5 }}>
                  <div
                    style={{
                      width: `${scanProgress}%`,
                      height: '100%',
                      borderRadius: 99,
                      background: 'var(--accent-coral)',
                      transition: 'width 0.2s ease',
                    }}
                  />
                </div>
              </div>
              <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
            </div>
          )}

          {fileUrl && (
            <div
              style={{
                borderRadius: '14px',
                overflow: 'hidden',
                border: '1px solid var(--border-subtle)',
                maxHeight: 120,
                background: 'var(--bg-surface-alt)',
              }}
            >
              <img
                src={fileUrl}
                alt={fileName}
                style={{ width: '100%', height: 120, objectFit: 'contain', display: 'block' }}
              />
            </div>
          )}

          {scanWarning && (
            <div
              style={{
                padding: '8px 11px',
                borderRadius: '12px',
                background: 'var(--accent-amber-soft)',
                fontSize: '0.76rem',
                color: '#7A4F08',
                fontWeight: 600,
              }}
            >
              {scanWarning}
            </div>
          )}

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
              <label
                htmlFor="scanned-doc-text"
                style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--ink-primary)' }}
              >
                Extracted / Pasted Document Text
              </label>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTapPopSound();
                  runParse(rawText, fileName || 'Vet Note');
                }}
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--accent-coral)',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Re-Scan &amp; Parse Text
              </button>
            </div>
            <textarea
              id="scanned-doc-text"
              rows={5}
              value={rawText}
              onChange={(e) => {
                setRawText(e.target.value);
                runParse(e.target.value, fileName || 'Vet Note');
              }}
              placeholder="Scanned OCR text appears here — or paste notes from a vet card, invoice, or prescription to auto-extract weights, vaccines & meds..."
              className="vp-input font-mono-num"
              style={{ fontSize: '0.77rem', resize: 'vertical' }}
            />
          </div>

          {/* Saved Document Vault */}
          <div
            style={{
              borderRadius: '16px',
              background: 'var(--bg-surface-alt)',
              border: '1px solid var(--border-subtle)',
              padding: '10px 12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
              <FolderOpen size={14} color="var(--accent-sage)" />
              <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--ink-primary)' }}>
                Saved Documents ({documents.length})
              </span>
            </div>
            {documents.length === 0 ? (
              <div style={{ fontSize: '0.76rem', color: 'var(--ink-secondary)' }}>
                No documents stored for {pet.name} yet.
              </div>
            ) : (
              <div className="vp-scroll" style={{ maxHeight: 130, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
                {documents.map((doc) => (
                  <div
                    key={doc.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      padding: '7px 10px',
                      borderRadius: '12px',
                      background: '#FFFFFF',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                      {doc.file_url ? (
                        <img
                          src={doc.file_url}
                          alt={doc.file_name}
                          style={{ width: 28, height: 28, borderRadius: 6, objectFit: 'cover', flexShrink: 0 }}
                        />
                      ) : (
                        <FileText size={16} color="var(--accent-coral)" style={{ flexShrink: 0 }} />
                      )}
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '0.78rem', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {doc.file_name}
                        </div>
                        <div style={{ fontSize: '0.69rem', color: 'var(--ink-secondary)' }}>
                          {DOC_CATEGORY_LABELS[doc.doc_category]} · {formatShortDate(doc.uploaded_at)} · {doc.auto_logged_count} logged
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label={`Delete ${doc.file_name}`}
                      onClick={async () => {
                        await onDeleteDocument(doc.id);
                        onShowToast(`Removed ${doc.file_name}`);
                      }}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        color: 'var(--ink-secondary)',
                        cursor: 'pointer',
                        padding: 4,
                      }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Auto-Extracted Records Ready to Log Across Cards */}
        <div
          style={{
            background: 'var(--bg-card-2)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '20px',
            padding: 16,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Sparkles size={15} color="var(--accent-coral)" />
              <span style={{ fontSize: '0.88rem', fontWeight: 700 }}>
                Auto-Detected Entries ({selectedCount})
              </span>
            </div>
            {parsed && (
              <span
                style={{
                  fontSize: '0.71rem',
                  fontWeight: 700,
                  padding: '3px 9px',
                  borderRadius: '999px',
                  background: 'var(--accent-sage-soft)',
                  color: 'var(--accent-sage)',
                }}
              >
                {DOC_CATEGORY_LABELS[parsed.docCategory]}
              </span>
            )}
          </div>

          {!parsed || (
            !parsed.microchipId &&
            parsed.weights.length === 0 &&
            parsed.careEvents.length === 0 &&
            parsed.healthLogs.length === 0
          ) ? (
            <div
              style={{
                padding: '28px 16px',
                borderRadius: '14px',
                background: '#FFFFFF',
                border: '1px dashed var(--border-subtle)',
                textAlign: 'center',
                color: 'var(--ink-secondary)',
                fontSize: '0.82rem',
                lineHeight: 1.5,
              }}
            >
              Upload a vaccine card / prescription photo or pick a Quick Fill template on the left. Detected weights, vaccines, medications, symptoms, and microchips will appear here ready to auto-log.
            </div>
          ) : (
            <div className="vp-scroll" style={{ maxHeight: 330, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10, paddingRight: 4, paddingBottom: 8 }}>
              {/* Page 1: Microchip */}
              {parsed.microchipId && (
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '10px 12px',
                    borderRadius: '14px',
                    background: '#FFFFFF',
                    border: '1px solid var(--border-subtle)',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={applyMicrochip}
                    onChange={(e) => setApplyMicrochip(e.target.checked)}
                    style={{ accentColor: 'var(--accent-coral)' }}
                  />
                  <div>
                    <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--accent-coral)' }}>
                      PAGE 1 · PET MICROCHIP ID
                    </div>
                    <div className="font-mono-num" style={{ fontSize: '0.85rem', fontWeight: 700 }}>
                      {parsed.microchipId}
                    </div>
                  </div>
                </label>
              )}

              {/* Page 2: Weights */}
              {parsed.weights.map((w, idx) => (
                <motion.div
                  key={w.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '10px 12px',
                    borderRadius: '14px',
                    background: '#FFFFFF',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={w.selected}
                    onChange={(e) =>
                      setParsed((prev) =>
                        prev
                          ? {
                              ...prev,
                              weights: prev.weights.map((item, i) =>
                                i === idx ? { ...item, selected: e.target.checked } : item
                              ),
                            }
                          : null
                      )
                    }
                    style={{ accentColor: 'var(--accent-coral)' }}
                  />
                  <Scale size={16} color="var(--accent-coral)" />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--accent-coral)' }}>
                      PAGE 2 · WEIGHT TREND
                    </div>
                    <div className="font-mono-num" style={{ fontSize: '0.88rem', fontWeight: 700 }}>
                      {w.weight_kg.toFixed(2)} kg · {formatShortDate(w.recorded_at)}
                    </div>
                  </div>
                </motion.div>
              ))}

              {/* Page 3: Preventive Care */}
              {parsed.careEvents.map((c, idx) => (
                <motion.div
                  key={c.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 10,
                    padding: '10px 12px',
                    borderRadius: '14px',
                    background: '#FFFFFF',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={c.selected}
                    onChange={(e) =>
                      setParsed((prev) =>
                        prev
                          ? {
                              ...prev,
                              careEvents: prev.careEvents.map((item, i) =>
                                i === idx ? { ...item, selected: e.target.checked } : item
                              ),
                            }
                          : null
                      )
                    }
                    style={{ accentColor: 'var(--accent-coral)', marginTop: 4 }}
                  />
                  <ShieldCheck size={16} color="var(--accent-sage)" style={{ marginTop: 2, flexShrink: 0 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--accent-sage)' }}>
                      PAGE 3 · {c.category.replace('_', ' ')}
                    </div>
                    <div style={{ fontSize: '0.86rem', fontWeight: 700 }}>{c.title}</div>
                    <div className="font-mono-num" style={{ fontSize: '0.73rem', color: 'var(--ink-secondary)' }}>
                      Given: {formatShortDate(c.date_given)} · Due: {formatShortDate(c.next_due_date)}
                    </div>
                  </div>
                </motion.div>
              ))}

              {/* Page 4: Meds / Symptoms / Diet */}
              {parsed.healthLogs.map((h, idx) => (
                <motion.div
                  key={h.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 10,
                    padding: '10px 12px',
                    borderRadius: '14px',
                    background: '#FFFFFF',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={h.selected}
                    onChange={(e) =>
                      setParsed((prev) =>
                        prev
                          ? {
                              ...prev,
                              healthLogs: prev.healthLogs.map((item, i) =>
                                i === idx ? { ...item, selected: e.target.checked } : item
                              ),
                            }
                          : null
                      )
                    }
                    style={{ accentColor: 'var(--accent-coral)', marginTop: 4 }}
                  />
                  <HeartPulse size={16} color="#E5A93B" style={{ marginTop: 2, flexShrink: 0 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#B57B14' }}>
                      PAGE 4 · {h.log_type} {h.frequency ? `(${h.frequency})` : ''}
                    </div>
                    <div style={{ fontSize: '0.86rem', fontWeight: 700 }}>{h.title}</div>
                    {h.dosage_or_detail && (
                      <div style={{ fontSize: '0.74rem', color: 'var(--ink-secondary)' }}>
                        {h.dosage_or_detail}
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
            <MagneticButton type="button" variant="secondary" onClick={onClose}>
              Close
            </MagneticButton>
            <MagneticButton
              type="button"
              variant="primary"
              disabled={saving || (!parsed && !fileUrl && !rawText.trim())}
              onClick={handleAutoLog}
            >
              <Check size={15} />
              <span>
                {saving
                  ? 'Logging...'
                  : selectedCount > 0
                    ? `Auto-Log ${selectedCount} Item${selectedCount === 1 ? '' : 's'} to Cards`
                    : 'Save Document to Vault'}
              </span>
            </MagneticButton>
          </div>
        </div>
      </div>
    </ModalShell>
  );
}
