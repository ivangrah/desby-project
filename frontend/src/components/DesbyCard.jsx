import React, { useEffect, useRef, useState, useCallback } from 'react';
import QRCode from 'qrcode';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import logo from '../assets/logo.png';

// Carte Desby : version « business card » générée côté client (canvas).
// Activée par la validation KYC du technicien. Téléchargeable en PNG.
const CARD_W = 1050;
const CARD_H = 600;

const loadImage = (src) =>
  new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

const wrapText = (ctx, text, maxWidth) => {
  const words = String(text || '').toUpperCase().split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width <= maxWidth) cur = test;
    else { if (cur) lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 2);
};

// Dessine la carte dans un canvas hors-document
const drawCard = (ctx, { user, profile, qrCanvas, logoImg, avatarImg }) => {
  const W = CARD_W, H = CARD_H;

  // Fond : dégradé navy profond
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#1b2c52');
  bg.addColorStop(0.55, '#101f3c');
  bg.addColorStop(1, '#0b1a33');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Halo soleil top-right
  const halo = ctx.createRadialGradient(W - 40, -70, 10, W - 40, -70, 420);
  halo.addColorStop(0, 'rgba(242,163,58,0.45)');
  halo.addColorStop(0.5, 'rgba(242,163,58,0.12)');
  halo.addColorStop(1, 'rgba(242,163,58,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, W, H);

  // Halo bordeaux bottom-left
  const halo2 = ctx.createRadialGradient(-60, H + 130, 10, -60, H + 130, 480);
  halo2.addColorStop(0, 'rgba(178,58,88,0.5)');
  halo2.addColorStop(0.55, 'rgba(178,58,88,0.12)');
  halo2.addColorStop(1, 'rgba(178,58,88,0)');
  ctx.fillStyle = halo2;
  ctx.fillRect(0, 0, W, H);

  // Watermark logo bas-droit (discret)
  if (logoImg) {
    ctx.save();
    ctx.globalAlpha = 0.10;
    ctx.drawImage(logoImg, W - 260, H - 260, 220, 220);
    ctx.restore();
  }

  // ===== Logo + wordmark top-left
  if (logoImg) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(58, 66, 26, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(logoImg, 32, 40, 52, 52);
    ctx.restore();
  } else {
    ctx.fillStyle = '#6B1D2F';
    ctx.beginPath(); ctx.arc(58, 66, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '800 20px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('D.', 58, 74);
    ctx.textAlign = 'left';
  }
  ctx.fillStyle = '#f5ede3';
  ctx.font = '800 30px Arial, sans-serif';
  ctx.fillText('DESBY.', 96, 74);
  ctx.font = '500 10px Arial, sans-serif';
  ctx.save();
  try { ctx.letterSpacing = '2px'; } catch { /* ignore */ }
  ctx.fillStyle = 'rgba(245,237,227,0.55)';
  ctx.fillText('A R T I S A N S   V É R I F I É S', 96, 92);
  ctx.restore();

  // ===== Chip « Technicien certifié » top-right
  const chipW = 236, chipH = 34;
  ctx.save();
  ctx.fillStyle = '#F2A33A';
  ctx.beginPath();
  const r = chipH / 2, cx = W - 44 - chipW, cy = 48;
  ctx.roundRect(cx, cy, chipW, chipH, r);
  ctx.fill();
  ctx.fillStyle = '#241207';
  ctx.font = '800 15px Arial, sans-serif';
  ctx.textAlign = 'center';
  try { ctx.letterSpacing = '1.6px'; } catch { /* ignore */ }
  ctx.fillText('TECHNICIEN CERTIFIÉ', cx + chipW / 2, cy + 22);
  ctx.restore();
  ctx.textAlign = 'left';

  // ===== Photo de profil (cercle, anneau soleil)
  const px = 15, py = 118, prad = 118;
  ctx.save();
  ctx.beginPath();
  ctx.arc(px + prad, py + prad, prad, 0, Math.PI * 2);
  ctx.closePath();
  ctx.fillStyle = '#16294d';
  ctx.fill();
  if (avatarImg) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(px + prad, py + prad, prad - 6, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    // couvrir le cercle sans déformation
    const ar = avatarImg.width / avatarImg.height;
    let dw = (prad - 6) * 2, dh = dw;
    if (ar >= 1) dw = dh * ar; else dh = dw / ar;
    ctx.drawImage(avatarImg, px + prad - dw / 2, py + prad - dh / 2, dw, dh);
    ctx.restore();
  } else {
    // Initiales sur fond bordeaux
    ctx.fillStyle = '#6B1D2F';
    ctx.beginPath();
    ctx.arc(px + prad, py + prad, prad - 6, 0, Math.PI * 2);
    ctx.fill();
    const initials = `${(user?.first_name || '?')[0] || ''}${(user?.last_name || '')[0] || ''}`.toUpperCase();
    ctx.fillStyle = '#f5ede3';
    ctx.font = '800 84px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(initials, px + prad, py + prad + 28);
    ctx.textAlign = 'left';
  }
  // Anneau soleil
  ctx.strokeStyle = '#F2A33A';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(px + prad, py + prad, prad - 2, 0, Math.PI * 2);
  ctx.stroke();
  // Badge coche
  ctx.fillStyle = '#1F7A4D';
  ctx.beginPath();
  ctx.arc(px + prad + prad * 0.72, py + prad + prad * 0.72, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0b1a33';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(px + prad + prad * 0.72, py + prad + prad * 0.72, 30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(px + prad + prad * 0.72 - 12, py + prad + prad * 0.72 + 1);
  ctx.lineTo(px + prad + prad * 0.72 - 3, py + prad + prad * 0.72 + 10);
  ctx.lineTo(px + prad + prad * 0.72 + 14, py + prad + prad * 0.72 - 10);
  ctx.stroke();
  ctx.restore();

  // ===== Colonne droite
  const rx = 400;
  // eyebrow
  ctx.save();
  try { ctx.letterSpacing = '3px'; } catch { /* ignore */ }
  ctx.fillStyle = '#F2A33A';
  ctx.font = '800 13px Arial, sans-serif';
  ctx.fillText('C A R T E   D E S B Y', rx, 130);
  ctx.restore();

  // Nom (max 2 lignes)
  ctx.font = '800 40px Arial, sans-serif';
  ctx.fillStyle = '#f5ede3';
  const name = `${user?.first_name || ''} ${user?.last_name || ''}`.trim();
  const nameLines = wrapText(ctx, name, W - rx - 56);
  let ny = 168;
  for (const line of nameLines) {
    ctx.fillText(line, rx, ny);
    ny += 44;
  }

  // Rôle (métiers)
  const cats = (profile?.categories || []).map((c) => c.name).filter(Boolean);
  ctx.font = 'italic 500 17px Georgia, serif';
  ctx.fillStyle = '#e8c9a0';
  ctx.fillText(cats.length ? cats.slice(0, 3).join(' · ') : 'Technicien certifié', rx, ny + 8);

  // Diviseur dégradé soleil → transparent
  const div = ctx.createLinearGradient(rx, 0, rx + 320, 0);
  div.addColorStop(0, '#F2A33A');
  div.addColorStop(1, 'rgba(242,163,58,0)');
  ctx.fillStyle = div;
  ctx.fillRect(rx, ny + 22, 320, 3);

  // Infos (icônes dessinées)
  const rows = [
    { label: 'VILLE', value: user?.city || profile?.city || 'Abidjan' },
    { label: 'TÉLÉPHONE', value: user?.phone || '—' },
    { label: 'IDENTITÉ', value: `DB-${String(user?.id).padStart(6, '0')}` },
    { label: 'CERTIFICATION', value: 'KYC vérifié' },
  ];
  let ry = ny + 52;
  for (const row of rows) {
    ctx.font = '700 10px Arial, sans-serif';
    ctx.save();
    try { ctx.letterSpacing = '2px'; } catch { /* ignore */ }
    ctx.fillStyle = 'rgba(245,237,227,0.45)';
    ctx.fillText(row.label, rx, ry);
    ctx.restore();
    ctx.fillStyle = row.label === 'CERTIFICATION' ? '#43d98a' : '#f5ede3';
    ctx.font = row.label === 'IDENTITÉ' ? '800 18px "Courier New", monospace' : (row.label === 'CERTIFICATION' ? '700 15px Arial' : '700 15px Arial');
    ctx.fillText(row.value, rx, ry + 17);
    ry += 42;
  }

  // ===== Pied : QR + ligne d'accroche
  ctx.fillStyle = 'rgba(255,255,255,0.045)';
  ctx.fillRect(0, H - 92, W, 92);
  ctx.fillStyle = 'rgba(242,163,58,0.5)';
  ctx.fillRect(0, H - 92, W, 2);

  // QR sur pastille crème
  const qrSize = 96;
  const qrX = W - 60 - qrSize, qrY = H - 116;
  ctx.save();
  ctx.fillStyle = '#f5ede3';
  ctx.beginPath();
  ctx.roundRect(qrX - 10, qrY - 10, qrSize + 20, qrSize + 20, 14);
  ctx.fill();
  if (qrCanvas) ctx.drawImage(qrCanvas, qrX, qrY, qrSize, qrSize);
  ctx.restore();

  // Accroches pied gauche
  ctx.fillStyle = '#f5ede3';
  ctx.font = '800 16px Arial, sans-serif';
  ctx.fillText('Scannez-moi', 44, H - 48);
  ctx.font = '500 12px Arial, sans-serif';
  ctx.fillStyle = 'rgba(245,237,227,0.6)';
  ctx.fillText('Impossible de se tromper : vrai profil, vrai technicien.', 44, H - 28);
  ctx.save();
  try { ctx.letterSpacing = '1px'; } catch { /* ignore */ }
  ctx.fillStyle = '#F2A33A';
  ctx.font = '800 13px Arial, sans-serif';
  ctx.fillText('D E S B Y . C I', 44, H - 60);
  ctx.restore();
};

const DesbyCard = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [approved, setApproved] = useState(false);
  const [profile, setProfile] = useState(null);
  const canvasRef = useRef(null);
  const [png, setPng] = useState(null);
  const [rendering, setRendering] = useState(false);

  useEffect(() => {
    Promise.all([
      api.get('/kyc/status').then((r) => r.data).catch(() => ({ status: 'none' })),
      api.get('/artisans/' + (user?.id || 0)).then((r) => r.data).catch(() => ({ artisan: null })),
    ]).then(([kyc, pub]) => {
      setApproved((kyc?.status ?? kyc?.kyc_status) === 'approved');
      setProfile(pub?.artisan || null);
      setLoading(false);
    });
  }, [user?.id]);

  const renderCard = useCallback(async () => {
    if (!canvasRef.current) return;
    setRendering(true);
    const canvas = canvasRef.current;
    canvas.width = CARD_W;
    canvas.height = CARD_H;
    const ctx = canvas.getContext('2d');

    // Construire l'URL QR
    const url = `${window.location.origin}/artisans/${user?.id}`;
    const qrCanvas = document.createElement('canvas');
    try {
      await QRCode.toCanvas(qrCanvas, url, { errorCorrectionLevel: 'M', margin: 1, width: 96, color: { dark: '#101f3c', light: '#f5ede3' } });
    } catch { /* QR optionnel */ }

    const [logoImg, avatarImg] = await Promise.all([
      loadImage(logo),
      user?.avatar ? loadImage(user.avatar) : Promise.resolve(null),
    ]);

    drawCard(ctx, { user, profile, qrCanvas, logoImg, avatarImg });
    setPng(canvas.toDataURL('image/png'));
    setRendering(false);
  }, [user, profile]);

  useEffect(() => { if (!loading && approved) renderCard(); }, [loading, approved, renderCard]);

  const download = () => {
    if (!png) return;
    const a = document.createElement('a');
    a.href = png;
    a.download = `carte-desby-${user?.id || 'tech'}.png`;
    a.click();
  };

  const shareCard = async () => {
    if (!png) return;
    try {
      const res = await fetch(png);
      const blob = await res.blob();
      const file = new File([blob], `carte-desby-${user?.id}.png`, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Ma carte Desby', text: 'Voici ma carte Desby !' });
      } else {
        download();
      }
    } catch { download(); }
  };

  if (loading) return <div className="card max-w-full h-64 animate-pulse" />;

  if (!approved) {
    return (
      <div className="card text-center py-10">
        <i className="fa-solid fa-id-card-clip text-4xl text-navy/20 mb-3"></i>
        <h3 className="font-heading text-xl font-bold">Votre carte Desby</h3>
        <p className="text-sm text-navy/55 mt-2 max-w-md mx-auto">Elle sera créée automatiquement après validation de votre <strong>KYC</strong> (pièce d'identité + selfie). Elle servira de carte de visite avec QR code vérifié.</p>
      </div>
    );
  }

  return (
    <div className="card space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-heading text-xl font-bold"><i className="fa-solid fa-id-card text-bordeaux mr-2"></i>Ma carte Desby</h3>
          <p className="text-sm text-navy/55 mt-1">Générée après votre validation KYC. Le QR code ouvre votre profil public vérifié.</p>
        </div>
        <button onClick={shareCard} className="btn-outline !py-2 text-sm"><i className="fa-solid fa-share-nodes mr-1.5"></i>Partager</button>
      </div>

      {/* Aperçu */}
      <div className="rounded-2xl overflow-hidden border border-navy/10 shadow-card bg-navy">
        {png
          ? <img src={png} alt={`Carte Desby de ${user?.first_name} ${user?.last_name}`} className="w-full h-auto" />
          : <canvas ref={canvasRef} className="w-full h-auto" aria-hidden="true" />}
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-3">
        <button onClick={download} disabled={!png || rendering} className="btn-primary !py-3"><i className="fa-solid fa-download mr-2"></i>{rendering ? 'Génération…' : 'Télécharger la carte (PNG)'}</button>
        {rendering && <span className="text-xs text-navy/45"><i className="fa-solid fa-spinner animate-spin mr-1"></i>Rendu en cours…</span>}
        <p className="text-[11px] text-navy/40 ml-auto">Carte 1050 × 600 · prête pour l'impression 9 × 5,4 cm</p>
      </div>
      <canvas ref={canvasRef} className="hidden" aria-hidden="true" />
    </div>
  );
};

export default DesbyCard;
