import React, { useRef } from 'react';
import { FaPhoneAlt } from 'react-icons/fa';

export default function EmergencyButton() {
  const dialog = useRef(null);
  const trigger = useRef(null);

  return <>
    <button ref={trigger} type="button" aria-haspopup="dialog" onClick={() => dialog.current.showModal()}
      className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-3 z-[60] inline-flex min-h-11 items-center gap-2 rounded-full border border-saffron/45 bg-[#171410] px-3 text-xs font-semibold text-[#fff3df] shadow-lg transition-colors hover:border-saffron hover:bg-[#2c2115] sm:left-4 sm:px-4 sm:text-sm">
      <FaPhoneAlt className="shrink-0 text-saffron" aria-hidden="true" /> Emergency help
    </button>
    <dialog ref={dialog} onClose={() => trigger.current?.focus()} aria-labelledby="emergency-title"
      className="m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-md rounded-3xl border border-saffron/35 bg-[#1b1713] p-5 text-white shadow-2xl backdrop:bg-black/80 sm:p-7">
      <form method="dialog" className="flex items-start justify-between gap-3">
        <h2 id="emergency-title" className="pt-2 font-cinematic text-xl font-bold">Emergency help</h2>
        <button autoFocus className="min-h-11 rounded-xl border border-white/20 px-4 font-bold">Close</button>
      </form>
      <p className="my-4 text-sm leading-relaxed text-gray-200">Call India's national emergency number for urgent help. Your phone needs cellular service. MahaFort Guide provides contact information only.</p>
      <a href="tel:112" className="flex min-h-12 items-center justify-center gap-3 rounded-xl bg-red-800 px-4 font-bold hover:bg-red-700"><FaPhoneAlt aria-hidden="true" /> Call 112</a>
    </dialog>
  </>;
}
