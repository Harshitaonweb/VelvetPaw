import { AnimatePresence, motion } from 'framer-motion';

interface PawToastProps {
  message: string | null;
}

export function PawToast({ message }: PawToastProps) {
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          key={message}
          initial={{ opacity: 0, y: 24, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.94 }}
          transition={{ type: 'spring', stiffness: 420, damping: 28 }}
          className="no-print"
          style={{
            position: 'fixed',
            bottom: 24,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 1200,
            backgroundColor: 'var(--ink-primary)',
            color: '#FAF6F0',
            padding: '10px 18px',
            borderRadius: '999px',
            boxShadow: 'var(--shadow-float)',
            display: 'flex',
            alignItems: 'center',
            gap: '9px',
            fontSize: '0.88rem',
            fontWeight: 600,
            pointerEvents: 'none',
          }}
        >
          <svg width="16" height="16" viewBox="0 0 32 32" fill="none" aria-hidden="true">
            <ellipse cx="16" cy="21" rx="7" ry="5.5" fill="#E87A5D" />
            <circle cx="8.5" cy="12" r="2.8" fill="#E87A5D" />
            <circle cx="13.5" cy="8.5" r="2.8" fill="#E87A5D" />
            <circle cx="18.5" cy="8.5" r="2.8" fill="#E87A5D" />
            <circle cx="23.5" cy="12" r="2.8" fill="#E87A5D" />
          </svg>
          <span>{message}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
