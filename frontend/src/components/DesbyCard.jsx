import React, { useEffect, useState, useCallback, useRef, useLayoutEffect } from 'react';
import api, { errorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import QRCode from 'qrcode';
import { toPng } from 'html-to-image';
import logo from '../assets/logo.png';

// Carte Desby — navy/or, style business card. Aperçu en direct (scale responsive), export PNG au clic.
const CARD_W = 1050;
const CARD_H = 600;
const NAVY = '#0B1A33';
const NAVY_LIGHT = '#16294D';
const GOLD = '#F2A33A';
const GOLD_DEEP = '#C98B2B';
const CREAM = '#F5EDE6';
const TEXT_DIM = 'rgba(245, 237, 227, 0.55)';

export default function DesbyCard() {
  const { user } = useAuth();
  const toast = useToast();
  const [card, setCard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(null);
  const [capturing, setCapturing] = useState(false);
  const previewRef = useRef(null);
  const wrapRef = useRef(null);
  const [scale, setScale] = useState(0.6);

  useEffect(() => {
    setLoading(true);
    api.get('/artisan/card')
      .then((r) => { setCard(r.data); setLoading(false); })
      .catch((e) => { setErr(e); setLoading(false); });
  }, [user?.avatar]); // re-fetch si l'avatar change (refreshUser après upload)

  // Échelle responsive de la carte 1050×600 dans son conteneur
  useLayoutEffect(() => {
    if (!wrapRef.current || !previewRef.current) return undefined;
    const ro = new ResizeObserver((entries) => {
      const { width } = entries[0].contentRect;
      setScale(Math.max(0.25, Math.min(1, width / CARD_W)));
    });
    ro.observe(wrapRef.current);
    const onResize = () => { /* ro listener covers this */ };
    window.addEventListener('resize', onResize);
    return () => { ro.disconnect(); window.removeEventListener('resize', onResize); };
  }, [card]);

  // QR — dessiné dès que la carte est prête (canvas remonté au changement de card)
  const qrCanvasRef = useRef(null);
  useEffect(() => {
    if (!qrCanvasRef.current || !user) return;
    const url = `${window.location.origin}/artisans/${user.id}`;
    QRCode.toCanvas(qrCanvasRef.current, url, { errorCorrectionLevel: 'M', margin: 0, width: 86, color: { dark: NAVY, light: CREAM } }).catch(() => {});
  }, [card, user?.id]);

  const capture = useCallback(async () => {
    if (!previewRef.current) return null;
    setCapturing(true);
    try {
      const dataUrl = await toPng(previewRef.current, { pixelRatio: 2, backgroundColor: NAVY, cacheBust: true });
      return dataUrl;
    } catch (e) {
      console.error('capture carte', e);
      toast('Export impossible, réessayez.', 'error');
      return null;
    } finally { setCapturing(false); }
  }, [toast]);

  const downloadPng = async () => {
    const dataUrl = await capture();
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `carte-desby-${user?.first_name ?? 'artisan'}-${card?.public_id ?? 'card'}.png`;
    a.click();
  };

  const shareCard = async () => {
    const dataUrl = await capture();
    if (!dataUrl) return;
    try {
      const blob = await (await fetch(dataUrl)).blob();
      const file = new File([blob], `carte-desby-${card?.public_id ?? 'card'}.png`, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Ma carte Desby', text: `Ma carte Desby — ${window.location.origin}/artisans/${user?.id}` });
        return;
      }
      const shareText = encodeURIComponent(`Voici ma carte Desby : ${window.location.origin}/artisans/${user?.id}`);
      window.open(`https://wa.me/?text=${shareText}`, '_blank', 'noopener');
    } catch (e) {
      console.error('share', e);
      toast('Partage impossible, téléchargez plutôt la carte.', 'error');
    }
  };

  if (loading) return <div className="card h-56 animate-pulse bg-navy/5 rounded-2xl border border-navy/10" />;
  if (err || !card) {
    return (
      <div className="card text-center py-10 text-navy/50">
        <i className="fa-solid fa-id-card text-3xl mb-3 block text-navy/20"></i>
        {err?.response?.status === 403 ? (
          <>
            <p className="text-navy/55 max-w-xs mx-auto">{err?.response?.data?.message || 'La carte Desby est réservée aux formules Pro / Premium.'}</p>
            <a href="/artisan/dashboard/subscription" className="btn-primary !py-2.5 mt-3"><i className="fa-solid fa-crown mr-2"></i>Passer à Pro ou Premium</a>
          </>
        ) : 'Carte indisponible momentanément.'}
      </div>
    );
  }
  if (!card.kyc_approved) {
    return (
      <div className="card text-center py-10">
        <i className="fa-solid fa-id-card text-4xl text-navy/20 mb-3"></i>
        <h3 className="font-heading text-xl font-bold">Carte Desby</h3>
        <p className="text-sm text-navy/55 mt-2 max-w-md mx-auto">Elle sera créée automatiquement après validation de votre <strong>KYC</strong>. Vous obtiendrez un PNG imprimable avec QR code.</p>
      </div>
    );
  }

  // Avatar EN DIRECT depuis user (avant le miroir /artisan/card serait stale)
  const rawAvatar = user?.avatar || card.avatar;
  const avatar = rawAvatar ? rawAvatar.replace(/^https?:\/\/[^/]+/i, '') : null;
  const initials = `${(user?.first_name || card.first_name || '?')[0]}${(user?.last_name || card.last_name || '')[0]}`.toUpperCase();

  return (
    <div className="card space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-heading text-xl font-bold"><i className="fa-solid fa-id-card text-bordeaux mr-2"></i>Ma carte Desby</h3>
          <p className="text-sm text-navy/55 mt-0.5">Aperçu en direct · <span className="font-bold text-bordeaux">{card.public_id}</span>{!user?.avatar && <span className="text-bordeaux"> — ajoutez une photo pour personnaliser la carte</span>}</p>
        </div>
      </div>

      {/* Aperçu responsive : wrapper avec hauteur calculée (scale) + canvas en absolu au-dessus */}
      <div ref={wrapRef} className="rounded-2xl border border-navy/10 overflow-hidden bg-navy relative" style={{ height: Math.round(CARD_H * scale), aspectRatio: `${CARD_W} / ${CARD_H}` }}>
        <div
          ref={previewRef}
          data-card="desby-card"
          style={{
              width: CARD_W,
              height: CARD_H,
              background: `linear-gradient(135deg, ${NAVY_LIGHT} 0%, ${NAVY} 55%, #050F22 100%)`,
              color: CREAM,
              fontFamily: '"Bricolage Grotesque Variable", Georgia, serif',
              display: 'flex',
              overflow: 'hidden',
              position: 'relative',
            }}
          >
            {/* Motif or géométrique */}
            <svg width="100%" height="100%" viewBox={`0 0 ${CARD_W} ${CARD_H}`} style={{ position: 'absolute', inset: 0 }}>
              <polygon points="0,0 240,0 0,240" fill={GOLD} opacity={0.92} />
              <polygon points={`${CARD_W},${CARD_H} ${CARD_W - 150},${CARD_H} ${CARD_W},${CARD_H - 150}`} fill={GOLD_DEEP} opacity={0.95} />
              <circle cx={CARD_W - 120} cy="70" r="26" fill="none" stroke={GOLD} strokeWidth="2" opacity="0.5" />
              <circle cx={CARD_W - 120} cy="70" r="10" fill={GOLD} opacity={0.9} />
            </svg>

            {/* Colonne gauche */}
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
                {avatar
                  ? <img src={avatar} alt="" width="150" height="150" crossOrigin="anonymous" style={{ width: 150, height: 150, borderRadius: '50%', objectFit: 'cover', objectPosition: 'top center' }} />
                  : <div style={{ width: 150, height: 150, borderRadius: '50%', background: '#1e2f56', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 44, fontWeight: 800, color: GOLD }}>{initials}</div>}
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

            {/* Colonne droite */}
            <div style={{ flex: 1, padding: '44px 44px 36px 38px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', zIndex: 1, position: 'relative' }}>
              <div>
                <div style={{ fontSize: 10, letterSpacing: '0.28em', color: GOLD, textTransform: 'uppercase', fontWeight: 800 }}>Technicien certifié</div>
                <div style={{ fontSize: 34, fontWeight: 800, lineHeight: 1.05, marginTop: 10, textTransform: 'uppercase' }}>{user?.first_name || card.first_name}<br />{user?.last_name || card.last_name}</div>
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
                  <canvas ref={qrCanvasRef} width="86" height="86" style={{ borderRadius: 4 }} />
                  <div style={{ fontSize: 9, fontWeight: 800, letterSpacing: '0.2em', color: NAVY, textTransform: 'uppercase' }}>desby.ci</div>
                </div>
              </div>
            </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button onClick={downloadPng} className="btn-primary !py-3"><i className="fa-solid fa-download mr-2"></i>{capturing ? 'Export…' : 'Télécharger la carte (PNG)'}</button>
        <button onClick={shareCard} disabled={capturing} className="btn-outline !py-3"><i className="fa-brands fa-whatsapp mr-2"></i>Partager</button>
        <p className="text-[11px] text-navy/45 ml-auto">Carte 1050×600 · impression 9×5,4 cm · QR scanner → profil</p>
      </div>
    </div>
  );
}
