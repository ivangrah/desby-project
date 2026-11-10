import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import keyMark from '../assets/key-cream.png';

const STATUS_CONFIG = {
  none: {
    icon: 'fa-id-card',
    bg: 'bg-gradient-to-r from-bordeaux to-bordeaux-dark',
    text: 'text-white',
    title: 'Vérification d\'identité requise',
    desc: 'Pour accéder à la messagerie et aux réservations, veuillez vérifier votre identité.',
    btnLabel: 'Vérifier mon identité',
    btnCls: 'bg-white text-bordeaux hover:bg-sun hover:text-navy',
    showBtn: true,
  },
  pending: {
    icon: 'fa-clock',
    bg: 'bg-gradient-to-r from-sun/90 to-sun',
    text: 'text-navy',
    title: 'Vérification en cours',
    desc: 'Vos documents sont en cours d\'examen. Vous serez notifié dès que la vérification sera terminée.',
    btnLabel: null,
    showBtn: false,
  },
  rejected: {
    icon: 'fa-triangle-exclamation',
    bg: 'bg-gradient-to-r from-red-600 to-red-500',
    text: 'text-white',
    title: 'Vérification refusée',
    desc: '', // filled dynamically with rejection_reason
    btnLabel: 'Soumettre à nouveau',
    btnCls: 'bg-white text-red-600 hover:bg-red-50',
    showBtn: true,
  },
  approved: {
    icon: 'fa-circle-check',
    bg: 'bg-gradient-to-r from-vert to-vert-bright',
    text: 'text-white',
    title: 'Identité vérifiée',
    desc: 'Votre compte est vérifié. Vous avez accès à toutes les fonctionnalités.',
    showBtn: false,
  },
};

export default function KycBanner({ kycStatus = 'none', rejectionReason, onVerify }) {
  // Don't show banner if approved (show briefly then hide via parent)
  if (kycStatus === 'approved') return null;

  const cfg = STATUS_CONFIG[kycStatus] || STATUS_CONFIG.none;
  const desc = kycStatus === 'rejected' && rejectionReason
    ? `Motif : ${rejectionReason}. Vous pouvez soumettre de nouveaux documents.`
    : cfg.desc;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -20, height: 0 }}
        animate={{ opacity: 1, y: 0, height: 'auto' }}
        exit={{ opacity: 0, y: -20, height: 0 }}
        className={`relative ${cfg.bg} ${cfg.text} rounded-2xl p-5 sm:p-6 mb-6 shadow-elevated overflow-hidden`}
      >
        <img
          src={keyMark}
          alt=""
          aria-hidden="true"
          loading="lazy"
          draggable="false"
          className="pointer-events-none select-none hidden sm:block absolute right-3 top-1/2 -translate-y-1/2 h-20 sm:h-24 opacity-20"
        />
        <div className="flex items-start gap-4 relative">
          {/* Icon */}
          <div className="shrink-0 h-12 w-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
            <i className={`fa-solid ${cfg.icon} text-xl`}></i>
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <h3 className="font-heading text-lg font-bold leading-tight">{cfg.title}</h3>
            <p className="text-sm mt-1 opacity-90 leading-relaxed">{desc}</p>
          </div>

          {/* Button */}
          {cfg.showBtn && onVerify && (
            <button
              onClick={onVerify}
              className={`shrink-0 px-5 py-2.5 rounded-xl font-bold text-sm transition-all duration-300 hover:-translate-y-0.5 shadow-card ${cfg.btnCls}`}
            >
              <i className="fa-solid fa-shield-halved mr-2"></i>
              {cfg.btnLabel}
            </button>
          )}
        </div>

        {/* Progress dots for pending */}
        {kycStatus === 'pending' && (
          <div className="flex items-center gap-2 mt-3 ml-16">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="h-2 w-2 rounded-full bg-navy/40 animate-pulse"
               
              />
            ))}
            <span className="text-xs font-semibold opacity-70 ml-1">Traitement en cours…</span>
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
