import React from 'react';
import useScanFeature from '@/lib/hooks/useScanFeature';

export default function SettingsPage() {
  const [scanEnabled, setScanEnabled] = useScanFeature();

  return (
    <div className="max-w-xl mx-auto p-4">
      <h1 className="text-2xl font-bold mb-6">Settings</h1>
      <section className="mb-8">
        <h2 className="text-lg font-semibold mb-2">Profile</h2>
        {/* Add profile fields here, e.g. name, email, etc. */}
        <div className="bg-gray-50 rounded p-4 border text-gray-500">Profile fields go here.</div>
      </section>
      <section>
        <h2 className="text-lg font-semibold mb-2">Experimental features</h2>
        <div className="flex items-center justify-between bg-gray-50 rounded p-4 border">
          <span>Enable receipt scan</span>
          <label className="inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              className="form-checkbox h-5 w-5 text-blue-600"
              checked={scanEnabled}
              onChange={e => setScanEnabled(e.target.checked)}
            />
            <span className="ml-2">{scanEnabled ? 'On' : 'Off'}</span>
          </label>
        </div>
      </section>
    </div>
  );
}
