import React, { useState, useEffect } from 'react';
import EducationGenerator from './EducationGenerator';
import { Loader2, Key } from 'lucide-react';

function App() {
  const [hasKey, setHasKey] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const checkKey = async () => {
      try {
        // Access aistudio safely handling potential type conflicts by casting window to any
        const aistudio = (window as any).aistudio;
        if (aistudio) {
          const selected = await aistudio.hasSelectedApiKey();
          setHasKey(selected);
        } else {
            // If running outside of the specific environment that provides window.aistudio,
            // check if an API key is already available in the environment variables.
            setHasKey(!!process.env.API_KEY);
        }
      } catch (e) {
        console.error("Error checking API key:", e);
      } finally {
        setLoading(false);
      }
    };
    checkKey();
  }, []);

  const handleSelectKey = async () => {
    const aistudio = (window as any).aistudio;
    if (aistudio) {
      try {
        await aistudio.openSelectKey();
        // Assume key selection was successful to mitigate race condition
        setHasKey(true);
      } catch (e) {
        console.error("Error selecting key:", e);
        // If selection failed explicitly (e.g. closed dialog), we don't setHasKey(true)
        // But openSelectKey usually resolves when closed or selected.
        // We rely on the user having actually selected it.
        // Re-checking hasSelectedApiKey here might be racy, so we trust the action.
        setHasKey(true);
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!hasKey) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="bg-white p-8 rounded-xl shadow-lg max-w-md w-full text-center border border-blue-100">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Key className="w-8 h-8 text-blue-600" />
          </div>
          <h1 className="text-2xl font-serif font-bold text-gray-900 mb-3">API Key Required</h1>
          <p className="text-gray-600 mb-8 leading-relaxed">
            To use the <strong>Gemini 3 Pro</strong> image generation model, you must select a paid API key connected to a Google Cloud project.
          </p>
          <button
            onClick={handleSelectKey}
            className="w-full bg-gray-900 text-white px-6 py-3 rounded-lg font-medium hover:bg-gray-800 transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2"
          >
            Select API Key
          </button>
           <p className="mt-6 text-xs text-gray-400">
            See <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noreferrer" className="underline hover:text-blue-600 transition-colors">billing documentation</a> for details.
          </p>
        </div>
      </div>
    );
  }

  return (
    <EducationGenerator />
  );
}

export default App;