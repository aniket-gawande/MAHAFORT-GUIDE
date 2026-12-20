import React, { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { FaPhoneAlt } from 'react-icons/fa';

export default function EmergencyButton() {
  const { t } = useTranslation();
  const dialog = useRef(null);
  const trigger = useRef(null);

  return (
    <>
      <button
        ref={trigger}
        type="button"
        aria-haspopup="dialog"
        aria-label={t('emergency.ariaLabel')}
        title={t('emergency.ariaLabel')}
        onClick={() => dialog.current.showModal()}
        className="group fixed bottom-[104px] right-[34px] z-[60] inline-flex h-12 min-w-12 items-center justify-center rounded-full border border-red-400/40 bg-red-800/95 px-3 text-white shadow-[0_6px_20px_rgba(0,0,0,0.45)] backdrop-blur-md transition-all duration-200 hover:bg-red-700 hover:shadow-[0_8px_26px_rgba(220,38,38,0.45)] focus:outline-none focus:ring-2 focus:ring-red-400"
      >
        <FaPhoneAlt className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="max-w-0 overflow-hidden whitespace-nowrap text-xs font-bold opacity-0 transition-all duration-200 group-hover:ml-2 group-hover:max-w-[110px] group-hover:opacity-100 group-focus-visible:ml-2 group-focus-visible:max-w-[110px] group-focus-visible:opacity-100">
          {t('emergency.buttonLabel')}
        </span>
      </button>

      <dialog
        ref={dialog}
        onClose={() => trigger.current?.focus()}
        aria-labelledby="emergency-title"
        className="m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-md rounded-3xl border border-red-500/40 bg-[#211715] p-5 text-white shadow-2xl backdrop:bg-black/80 sm:p-7"
      >
        <form method="dialog" className="flex items-start justify-between gap-3">
          <h2 id="emergency-title" className="pt-2 font-cinematic text-xl font-bold">
            {t('emergency.title')}
          </h2>
          <button autoFocus className="min-h-11 rounded-xl border border-white/20 px-4 font-bold">
            {t('emergency.close')}
          </button>
        </form>
        <p className="my-4 text-sm leading-relaxed text-gray-200">
          {t('emergency.description')}
        </p>
        <a
          href="tel:112"
          className="flex min-h-12 items-center justify-center gap-3 rounded-xl bg-red-800 px-4 font-bold hover:bg-red-700"
        >
          <FaPhoneAlt aria-hidden="true" /> {t('emergency.callButton')}
        </a>
      </dialog>
    </>
  );
}
