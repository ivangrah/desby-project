import React, { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api, { errorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import keyMark from '../assets/key-navy.png';

const DOC_TYPES = [
  { key: 'cni', label: 'Carte Nationale d\'Identité', icon: 'fa-id-card', needsBack: true, desc: 'Recto et verso de votre CNI ivoirienne' },
  { key: 'passport', label: 'Passeport', icon: 'fa-passport', needsBack: false, desc: 'Page d\'identité de votre passeport' },
  { key: 'permis', label: 'Permis de conduire', icon: 'fa-car', needsBack: true, desc: 'Recto et verso de votre permis' },
  { key: 'attestation', label: 'Attestation d\'identité', icon: 'fa-file-lines', needsBack: false, desc: 'Document officiel avec photo' },
];

const STEPS = ['Type de document', 'Documents', 'Confirmation'];

// Les photos prises au téléphone pèsent souvent 4 à 12 Mo, alors que le serveur
// n'accepte que 2 Mo par image. On les redimensionne et les compresse dans le
// navigateur avant l'envoi : le dossier KYC passe sans erreur d'upload.
const MAX_UPLOAD_BYTES = 1.8 * 1024 * 1024; // marge sous la limite PHP de 2 Mo
const MAX_SOURCE_BYTES = 20 * 1024 * 1024; // taille maximale acceptée à la sélection

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('format')); };
    img.src = url;
  });
}

const canEncode = (canvas, type, quality) => new Promise((resolve) => canvas.toBlob(resolve, type, quality));

async function compressImage(file) {
  if (!file.type.startsWith('image/')) throw new Error('format');
  if (file.size > MAX_SOURCE_BYTES) throw new Error('source');

  // Les GIF ne sont pas acceptés par le serveur : on les laisse au contrôle de format.
  if (file.type === 'image/gif') return file;

  const img = await loadImage(file);

  // Redimensionnement : 2000 px sur le plus grand côté suffit pour lire un document.
  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;
  const scale = Math.min(1, 2000 / Math.max(width, height));
  width = Math.max(1, Math.round(width * scale));
  height = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  let quality = 0.85;
  let blob = null;

  for (let attempt = 0; attempt < 6; attempt += 1) {
    canvas.width = width;
    canvas.height = height;
    // Fond blanc : évite un fond noir si l'image d'origine a de la transparence.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    blob = await canEncode(canvas, 'image/jpeg', quality);
    if (blob && blob.size <= MAX_UPLOAD_BYTES) break;

    // Trop lourd : on baisse la qualité, puis on réduit encore les dimensions.
    if (quality > 0.55) {
      quality -= 0.1;
    } else {
      width = Math.max(1, Math.round(width * 0.8));
      height = Math.max(1, Math.round(height * 0.8));
    }
  }

  if (!blob) return file;
  // On garde l'original s'il est déjà plus léger (et sous la limite).
  if (file.size <= MAX_UPLOAD_BYTES && blob.size >= file.size) return file;

  const name = file.name.replace(/\.[^.]+$/, '') || 'document';
  return new File([blob], `${name}.jpg`, { type: 'image/jpeg', lastModified: Date.now() });
}

function FileDropZone({ label, hint, file, onFile, accept = 'image/*', required = true }) {
  const ref = useRef(null);
  const [drag, setDrag] = useState(false);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDrag(false);
    const f = e.dataTransfer?.files?.[0];
    if (f && f.type.startsWith('image/')) onFile(f);
  }, [onFile]);

  const preview = file ? URL.createObjectURL(file) : null;

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
      onDragLeave={() => setDrag(false)}
      onDrop={handleDrop}
      onClick={() => ref.current?.click()}
      className={`relative cursor-pointer rounded-2xl border-2 border-dashed transition-all duration-300 p-6 text-center group
        ${drag ? 'border-bordeaux bg-bordeaux-soft/30 scale-[1.02]' : file ? 'border-vert bg-vert-soft/20' : 'border-navy/15 hover:border-bordeaux hover:bg-bordeaux-soft/10'}`}
    >
      <input ref={ref} type="file" accept={accept} className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onFile(f); }} />

      {preview ? (
        <div className="space-y-3">
          <img src={preview} alt={label} className="h-32 mx-auto rounded-xl object-cover shadow-card" />
          <div className="flex items-center justify-center gap-2 text-vert text-sm font-bold">
            <i className="fa-solid fa-circle-check"></i>
            {file.name}
          </div>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onFile(null); }}
            className="text-xs text-red-500 hover:text-red-700 font-semibold"
          >
            <i className="fa-solid fa-trash mr-1"></i>Retirer
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="h-14 w-14 rounded-full bg-navy/5 mx-auto flex items-center justify-center group-hover:bg-bordeaux-soft transition-colors">
            <i className="fa-solid fa-cloud-arrow-up text-2xl text-navy/30 group-hover:text-bordeaux transition-colors"></i>
          </div>
          <p className="font-semibold text-sm text-navy">{label}{required && ' *'}</p>
          <p className="text-xs text-navy/45">{hint || 'Glissez-déposez ou cliquez pour sélectionner'}</p>
          <p className="text-xs text-navy/30">JPG, PNG ou WEBP · compressé automatiquement</p>
        </div>
      )}
    </div>
  );
}

export default function KycModal({ open, onClose, onSuccess }) {
  const toast = useToast();
  const [step, setStep] = useState(0);
  const [docType, setDocType] = useState(null);
  const [files, setFiles] = useState({ front: null, back: null, selfie: null });
  const [submitting, setSubmitting] = useState(false);

  const reset = () => { setStep(0); setDocType(null); setFiles({ front: null, back: null, selfie: null }); };

  const selectedDoc = DOC_TYPES.find((d) => d.key === docType);

  const canProceedStep1 = !!docType;
  const canProceedStep2 = files.front && (!selectedDoc?.needsBack || files.back) && files.selfie;

  const submit = async () => {
    setSubmitting(true);
    try {
      // Compression navigateur : garantit des images sous la limite serveur (2 Mo).
      let front = files.front;
      let back = files.back;
      let selfie = files.selfie;
      try {
        [front, back, selfie] = await Promise.all([
          front ? compressImage(front) : null,
          back ? compressImage(back) : null,
          selfie ? compressImage(selfie) : null,
        ]);
      } catch (err) {
        toast(
          err?.message === 'source'
            ? 'Cette image est trop lourde (20 Mo max). Choisissez une photo plus légère.'
            : 'Format d\'image non pris en charge. Utilisez une photo JPG, PNG ou WEBP.',
          'error'
        );
        return;
      }

      const list = [front, back, selfie].filter(Boolean);
      const tooBig = list.find((f) => f.size > 2 * 1024 * 1024);
      if (tooBig) {
        toast(`« ${tooBig.name} » reste trop lourde (max 2 Mo). Choisissez une autre photo.`, 'error');
        return;
      }

      // Refus précoce : images identiques ou trop petites/illisibles
      try {
        const buffers = await Promise.all(list.map((f) => f.arrayBuffer()));
        const sigs = buffers.map((b) => {
          const v = new Uint8Array(b);
          let h = 0;
          for (let i = 0; i < v.length; i += Math.max(1, Math.floor(v.length / 2048))) h = (h * 31 + v[i]) >>> 0;
          return `${v.length}:${h}`;
        });
        if (new Set(sigs).size !== sigs.length) {
          toast('Chaque image doit être différente (recto, verso et selfie ne peuvent pas être identiques).', 'error');
          return;
        }
        const dims = await Promise.all(list.map((f) => new Promise((resolve) => {
          const img = new Image();
          const url = URL.createObjectURL(f);
          img.onload = () => { URL.revokeObjectURL(url); resolve({ w: img.naturalWidth, h: img.naturalHeight }); };
          img.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
          img.src = url;
        })));
        if (dims.some((d) => !d || Math.min(d.w, d.h) < 400 || Math.max(d.w, d.h) < 600)) {
          toast('Une des photos est trop petite ou illisible. Utilisez une image nette d\'au moins 600 px sur le côté le plus long.', 'error');
          return;
        }
      } catch {
        // si la vérification navigateur échoue, le serveur validera
      }

      const fd = new FormData();
      fd.append('document_type', docType);
      fd.append('front', front);
      if (back) fd.append('back', back);
      if (selfie) fd.append('selfie', selfie);
      await api.post('/kyc/submit', fd);
      toast('Documents envoyés ! Votre vérification est en cours.');
      reset();
      onSuccess?.();
      onClose();
    } catch (err) {
      const status = err?.response?.status;
      toast(
        errorMessage(err, status === 429 ? 'Trop de tentatives. Patientez quelques minutes avant de réessayer.' : 'L\'envoi a échoué. Réessayez.'),
        'error'
      );
    } finally { setSubmitting(false); }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="bg-white rounded-3xl w-full max-w-xl shadow-elevated max-h-[90vh] flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="shrink-0 px-7 pt-7 pb-4">
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-4">
                  <img
                    src={keyMark}
                    alt=""
                    aria-hidden="true"
                    className="h-12 w-11 sm:h-14 sm:w-12 object-contain opacity-90 shrink-0"
                  />
                  <div>
                    <h3 className="font-heading text-2xl font-bold text-navy">Vérification d'identité</h3>
                    <p className="text-sm text-navy/50 mt-0.5">Sécurisez votre compte en quelques minutes</p>
                  </div>
                </div>
                <button onClick={() => { reset(); onClose(); }} className="h-10 w-10 rounded-full hover:bg-vert-soft transition-colors flex items-center justify-center" aria-label="Fermer">
                  <i className="fa-solid fa-xmark text-lg"></i>
                </button>
              </div>

              {/* Stepper */}
              <div className="flex items-center gap-2">
                {STEPS.map((s, i) => (
                  <React.Fragment key={s}>
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`shrink-0 h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-500
                        ${i < step ? 'bg-vert text-white' : i === step ? 'bg-bordeaux text-white scale-110 shadow-card' : 'bg-navy/5 text-navy/35'}`}>
                        {i < step ? <i className="fa-solid fa-check text-xs"></i> : i + 1}
                      </span>
                      <span className={`text-xs font-semibold hidden sm:block truncate transition-colors ${i === step ? 'text-navy' : 'text-navy/35'}`}>{s}</span>
                    </div>
                    {i < STEPS.length - 1 && (
                      <div className="flex-1 h-0.5 rounded-full bg-navy/5 overflow-hidden">
                        <motion.div
                          className="h-full bg-vert rounded-full"
                          initial={{ width: '0%' }}
                          animate={{ width: i < step ? '100%' : '0%' }}
                          transition={{ duration: 0.5 }}
                        />
                      </div>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto px-7 pb-4">
              <AnimatePresence mode="wait">
                {/* Step 1: Document type */}
                {step === 0 && (
                  <motion.div key="s0" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-3">
                    <p className="text-sm text-navy/60 mb-4">Choisissez le type de document que vous souhaitez soumettre :</p>
                    {DOC_TYPES.map((d) => (
                      <button
                        key={d.key}
                        onClick={() => setDocType(d.key)}
                        className={`w-full p-4 rounded-2xl border-2 text-left flex items-center gap-4 transition-all duration-300 group
                          ${docType === d.key ? 'border-bordeaux bg-bordeaux-soft/20 shadow-card' : 'border-navy/5 hover:border-navy/20 hover:bg-vert-pale'}`}
                      >
                        <span className={`h-12 w-12 rounded-xl flex items-center justify-center shrink-0 transition-all duration-300
                          ${docType === d.key ? 'bg-bordeaux text-white' : 'bg-navy/5 text-navy/40 group-hover:bg-bordeaux-soft group-hover:text-bordeaux'}`}>
                          <i className={`fa-solid ${d.icon} text-lg`}></i>
                        </span>
                        <div className="min-w-0">
                          <div className="font-heading font-bold text-sm">{d.label}</div>
                          <div className="text-xs text-navy/45 mt-0.5">{d.desc}</div>
                        </div>
                        {docType === d.key && (
                          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="ml-auto shrink-0 h-7 w-7 rounded-full bg-vert text-white flex items-center justify-center">
                            <i className="fa-solid fa-check text-xs"></i>
                          </motion.span>
                        )}
                      </button>
                    ))}
                  </motion.div>
                )}

                {/* Step 2: Upload documents */}
                {step === 1 && selectedDoc && (
                  <motion.div key="s1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
                    <p className="text-sm text-navy/60">Importez des photos réelles et lisibles de votre <strong>{selectedDoc.label}</strong> (pas de capture d’écran, pas d’image trouvée sur internet) ainsi qu’un selfie avec ce document.</p>

                    <div className={`grid ${selectedDoc.needsBack ? 'sm:grid-cols-2' : ''} gap-4`}>
                      <FileDropZone
                        label="Recto du document"
                        hint="Face avant avec votre photo"
                        file={files.front}
                        onFile={(f) => setFiles((p) => ({ ...p, front: f }))}
                      />
                      {selectedDoc.needsBack && (
                        <FileDropZone
                          label="Verso du document"
                          hint="Face arrière du document"
                          file={files.back}
                          onFile={(f) => setFiles((p) => ({ ...p, back: f }))}
                        />
                      )}
                    </div>

                    <FileDropZone
                      label="Selfie avec votre document"
                      hint="Tenez le document choisi à côté de votre visage (photo nette et lisible)"
                      file={files.selfie}
                      onFile={(f) => setFiles((p) => ({ ...p, selfie: f }))}
                      required={true}
                    />

                    <div className="bg-vert-soft/50 rounded-xl p-4 flex items-start gap-3">
                      <i className="fa-solid fa-shield-halved text-vert mt-0.5"></i>
                      <p className="text-xs text-navy/60 leading-relaxed">
                        Envoyez uniquement des photos réelles et lisibles du document sélectionné et un selfie vous montrant avec ce document. Les fichiers non conformes, illisibles ou suspects sont automatiquement refusés avant examen.
                      </p>
                    </div>
                  </motion.div>
                )}

                {/* Step 3: Confirmation */}
                {step === 2 && selectedDoc && (
                  <motion.div key="s2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-5">
                    <div className="bg-vert-pale rounded-2xl p-5 space-y-4">
                      <h4 className="font-heading font-bold flex items-center gap-2">
                        <i className="fa-solid fa-file-circle-check text-vert"></i>
                        Récapitulatif
                      </h4>
                      <div className="grid gap-3 text-sm">
                        <div className="flex items-center justify-between">
                          <span className="text-navy/50">Type de document</span>
                          <span className="font-bold">{selectedDoc.label}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-navy/50">Recto</span>
                          <span className="font-bold text-vert"><i className="fa-solid fa-circle-check mr-1"></i>{files.front?.name}</span>
                        </div>
                        {selectedDoc.needsBack && (
                          <div className="flex items-center justify-between">
                            <span className="text-navy/50">Verso</span>
                            <span className="font-bold text-vert"><i className="fa-solid fa-circle-check mr-1"></i>{files.back?.name}</span>
                          </div>
                        )}
                        <div className="flex items-center justify-between">
                          <span className="text-navy/50">Selfie avec document</span>
                          <span className="font-bold text-vert"><i className="fa-solid fa-circle-check mr-1"></i>{files.selfie?.name}</span>
                        </div>
                      </div>
                    </div>

                    {/* Preview grid */}
                    <div className="flex gap-3 overflow-x-auto pb-2">
                      {[files.front, files.back, files.selfie].filter(Boolean).map((f, i) => (
                        <img key={i} src={URL.createObjectURL(f)} alt="" className="h-24 w-24 rounded-xl object-cover shadow-card shrink-0" />
                      ))}
                    </div>

                    <div className="bg-sun-soft/50 rounded-xl p-4 flex items-start gap-3">
                      <i className="fa-solid fa-info-circle text-sun mt-0.5"></i>
                      <p className="text-xs text-navy/60 leading-relaxed">
                        En soumettant ces documents, vous confirmez qu'ils sont authentiques, qu'ils vous appartiennent et correspondent au type choisi. Les dossiers non conformes ou suspects sont refusés. La vérification prend généralement moins de 24 heures.
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Footer */}
            <div className="shrink-0 px-7 py-5 border-t border-navy/5 flex items-center gap-3">
              {step > 0 && (
                <button onClick={() => setStep((s) => s - 1)} className="btn-ghost !py-3 !px-5">
                  <i className="fa-solid fa-arrow-left mr-2"></i>Retour
                </button>
              )}
              <div className="flex-1"></div>
              {step < 2 ? (
                <button
                  onClick={() => setStep((s) => s + 1)}
                  disabled={step === 0 ? !canProceedStep1 : !canProceedStep2}
                  className="btn-primary !py-3 !px-7"
                >
                  Continuer<i className="fa-solid fa-arrow-right ml-2"></i>
                </button>
              ) : (
                <button
                  onClick={submit}
                  disabled={submitting}
                  className="btn-primary !py-3 !px-7"
                >
                  {submitting ? (
                    <><i className="fa-solid fa-spinner animate-spin mr-2"></i>Envoi en cours…</>
                  ) : (
                    <><i className="fa-solid fa-paper-plane mr-2"></i>Soumettre la vérification</>
                  )}
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
