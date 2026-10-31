import React, { useEffect, useState } from 'react';
import api, { errorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Skeleton } from '../ui/Skeleton';

const STATUS = {
  completed: ['Payée', 'bg-vert-soft text-vert'],
  pending: ['En attente', 'bg-sun-soft text-navy'],
  failed: ['Échouée', 'bg-red-50 text-red-600'],
  refunded: ['Remboursée', 'bg-navy/10 text-navy'],
};

// Télécharge un PDF protégé (le jeton d'authentification est requis, un simple lien ne suffit pas)
export const downloadPdf = async (url, filename, params) => {
  const res = await api.get(url, { responseType: 'blob', params });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(res.data);
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 2000);
};

export default function InvoiceList() {
  const toast = useToast();
  const [items, setItems] = useState(null);
  const [downloading, setDownloading] = useState(null);

  useEffect(() => { api.get('/invoices').then((r) => setItems(r.data.invoices)).catch(() => setItems([])); }, []);

  const download = async (inv) => {
    setDownloading(inv.id);
    try {
      await downloadPdf(`/invoices/${inv.id}/pdf`, `${inv.invoice_number || 'facture'}.pdf`);
    } catch (e) {
      toast(errorMessage(e, 'Téléchargement impossible.'), 'error');
    } finally { setDownloading(null); }
  };

  return (
    <div className="card">
      <h4 className="font-heading font-bold text-lg mb-4">Mes factures</h4>
      {items === null ? <div className="space-y-3"><Skeleton className="h-12" /><Skeleton className="h-12" /></div> : items.length === 0 ? (
        <p className="text-sm text-navy/45 py-6 text-center">Aucune facture pour le moment. Elles apparaîtront ici après votre premier paiement.</p>
      ) : (
        <div className="divide-y divide-navy/5">
          {items.map((i) => {
            const [label, cls] = STATUS[i.status] || [i.status, 'bg-vert-soft'];
            const hasInvoice = ['completed', 'refunded'].includes(i.status);
            return (
              <div key={i.id} className="flex flex-wrap items-center gap-3 py-3.5">
                <span className="h-10 w-10 rounded-xl bg-vert-soft text-vert flex items-center justify-center"><i className="fa-solid fa-file-invoice"></i></span>
                <div className="flex-1 min-w-[140px]">
                  <div className="font-semibold text-sm capitalize">Abonnement {i.plan}</div>
                  <div className="text-xs text-navy/45">{i.invoice_number || i.reference} · {new Date(i.paid_at || i.created_at).toLocaleDateString('fr-FR')}</div>
                </div>
                <span className="font-bold text-sm">{Number(i.amount).toLocaleString('fr-FR')} FCFA</span>
                <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${cls}`}>{label}</span>
                {hasInvoice && (
                  <button onClick={() => download(i)} disabled={downloading === i.id} className="btn-outline !py-1.5 !px-3.5 text-xs">
                    <i className={`fa-solid ${downloading === i.id ? 'fa-spinner animate-spin' : 'fa-download'}`}></i> PDF
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
