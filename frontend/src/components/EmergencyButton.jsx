import React, { useState } from 'react';

export default function EmergencyButton({ fort }) {
  const [open, setOpen] = useState(false);
  if (!fort) return null;
  return <>
    <button type="button" onClick={() => setOpen(true)} className="fixed bottom-4 left-4 z-50 rounded-full bg-red-700 px-5 py-3 text-white font-bold shadow-xl" aria-label="Open emergency contacts">Emergency help</button>
    {open && <div role="dialog" aria-modal="true" aria-label="Emergency contacts" className="fixed inset-0 z-50 bg-black/80 p-4 flex items-center justify-center">
      <div className="w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-2xl bg-white p-6 text-gray-900">
        <div className="flex justify-between gap-3"><h2 className="text-2xl font-bold">Emergency contacts</h2><button onClick={() => setOpen(false)} className="rounded-lg border px-3 py-1" aria-label="Close contacts">Close</button></div>
        <p className="my-3 text-sm">For an emergency in India, call <a className="font-bold text-red-700 underline" href="tel:112">112</a>. Calling uses your phone service. This app does not dispatch rescue help.</p>
        {(fort.emergencyContacts || []).map((contact, index) => <div key={index} className="border-t py-3"><strong>{contact.type}: {contact.name}</strong><p><a className="text-red-700 underline font-bold" href={`tel:${String(contact.phone || '').replace(/[^\d+]/g, '')}`}>{contact.phone}</a></p></div>)}
      </div>
    </div>}
  </>;
}
