
import React, { useState, useEffect } from 'react';
import { DataService } from '../services/dataService';
import { Roster, Event } from '../types';
import ImageUpload from '../components/ImageUpload';
import { Database, Upload, AlertCircle, CheckCircle, Image as ImageIcon, Cloud, Eye, EyeOff, Youtube, BrainCircuit, Loader2, List } from 'lucide-react';

const SettingsPage: React.FC = () => {
  const [jsonInput, setJsonInput] = useState('');
  const [importType, setImportType] = useState<'roster' | 'events'>('roster');
  const [status, setStatus] = useState<{ type: 'idle' | 'loading' | 'success' | 'error', msg: string }>({ type: 'idle', msg: '' });
  
  const [logoUrl, setLogoUrl] = useState('');
  const [imgbbKey, setImgbbKey] = useState('');
  const [openaiKey, setOpenaiKey] = useState('');
  const [xaiKey, setXaiKey] = useState('');
  const [segmentTypes, setSegmentTypes] = useState('');
  const [googleClientId, setGoogleClientId] = useState('');
  const [showImgbb, setShowImgbb] = useState(false);
  const [showOpenai, setShowOpenai] = useState(false);
  const [showXai, setShowXai] = useState(false);
  const [healthStatus, setHealthStatus] = useState<'checking' | 'ok' | 'error'>('checking');
  const [dbStatus, setDbStatus] = useState<{ connected: boolean, initialized: boolean }>({ connected: false, initialized: false });

  useEffect(() => {
    const checkHealth = async () => {
      try {
        const res = await fetch('/api/health');
        const data = await res.json();
        if (data.status === 'ok') setHealthStatus('ok');
        else setHealthStatus('error');
      } catch (e) {
        setHealthStatus('error');
      }
    };
    checkHealth();

    const checkDb = async () => {
      try {
        const settings = await DataService.getSettings();
        // If we can fetch settings, we are connected
        setDbStatus({ 
          connected: true, 
          initialized: !!import.meta.env.VITE_SUPABASE_URL || !!process.env.VITE_SUPABASE_URL 
        });
      } catch (e) {
        setDbStatus({ 
          connected: false, 
          initialized: !!import.meta.env.VITE_SUPABASE_URL || !!process.env.VITE_SUPABASE_URL 
        });
      }
    };
    checkDb();
  }, []);

  useEffect(() => {
     const loadSettings = async () => {
         const settings = await DataService.getSettings();
         setLogoUrl(settings.logo_url || '');
         setImgbbKey(settings.imgbb_key || '');
         setOpenaiKey(settings.openai_api_key || '');
         setXaiKey(settings.xai_api_key || '');
         setGoogleClientId(settings.google_client_id || '');
         setSegmentTypes(settings.segment_types || '');
     };
     loadSettings();
  }, []);

  const handleSaveBranding = async () => {
     try {
         const cleanImgbbKey = imgbbKey ? imgbbKey.replace(/\s+/g, '').replace(/^["']+|["']+$/g, '') : '';
         const cleanOpenaiKey = openaiKey ? openaiKey.trim() : '';
         const cleanXaiKey = xaiKey ? xaiKey.trim() : '';
         const cleanGoogleKey = googleClientId ? googleClientId.trim() : '';
         const cleanSegmentTypes = segmentTypes ? segmentTypes.trim() : '';

         setImgbbKey(cleanImgbbKey);
         setOpenaiKey(cleanOpenaiKey);
         setXaiKey(cleanXaiKey);
         setGoogleClientId(cleanGoogleKey);
         setSegmentTypes(cleanSegmentTypes);

         await DataService.saveSettings({
             logo_url: logoUrl?.trim(),
             imgbb_key: cleanImgbbKey,
             openai_api_key: cleanOpenaiKey,
             xai_api_key: cleanXaiKey,
             google_client_id: cleanGoogleKey,
             segment_types: cleanSegmentTypes
         });
         
         setStatus({ type: 'success', msg: 'Settings saved to database!' });
         setTimeout(() => setStatus({ type: 'idle', msg: '' }), 3000);
     } catch (e: any) {
         setStatus({ type: 'error', msg: `Save failed: ${e.message}` });
     }
  };

  // Improved helper to extract string from potential WP object or array
  const getString = (val: any, fallback = ''): string => {
    if (val === null || val === undefined) return fallback;
    if (typeof val === 'string') return val;
    if (typeof val === 'number') return String(val);
    if (Array.isArray(val)) return val.map(v => getString(v)).join(', ');
    if (typeof val === 'object' && val.rendered) return getString(val.rendered, fallback);
    return fallback;
  };

  const handleImport = async () => {
    if (!jsonInput) return;
    setStatus({ type: 'loading', msg: 'Parsing JSON...' });
    try {
      const rawData = JSON.parse(jsonInput);
      if (!Array.isArray(rawData)) throw new Error("JSON must be an array of objects.");
      setStatus({ type: 'loading', msg: `Importing ${rawData.length} items to ${importType}...` });
      let successCount = 0;
      if (importType === 'roster') {
        for (const item of rawData) {
          const wrestler: Roster = {
            id: crypto.randomUUID(),
            name: getString(item.post_title || item.name, 'Unknown'),
            biography: getString(item.post_content || item.description),
            nicknames: getString(item.nicknames || item.meta?.nicknames),
            height: getString(item.height || item.meta?.height),
            weight: getString(item.weight || item.meta?.weight),
            from_location: getString(item.hometown || item.meta?.hometown),
            finisher: getString(item.finisher || item.meta?.finisher),
            image_link: getString(item.image_url || item.guid), 
          };
          await DataService.addRoster(wrestler);
          successCount++;
        }
      } else if (importType === 'events') {
        for (const item of rawData) {
          const showNumStr = getString(item.show_number || item.meta?.show_number, '0');
          const showNum = parseInt(showNumStr);
          const subtitle = getString(item.subtitle || item.meta?.subtitle || item.post_title, 'Untitled');
          const event: Event = {
            id: crypto.randomUUID(),
            show_number: isNaN(showNum) ? 0 : showNum,
            subtitle: subtitle,
            title: `BBW Show ${showNum}: ${subtitle}`,
            date: getString(item.post_date, new Date().toISOString().split('T')[0]),
            description: getString(item.post_content),
            participant_ids: []
          };
          await DataService.addEvent(event);
          successCount++;
        }
      }
      setStatus({ type: 'success', msg: `Successfully imported ${successCount} items into ${importType}!` });
      setJsonInput('');
    } catch (error: any) {
      console.error(error);
      const msg = error instanceof Error ? error.message : JSON.stringify(error);
      setStatus({ type: 'error', msg: `Import failed: ${msg}` });
    }
  };

  const handleSeed = async () => {
    if (!confirm('This will populate your database with initial sample data. Existing records might be overwritten. Continue?')) return;
    setStatus({ type: 'loading', msg: 'Seeding database...' });
    try {
      const success = await DataService.seedDatabase();
      if (success) {
        setStatus({ type: 'success', msg: 'Database seeded successfully!' });
      } else {
        setStatus({ type: 'error', msg: 'Seeding failed. Check console for details.' });
      }
    } catch (e: any) {
      setStatus({ type: 'error', msg: `Seeding error: ${e.message}` });
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-20">
      <div className="mb-6 flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">System Settings</h2>
          <p className="text-gray-500 text-sm">Manage database connections, branding, and API keys.</p>
        </div>
        <div className="flex gap-2">
          <div className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest flex items-center gap-1.5 ${
            dbStatus.initialized ? (dbStatus.connected ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700') : 'bg-red-100 text-red-700'
          }`}>
            <div className={`w-1.5 h-1.5 rounded-full ${
              dbStatus.initialized ? (dbStatus.connected ? 'bg-green-500' : 'bg-amber-500') : 'bg-red-500'
            }`} />
            Supabase: {dbStatus.initialized ? (dbStatus.connected ? 'Connected' : 'Auth Error') : 'Not Configured'}
          </div>
        </div>
      </div>
      
      {/* Database Utilities */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-6 border-b border-gray-100 bg-gray-50">
             <h3 className="font-bold text-lg flex items-center gap-2 text-slate-800">
               <Database size={20} className="text-emerald-600" />
               Database Utilities
             </h3>
          </div>
          <div className="p-6 space-y-4">
              <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg flex gap-3">
                <AlertCircle className="text-blue-600 shrink-0" size={20} />
                <div className="text-sm text-blue-800">
                  <p className="font-bold">Initial Setup</p>
                  <p>If this is a fresh database, you can seed it with initial roster, events, and matches to get started quickly.</p>
                </div>
              </div>
              <div className="flex justify-end">
                   <button 
                    onClick={handleSeed} 
                    disabled={status.type === 'loading' || !dbStatus.initialized}
                    className="bg-emerald-600 text-white px-6 py-2 rounded hover:bg-emerald-700 font-bold text-sm flex items-center gap-2 disabled:opacity-50"
                   >
                     {status.type === 'loading' ? <Loader2 className="animate-spin" size={16} /> : <Database size={16} />}
                     Seed Initial Data
                   </button>
              </div>
          </div>
      </div>

      {/* External AI Providers */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-6 border-b border-gray-100 bg-gray-50">
             <h3 className="font-bold text-lg flex items-center gap-2 text-slate-800">
               <BrainCircuit size={20} className="text-purple-600" />
               External AI Engine Keys
             </h3>
             <p className="text-sm text-gray-500 mt-1">
               Provide keys to use native ChatGPT or Grok. If left blank, these models will fall back to **Gemini 2.5 Flash Lite** (highest free quota).
             </p>
          </div>
          <div className="p-6 space-y-6">
              {/* OpenAI Key */}
              <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">OpenAI API Key (ChatGPT)</label>
                  <div className="relative">
                      <input 
                         type={showOpenai ? "text" : "password"}
                         className="w-full border border-gray-300 rounded-md p-2 pr-10 focus:ring-2 focus:ring-red-500 outline-none font-mono text-sm"
                         placeholder="sk-..."
                         value={openaiKey}
                         onChange={(e) => setOpenaiKey(e.target.value)}
                      />
                      <button type="button" onClick={() => setShowOpenai(!showOpenai)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                          {showOpenai ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                  </div>
              </div>

              {/* X.AI Key */}
              <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">X.AI API Key (Grok)</label>
                  <div className="relative">
                      <input 
                         type={showXai ? "text" : "password"}
                         className="w-full border border-gray-300 rounded-md p-2 pr-10 focus:ring-2 focus:ring-red-500 outline-none font-mono text-sm"
                         placeholder="xai-..."
                         value={xaiKey}
                         onChange={(e) => setXaiKey(e.target.value)}
                      />
                      <button type="button" onClick={() => setShowXai(!showXai)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                          {showXai ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                  </div>
              </div>
          </div>
      </div>

      {/* Segment Management */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-6 border-b border-gray-100 bg-gray-50">
             <h3 className="font-bold text-lg flex items-center gap-2 text-slate-800">
               <List size={20} className="text-blue-600" />
               Segment Configuration
             </h3>
          </div>
          <div className="p-6 space-y-4">
              <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Custom Segment Types</label>
                  <p className="text-xs text-gray-500 mb-3">Enter segment types separated by commas. These will appear in the "Add Segment" dropdown.</p>
                  <textarea 
                    className="w-full border border-gray-300 rounded-md p-3 focus:ring-2 focus:ring-red-500 outline-none text-sm h-32"
                    placeholder="Opening Promo, Backstage Interview, In-Ring Brawl..."
                    value={segmentTypes}
                    onChange={(e) => setSegmentTypes(e.target.value)}
                  />
              </div>
              <div className="flex justify-end">
                   <button onClick={handleSaveBranding} className="bg-slate-900 text-white px-6 py-2 rounded hover:bg-slate-800 font-bold text-sm">Save Segment Config</button>
              </div>
          </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-6 border-b border-gray-100 bg-gray-50">
             <h3 className="font-bold text-lg flex items-center gap-2 text-slate-800">
               <ImageIcon size={20} className="text-red-600" />
               Assets & Hosting
             </h3>
          </div>
          <div className="p-6 space-y-6">
              <div>
                  <ImageUpload label="Default Brand Logo URL" currentImage={logoUrl} onImageChange={setLogoUrl} aspectRatio="square" />
              </div>
              <hr className="border-gray-100" />
              <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                      <Cloud size={16} /> ImgBB API Key
                  </label>
                  <div className="relative">
                      <input 
                         type={showImgbb ? "text" : "password"}
                         className="w-full border border-gray-300 rounded-md p-2 pr-10 focus:ring-2 focus:ring-red-500 outline-none font-mono text-sm"
                         placeholder="ImgBB Key"
                         value={imgbbKey}
                         onChange={(e) => setImgbbKey(e.target.value)}
                      />
                      <button type="button" onClick={() => setShowImgbb(!showImgbb)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                          {showImgbb ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                  </div>
              </div>
              <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2"><Youtube size={16} /> Google Client ID</label>
                  <input type="text" className="w-full border border-gray-300 rounded-md p-2 focus:ring-2 focus:ring-red-500 outline-none font-mono text-sm" value={googleClientId} onChange={(e) => setGoogleClientId(e.target.value)} />
              </div>
              <div className="flex justify-end">
                   <button onClick={handleSaveBranding} className="bg-slate-900 text-white px-6 py-2 rounded hover:bg-slate-800 font-bold text-sm">Save Settings</button>
              </div>
          </div>
      </div>

      {/* Image Migration Section */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-6 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
           <div>
             <h3 className="font-bold text-lg flex items-center gap-2 text-slate-800">
               <ImageIcon size={20} className="text-indigo-600" />
               ImgBB to Local Migration
             </h3>
             <p className="text-sm text-gray-500 mt-1">
               Move all your ImgBB hosted images to local storage. They will be converted to WebP (80% quality) and organized into subfolders.
             </p>
           </div>
           <div className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest flex items-center gap-1.5 ${
             healthStatus === 'ok' ? 'bg-green-100 text-green-700' : 
             healthStatus === 'error' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-500'
           }`}>
             <div className={`w-1.5 h-1.5 rounded-full ${
               healthStatus === 'ok' ? 'bg-green-500' : 
               healthStatus === 'error' ? 'bg-red-500' : 'bg-gray-400 animate-pulse'
             }`} />
             API {healthStatus === 'ok' ? 'Online' : healthStatus === 'error' ? 'Offline' : 'Checking'}
           </div>
        </div>
        <div className="p-6 space-y-4">
          <div className="bg-amber-50 border border-amber-200 p-4 rounded-lg flex gap-3">
            <AlertCircle className="text-amber-600 shrink-0" size={20} />
            <div className="text-sm text-amber-800">
              <p className="font-bold">Important Migration Info</p>
              <p>This will scan your database for ImgBB links, download them, convert them to WebP, save them to the local <code>/public/images</code> folder, and update your database with the new local paths.</p>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <button
              onClick={async () => {
                if (!confirm('Are you sure you want to start the migration? This will update your database records.')) return;
                setStatus({ type: 'loading', msg: 'Migrating images...' });
                try {
                  const res = await fetch('/api/migrate-images', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      supabaseUrl: import.meta.env.VITE_SUPABASE_URL,
                      supabaseKey: import.meta.env.VITE_SUPABASE_ANON_KEY
                    })
                  });
                  const data = await res.json();
                  if (data.success) {
                    setStatus({ type: 'success', msg: `Migration successful! Migrated ${data.migrated.length} images.` });
                    alert(`Migration successful! Migrated ${data.migrated.length} images.\n\n${data.migrated.join('\n')}`);
                  } else {
                    setStatus({ type: 'error', msg: `Migration failed: ${data.error}` });
                  }
                } catch (err: any) {
                  setStatus({ type: 'error', msg: `Error: ${err.message}` });
                }
              }}
              disabled={status.type === 'loading'}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-6 rounded-lg transition-colors flex items-center justify-center gap-2 shadow-md disabled:opacity-50"
            >
              {status.type === 'loading' ? <Loader2 className="animate-spin" size={20} /> : <Upload size={20} />}
              Start ImgBB to Local Migration
            </button>
          </div>
        </div>
      </div>

      {/* Backup & Export Section */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-6 border-b border-gray-100 bg-gray-50">
           <h3 className="font-bold text-lg flex items-center gap-2 text-slate-800">
             <Cloud size={20} className="text-amber-600" />
             Backup & Export
           </h3>
           <p className="text-sm text-gray-500 mt-1">
             Download your local data and media assets for offline backup.
           </p>
        </div>
        <div className="p-6 space-y-4">
          <div className="flex flex-col gap-4">
            <button
              onClick={() => {
                window.location.href = '/api/admin/export-images';
              }}
              className="bg-amber-600 hover:bg-amber-700 text-white font-bold py-3 px-6 rounded-lg transition-colors flex items-center justify-center gap-2 shadow-md"
            >
              <ImageIcon size={20} />
              Download All Local Images (ZIP)
            </button>
            <p className="text-xs text-gray-400 text-center italic">
              Note: This exports all files in the <code>/public/images</code> directory.
            </p>
          </div>
        </div>
      </div>

      {/* WordPress Import */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-6 border-b border-gray-100 bg-gray-50">
           <h3 className="font-bold text-lg flex items-center gap-2 text-slate-800">
             <Database size={20} className="text-red-600" />
             WordPress Pods Import
           </h3>
        </div>
        <div className="p-6 space-y-6">
          <div className="flex gap-4">
            <button onClick={() => setImportType('roster')} className={`flex-1 py-3 px-4 rounded-lg border-2 text-center font-bold ${importType === 'roster' ? 'border-red-600 bg-red-50 text-red-700' : 'border-gray-200 text-gray-500'}`}>Import Roster</button>
            <button onClick={() => setImportType('events')} className={`flex-1 py-3 px-4 rounded-lg border-2 text-center font-bold ${importType === 'events' ? 'border-red-600 bg-red-50 text-red-700' : 'border-gray-200 text-gray-500'}`}>Import Events</button>
          </div>
          <textarea className="w-full h-48 border border-gray-300 rounded-lg p-4 font-mono text-xs focus:ring-2 focus:ring-red-500 outline-none" placeholder="Paste JSON array here..." value={jsonInput} onChange={(e) => setJsonInput(e.target.value)} />
          <div className="flex justify-end">
            <button onClick={handleImport} disabled={status.type === 'loading' || !jsonInput} className="flex items-center gap-2 bg-slate-900 text-white px-8 py-3 rounded-lg hover:bg-slate-800 font-bold transition-colors">
              <Upload size={18} /> Start Import
            </button>
          </div>
        </div>
      </div>
      {status.msg && (
          <div className={`fixed bottom-8 right-8 p-4 rounded-lg shadow-2xl flex items-center gap-3 animate-in slide-in-from-right-10 border-2 ${status.type === 'success' ? 'bg-green-50 border-green-500 text-green-700' : status.type === 'error' ? 'bg-red-50 border-red-500 text-red-700' : 'bg-blue-50 border-blue-500 text-blue-700'}`}>
              {status.type === 'success' ? <CheckCircle /> : status.type === 'error' ? <AlertCircle /> : <Loader2 className="animate-spin" />}
              <span className="font-bold">{status.msg}</span>
          </div>
      )}
    </div>
  );
};

export default SettingsPage;
