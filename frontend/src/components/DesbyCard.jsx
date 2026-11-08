import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import api, { errorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import QRCode from 'qrcode';
import { toPng } from 'html-to-image';
import logo from '../assets/logo.png';

// Carte Desby — version navy/or façon business card.
// HTML/CSS (typographie native du site) + export PNG via html-to-image.
// Activée après validation KYC ; QR code → profil public vérifié.

const CARD_W = 1050;
const CARD_H = 600;

const NAVY = '#0B1A33';
const NAVY_LIGHT = '#16294D';
const GOLD = '#F2A33A';
const GOLD_DEEP = '#C98B2B';
const CREAM = '#F5EDE6';
const TEXT_DIM = 'rgba(245, 237, 227, 0.55)';

// Renderer caché (1050×600) pour l'export PNG — rendu pixel-perfect, hors DOM utilisateur
const CardCanvas = ({ card }) => {
  if (!card) return null;
  return (
    <div style={{ width: CARD_W, height: CARD_H, position: 'absolute', left: -100000, top: -100000, pointerEvents: 'none' }} aria-hidden="true">
      <div data-card="desby-card" style={{
        width: CARD_W,
        height: CARD_H,
        background: `linear-gradient(135deg, ${NAVY_LIGHT} 0%, ${NAVY} 55%, #050F22 100%)`,
        color: CREAM,
        fontFamily: '"Bricolage Grotesque Variable", "Bricolage Grotesque", Georgia, serif',
        display: 'flex',
        overflow: 'hidden',
        position: 'relative',
      }}>
        {/* Motif géométrique or — coins */}
        <svg width="100%" height="100%" viewBox={`0 0 ${CARD_W} ${CARD_H}`} style={{ position: 'absolute', inset: 0 }}>
          <polygon points="0,0 240,0 0,240" fill={GOLD} opacity={0.92} />
          <polygon points={`${CARD_W},${CARD_H} ${CARD_W - 150},${CARD_H} ${CARD_W},${CARD_H - 150}`} fill={GOLD_DEEP} opacity={0.95} />
          <circle cx={CARD_W - 120} cy="70" r="26" fill="none" stroke={GOLD} strokeWidth="2" opacity="0.5" />
          <circle cx={CARD_W - 120} cy="70" r="10" fill={GOLD} opacity="0.9" />
        </svg>

        {/* Colonne gauche : photo + wordmark */}
        <div style={{ width: 380, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 28, zIndex: 1, padding: 36, borderRight: '1px solid rgba(242,163,58,0.18)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <img src={logo} alt="Desby" width="54" height="54" style={{ borderRadius: 16 }} />
            <div>
              <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: '0.08em' }}>DESBY<span style={{ color: GOLD }}>.</span></div>
              <div style={{ fontSize: 10, letterSpacing: '0.32em', color: TEXT_DIM, textTransform: 'uppercase', fontWeight: 700 }}>Artisans certifiés</div>
            </div>
          </div>

          <div style={{ position: 'relative', marginTop: 4 }}>
            <div style={{ position: 'absolute', inset: -9, borderRadius: '50%', border: `3px solid ${GOLD}` }} />
            {card.avatar
              ? <img src={card.avatar} alt="" crossOrigin="anonymous" width="150" height="150" style={{ width: 150, height: 150, borderRadius: '50%', objectFit: 'cover', objectPosition: 'top center' }} />
              : <div style={{ width: 150, height: 150, borderRadius: '50%', background: '#1e2f56', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 44, fontWeight: 800, color: GOLD }}>{card.initials}</div>}
            <div style={{ position: 'absolute', bottom: 2, right: 2, width: 38, height: 38, borderRadius: '50%', background: '#1F7A4D', border: `3px solid ${NAVY}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M3 9.5 7.5 13.8 15 5" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </div>
          </div>

          <div style={{ textAlign: 'center', lineHeight: 1.1 }}>
            <div style={{ fontSize: 11, letterSpacing: '0.28em', color: GOLD, textTransform: 'uppercase', fontWeight: 800, marginBottom: 8 }}>Profil certifié</div>
            <div style={{ fontSize: 13, color: TEXT_DIM, fontWeight: 600 }}>KYC vérifié · {card.total_bookings} mission{card.total_bookings > 1 ? 's' : ''}</div>
            {card.guarantee && <div style={{ marginTop: 6, fontSize: 10, letterSpacing: '0.18em', color: '#43d98a', fontWeight: 800, textTransform: 'uppercase' }}>Garantie 30 jours</div>}
          </div>
        </div>

        {/* Colonne droite : identité + coordonnées */}
        <div style={{ flex: 1, padding: '44px 44px 36px 38px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', zIndex: 1, position: 'relative' }}>
          <div>
            <div style={{ fontSize: 10, letterSpacing: '0.28em', color: GOLD, textTransform: 'uppercase', fontWeight: 800 }}>Technicien certifié</div>
            <div style={{ fontSize: 34, fontWeight: 800, lineHeight: 1.05, marginTop: 10, textTransform: 'uppercase' }}>{card.first_name}<br />{card.last_name}</div>
            <div style={{ height: 3, width: 86, background: GOLD, margin: '14px 0' }} />
            <div style={{ fontSize: 19, color: '#e8c9a0', fontFamily: 'Georgia, serif', fontStyle: 'italic' }}>{card.profession_line}</div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 15 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <i className="fa-solid fa-phone" style={{ width: 18, color: GOLD, textAlign: 'center' }} />
              <span style={{ fontWeight: 600 }}>{card.phone}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <i className="fa-solid fa-location-dot" style={{ width: 18, color: GOLD, textAlign: 'center' }} />
              <span>{card.city}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <i className="fa-solid fa-id-badge" style={{ width: 18, color: GOLD, textAlign: 'center' }} />
              <span style={{ fontFamily: '"Courier New", monospace', fontWeight: 700, letterSpacing: '0.08em' }}>{card.public_id}</span>
            </div>
            {card.average_rating > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <i className="fa-solid fa-star" style={{ width: 18, color: GOLD, textAlign: 'center' }} />
                <span style={{ fontWeight: 600 }}>{card.average_rating.toFixed(1)} / 5</span>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 24 }}>
            <div style={{ fontSize: 10, letterSpacing: '0.24em', color: TEXT_DIM, textTransform: 'uppercase', fontWeight: 700, lineHeight: 1.7 }}>
              Garantie Satisfait<br />ou Refait 30 jours
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, background: CREAM, borderRadius: 12, padding: 12, boxShadow: '0 12px 40px rgba(0,0,0,0.45)' }}>
              <canvas data-qr="qr" width="86" height="86" style={{ borderRadius: 4 }} />
              <div style={{ fontSize: 9, fontWeight: 800, letterSpacing: '0.2em', color: NAVY, textTransform: 'uppercase' }}>desby.ci</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function DesbyCard() {
  const { user } = useAuth();
  const [card, setCard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(null);
  const canvasRef = useRef(null);
  const hiddenCardRef = useRef(null);
  const qrRef = useRef(null);

  useEffect(() => {
    api.get('/artisan/card')
      .then((r) => { setCard(r.data); setLoading(false); })
      .catch((e) => { setErr(e); setLoading(false); });
  }, []);

  // Rendu QR dans le renderer caché
  useEffect(() => {
    if (!hiddenCardRef.current) return;
    const qrCanvas = hiddenCardRef.current.querySelector('canvas[data-qr="qr"]');
    if (!qrCanvas || !user) return;
    const url = `${window.location.origin}/artisans/${user.id}`;
    QRCode.toCanvas(qrCanvas, url, { errorCorrectionLevel: 'M', margin: 0, width: 86, color: { dark: NAVY, light: CREAM } }).catch(() => {});
  }, [card, user]);

  // Aperçu PNG pour l'affichage utilisateur (après build)
  const [preview, setPreview] = useState(null);
  useEffect(() => {
    if (!card || !user) return;
    const node = hiddenCardRef.current?.querySelector('[data-card="desby-card"]'); // la carte 1050×600
    if (!node) return;
    // attendre la peinture
    const t = setTimeout(async () => {
      try {
        const dataUrl = await toPng(node, { cacheBust: true, pixelRatio: 2, backgroundColor: NAVY });
        setPreview(dataUrl);
      } catch (e) {
        console.warn('Aperçu carte impossible', e);
      }
    }, 400);
    return () => clearTimeout(t);
  }, [card, user]);

  const downloadPng = useCallback(async () => {
    if (!card) return;
    const node = hiddenCardRef.current?.querySelector('[data-card="desby-card"]');
    if (!node) return;
    try {
      const dataUrl = await toPng(node, { cacheBust: true, pixelRatio: 2, backgroundColor: NAVY });
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `carte-desby-${user?.first_name ?? 'artisan'}-${card.public_id}.png`;
      a.click();
    } catch (e) {
      console.error(e);
    }
  }, [card, user]);

  const shareCard = useCallback(async () => {
    if (!card || !user) return;
    const node = hiddenCardRef.current?.querySelector('[data-card="desby-card"]');
    if (!node) return;
    try {
      const blob = await new Promise((resolve, reject) => {
        toPng(node, { cacheBust: true, pixelRatio: 2, backgroundColor: NAVY }).then((url) =>
          fetch(url).then((r) => r.blob()).then(resolve).catch(reject)
        );
      });
      const file = new File([blob], `carte-desby-${card.public_id}.png`, { type: 'image/png' });
      const shareText = encodeURIComponent(`Voici ma carte Desby : partenariat artisans vérifiés — ${window.location.origin}/artisans/${user.id}`);
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Ma carte Desby', text: `Ma carte Desby — ${window.location.origin}/artisans/${user.id}` });
      } else {
        window.open(`https://wa.me/?text=${shareText}`, '_blank', 'noopener');
      }
    } catch (e) { console.error(e); }
  }, [card, user]);

  if (loading) return <div className="card h-56 animate-pulse bg-navy/5 rounded-2xl border border-navy/10" />;
  if (err || !card) {
    return (
      <div className="card text-center py-10 text-navy/50">
        <i className="fa-solid fa-id-card text-3xl mb-3 block text-navy/20"></i>
        {err?.response?.status === 403 ? 'Validé uniquement pour les techniciens vérifiés KYC.' : 'Carte indisponible pour le moment.'}
      </div>
    );
  }
  if (!card.kyc_approved) {
    return (
      <div className="card text-center py-10">
        <i className="fa-solid fa-id-card text-4xl text-navy/20 mb-3"></i>
        <h3 className="font-heading text-xl font-bold">Carte Desby</h3>
        <p className="text-sm text-navy/55 mt-2 max-w-md mx-auto">Elle sera créée automatiquement après validation de votre <strong>KYC</strong> (pièce d'identité + selfie). Vous recevrez un PNG imprimable avec QR code.</p>
      </div>
    );
  }

  return (
    <div className="card space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-heading text-xl font-bold"><i className="fa-solid fa-id-card text-bordeaux mr-2"></i>Ma carte Desby</h3>
          <p className="text-sm text-navy/55 mt-0.5">Générée après votre validation KYC · QR code vers votre profil public · <span className="font-bold text-bordeaux">{card.public_id}</span></p>
        </div>
      </div>

      <div className="rounded-2xl border border-navy/10 overflow-hidden shadow-card bg-navy">
        {preview
          ? <img src={preview} alt="Carte Desby" className="w-full h-auto block" />
          : <div className="h-64 flex items-center justify-center text-navy/30 text-sm">Aperçu en cours…</div>}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button onClick={downloadPng} className="btn-primary !py-3"><i className="fa-solid fa-download mr-2"></i>Télécharger la carte (PNG)</button>
        <button onClick={shareCard} className="btn-outline !py-3"><i className="fa-brands fa-whatsapp mr-2"></i>Partager</button>
        <p className="text-[11px] text-navy/45 ml-auto">Carte 1050×600 · impression 9×5,4 cm · QR scanner → profil public</p>
      </div>

      {/* Renderer caché (1060×600) — pris pour l'export */}
      <div ref={hiddenCardRef}>
        <CardCanvas card={card} />
      </div>
    </div>
  );
}
