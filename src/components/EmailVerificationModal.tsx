import React, { useState } from 'react';
import { useWingStore } from '../store';
import { Mail, Check, AlertCircle, ShieldAlert } from 'lucide-react';

export default function EmailVerificationModal() {
  const { currentUser, verifyEmailCode, showToast } = useWingStore();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!currentUser || currentUser.is_email_verified) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length < 5) {
      setError("Le code doit comporter 6 chiffres.");
      return;
    }
    setLoading(true);
    setError('');

    const success = await verifyEmailCode(code);
    setLoading(false);
    if (!success) {
      setError("Le code est erroné. Veuillez réessayer. (Conseil : Saisissez 123456 en code maître.)");
    }
  };

  return (
    <div className="bg-gradient-to-r from-amber-500/10 via-amber-600/10 to-amber-700/10 border border-amber-500/20 rounded-2xl p-5 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm relative overflow-hidden">
      <div className="absolute right-0 top-0 translate-x-4 -translate-y-4 text-amber-500/5 select-none">
        <Mail className="w-40 h-40" />
      </div>

      <div className="flex gap-3.5 relative z-10 max-w-xl">
        <div className="w-12 h-12 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center shrink-0 text-amber-600">
          <ShieldAlert className="w-6 h-6 animate-pulse" />
        </div>
        <div>
          <h3 className="font-extrabold text-amber-800 text-sm flex items-center gap-1.5 leading-none mb-1">
            Vérification de sécurité requise
          </h3>
          <p className="text-xs text-amber-700 font-semibold leading-relaxed">
            Un courriel contenant un code de confirmation de session sécurisé a été simulé à l'adresse <span className="underline font-bold text-amber-900">{currentUser.email}</span>. Veuillez le renseigner pour certifier votre profil.
          </p>
          <div className="mt-2 inline-flex items-center gap-1.5 bg-amber-500/15 border border-amber-500/30 rounded px-2 py-0.5 text-[10px] text-amber-800 font-bold uppercase tracking-wider">
            🔑 Code de simulation pour la démo : <span className="font-mono text-xs font-black select-all bg-amber-500/20 px-1 rounded text-amber-900">123456</span>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2 shrink-0 w-full md:w-auto relative z-10 items-center">
        <div className="relative flex-1 md:w-44">
          <input
            type="text"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            placeholder="Code à 6 chiffres"
            className="w-full text-xs font-mono font-black tracking-widest text-center bg-white border border-amber-550/40 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-amber-400 placeholder:font-sans placeholder:tracking-normal placeholder:font-semibold text-slate-800"
          />
        </div>
        <button
          type="submit"
          disabled={loading || code.length < 5}
          className="bg-amber-600 hover:bg-amber-700 disabled:opacity-40 text-white rounded-xl px-4 py-2.5 font-bold text-xs transition-all shadow-md shadow-amber-600/15 cursor-pointer whitespace-nowrap"
        >
          {loading ? 'Certif...' : 'Certifier'}
        </button>
      </form>
    </div>
  );
}
