import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  clearStaffToken,
  createExhibit,
  deleteExhibit,
  fetchAnalyticsSummary,
  fetchExhibitList,
  getStaffToken,
} from '../services/api';

const API_BASE = ''; // Uses Vite proxy so it works across the local network

const EMPTY_FORM = {
  id: '',
  category: '',
  image: '',
  enTitle: '',
  enDesc: '',
  enFact: '',
  hiTitle: '',
  hiDesc: '',
  mrTitle: '',
  mrDesc: '',
};

export default function QRManagementPage() {
  const navigate = useNavigate();

  const [exhibits, setExhibits]       = useState([]);
  const [loading, setLoading]         = useState(true);
  const [error, setError]             = useState(null);
  const [baseUrl, setBaseUrl]         = useState(window.location.origin);
  const [customUrl, setCustomUrl]     = useState('');
  const [useCustom, setUseCustom]     = useState(false);
  const [downloading, setDownloading] = useState({});

  // Staff Analytics & CMS State
  const [analytics, setAnalytics]       = useState(null);
  const [analyticsErr, setAnalyticsErr] = useState('');
  const [showAddForm, setShowAddForm]   = useState(false);
  const [form, setForm]                 = useState(EMPTY_FORM);
  const [formMsg, setFormMsg]           = useState({ type: '', text: '' });

  const effectiveUrl = useCustom && customUrl.trim()
    ? customUrl.trim().replace(/\/$/, '')
    : baseUrl;

  const loadExhibits = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchExhibitList();
      setExhibits(data.exhibits || []);
    } catch (err) {
      setError(err.message || 'Backend not reachable');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadAnalytics = useCallback(async () => {
    if (!getStaffToken()) {
      navigate('/login', { replace: true });
      return;
    }
    setAnalyticsErr('');
    try {
      const summary = await fetchAnalyticsSummary();
      setAnalytics(summary);
    } catch (err) {
      setAnalyticsErr(err.message);
      if (!getStaffToken()) {
        navigate('/login', { replace: true });
      }
    }
  }, [navigate]);

  useEffect(() => {
    let active = true;
    fetchExhibitList()
      .then((data) => {
        if (active) setExhibits(data.exhibits || []);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Backend not reachable');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!getStaffToken()) {
      navigate('/login', { replace: true });
      return;
    }
    let active = true;
    fetchAnalyticsSummary()
      .then((summary) => {
        if (active) {
          setAnalyticsErr('');
          setAnalytics(summary);
        }
      })
      .catch((err) => {
        if (active) {
          setAnalyticsErr(err.message);
          if (!getStaffToken()) navigate('/login', { replace: true });
        }
      });
    return () => { active = false; };
  }, [navigate]);

  function handleLogout() {
    clearStaffToken();
    navigate('/login', { replace: true });
  }

  async function handleCreateExhibit(e) {
    e.preventDefault();
    setFormMsg({ type: '', text: '' });
    const content = {
      en: {
        title: form.enTitle.trim(),
        description: form.enDesc.trim(),
        ...(form.enFact.trim() ? { funFact: form.enFact.trim() } : {}),
      },
    };
    if (form.hiTitle.trim() && form.hiDesc.trim()) {
      content.hi = { title: form.hiTitle.trim(), description: form.hiDesc.trim() };
    }
    if (form.mrTitle.trim() && form.mrDesc.trim()) {
      content.mr = { title: form.mrTitle.trim(), description: form.mrDesc.trim() };
    }

    try {
      await createExhibit({
        id: form.id.trim(),
        image: form.image.trim() || null,
        category: form.category.trim() || null,
        content,
      });
      setForm(EMPTY_FORM);
      setShowAddForm(false);
      setFormMsg({ type: 'ok', text: 'Exhibit created and saved to SQLite database.' });
      await loadExhibits();
    } catch (err) {
      setFormMsg({ type: 'err', text: err.message });
      if (!getStaffToken()) navigate('/login', { replace: true });
    }
  }

  async function handleDeleteExhibit(id, title) {
    if (!window.confirm(`Delete Exhibit #${id} (${title})?`)) return;
    try {
      await deleteExhibit(id);
      await loadExhibits();
    } catch (err) {
      alert(err.message);
      if (!getStaffToken()) navigate('/login', { replace: true });
    }
  }

  const qrUrl = (id) =>
    `${API_BASE}/api/exhibits/${id}/qr?base_url=${encodeURIComponent(effectiveUrl)}`;

  const exhibitUrl = (id) => `${effectiveUrl}/exhibit/${id}`;

  async function downloadQR(id) {
    setDownloading(d => ({ ...d, [id]: true }));
    try {
      const res  = await fetch(qrUrl(id));
      const blob = await res.blob();
      const href = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href     = href;
      a.download = `musexplore-exhibit-${id}-qr.png`;
      a.click();
      URL.revokeObjectURL(href);
    } finally {
      setDownloading(d => ({ ...d, [id]: false }));
    }
  }

  async function downloadAll() {
    for (const ex of exhibits) {
      await downloadQR(ex.id);
      await new Promise(r => setTimeout(r, 300));
    }
  }

  return (
    <div className="min-h-screen pt-20 pb-16 px-6 animate-fade-in">
      <div className="max-w-5xl mx-auto space-y-10">

        {/* ── Page Header ── */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <p className="text-[11px] font-black tracking-museum text-primary-500 uppercase mb-2">
              Staff Portal
            </p>
            <h1 className="text-3xl md:text-4xl font-black text-gray-900 dark:text-slate-50 tracking-tight">
              QR Code &amp; Exhibit Management
            </h1>
            <p className="text-gray-500 dark:text-slate-400 mt-2 text-sm max-w-lg">
              Generate printable QR codes, monitor visitor analytics, and manage exhibits in SQLite.
            </p>
          </div>
          {exhibits.length > 0 && !error && (
            <button
              onClick={downloadAll}
              className="flex-shrink-0 flex items-center gap-2 px-5 py-3 rounded-xl
                bg-primary-500 text-white font-bold text-sm
                hover:bg-primary-600 active:scale-95 transition-all duration-200 shadow-museum"
            >
              <span>⬇</span>
              Download All QR Codes
            </button>
          )}
        </div>

        {/* ── Staff Session Controls ── */}
        <div className="bg-white dark:bg-museum-card border border-gray-100 dark:border-slate-700 rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span className="text-sm font-bold text-gray-900 dark:text-slate-100">
                Staff Session Active
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setShowAddForm(v => !v)}
                className="px-4 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600"
              >
                {showAddForm ? 'Close Form' : '+ Add Exhibit'}
              </button>
              <button
                onClick={loadAnalytics}
                className="px-4 py-2 rounded-xl bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-200 text-xs font-bold hover:bg-gray-200 dark:hover:bg-slate-700"
              >
                ↻ Refresh Analytics
              </button>
              <button
                onClick={handleLogout}
                className="px-4 py-2 rounded-xl bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-300 text-xs font-bold hover:bg-red-100 dark:hover:bg-red-900/30"
              >
                Sign Out
              </button>
            </div>
          </div>
          {formMsg.text && !showAddForm && (
            <p className={`mt-3 text-xs font-semibold ${formMsg.type === 'err' ? 'text-red-500' : 'text-emerald-500'}`}>
              {formMsg.text}
            </p>
          )}
        </div>

        {/* ── Staff Analytics Summary ── */}
        <div className="bg-white dark:bg-museum-card border border-gray-100 dark:border-slate-700 rounded-2xl p-6 space-y-4">
          <h2 className="font-bold text-gray-900 dark:text-slate-50 text-base">
            📊 Visitor &amp; AI Telemetry Summary
          </h2>
          {analyticsErr && <p className="text-xs text-red-500">{analyticsErr}</p>}
          {analytics && (
            <div className="grid sm:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/60">
                <p className="text-[11px] font-bold uppercase text-gray-400">Total Events</p>
                <p className="text-2xl font-black text-primary-500 mt-1">{analytics.total_events}</p>
              </div>
              <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/60">
                <p className="text-[11px] font-bold uppercase text-gray-400">By Type</p>
                <div className="mt-1 space-y-0.5 text-xs text-gray-700 dark:text-slate-200">
                  {Object.entries(analytics.events_by_type).length === 0 ? (
                    <span className="text-gray-400">No events yet</span>
                  ) : (
                    Object.entries(analytics.events_by_type).map(([k, v]) => (
                      <div key={k} className="flex justify-between">
                        <span className="font-mono">{k}</span>
                        <span className="font-bold">{v}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/60">
                <p className="text-[11px] font-bold uppercase text-gray-400">Languages</p>
                <div className="mt-1 space-y-0.5 text-xs text-gray-700 dark:text-slate-200">
                  {Object.entries(analytics.events_by_language).length === 0 ? (
                    <span className="text-gray-400">No data yet</span>
                  ) : (
                    Object.entries(analytics.events_by_language).map(([k, v]) => (
                      <div key={k} className="flex justify-between">
                        <span className="uppercase font-bold">{k}</span>
                        <span className="font-bold">{v}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/60">
                <p className="text-[11px] font-bold uppercase text-gray-400">Top Exhibits</p>
                <div className="mt-1 space-y-0.5 text-xs text-gray-700 dark:text-slate-200">
                  {analytics.top_exhibits.length === 0 ? (
                    <span className="text-gray-400">No data yet</span>
                  ) : (
                    analytics.top_exhibits.slice(0, 4).map(item => (
                      <div key={item.exhibit_id} className="flex justify-between">
                        <span>Exhibit #{item.exhibit_id}</span>
                        <span className="font-bold">{item.count}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ── Add Exhibit Form ── */}
        {showAddForm && (
          <form
            onSubmit={handleCreateExhibit}
            className="bg-white dark:bg-museum-card border border-primary-200 dark:border-primary-700/40 rounded-2xl p-6 space-y-4"
          >
            <h2 className="font-bold text-gray-900 dark:text-slate-50 text-base">
              ➕ Add New Exhibit
            </h2>
            <div className="grid sm:grid-cols-3 gap-3">
              <input
                type="text"
                placeholder="Exhibit ID (e.g. 7)"
                value={form.id}
                onChange={e => setForm(f => ({ ...f, id: e.target.value }))}
                required
                className="px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-600 bg-white dark:bg-museum-dark text-gray-900 dark:text-slate-100 text-sm"
              />
              <input
                type="text"
                placeholder="Category (e.g. Physics)"
                value={form.category}
                onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                className="px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-600 bg-white dark:bg-museum-dark text-gray-900 dark:text-slate-100 text-sm"
              />
              <input
                type="text"
                placeholder="Image URL (e.g. /images/ex7.png)"
                value={form.image}
                onChange={e => setForm(f => ({ ...f, image: e.target.value }))}
                className="px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-600 bg-white dark:bg-museum-dark text-gray-900 dark:text-slate-100 text-sm"
              />
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="English Title *"
                value={form.enTitle}
                onChange={e => setForm(f => ({ ...f, enTitle: e.target.value }))}
                required
                className="px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-600 bg-white dark:bg-museum-dark text-gray-900 dark:text-slate-100 text-sm"
              />
              <input
                type="text"
                placeholder="Fun Fact (optional)"
                value={form.enFact}
                onChange={e => setForm(f => ({ ...f, enFact: e.target.value }))}
                className="px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-600 bg-white dark:bg-museum-dark text-gray-900 dark:text-slate-100 text-sm"
              />
            </div>
            <textarea
              rows={3}
              placeholder="English Description *"
              value={form.enDesc}
              onChange={e => setForm(f => ({ ...f, enDesc: e.target.value }))}
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-600 bg-white dark:bg-museum-dark text-gray-900 dark:text-slate-100 text-sm"
            />
            <div className="grid sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Hindi Title (optional)"
                value={form.hiTitle}
                onChange={e => setForm(f => ({ ...f, hiTitle: e.target.value }))}
                className="px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-600 bg-white dark:bg-museum-dark text-gray-900 dark:text-slate-100 text-sm"
              />
              <input
                type="text"
                placeholder="Marathi Title (optional)"
                value={form.mrTitle}
                onChange={e => setForm(f => ({ ...f, mrTitle: e.target.value }))}
                className="px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-600 bg-white dark:bg-museum-dark text-gray-900 dark:text-slate-100 text-sm"
              />
              <textarea
                rows={2}
                placeholder="Hindi Description (optional)"
                value={form.hiDesc}
                onChange={e => setForm(f => ({ ...f, hiDesc: e.target.value }))}
                className="px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-600 bg-white dark:bg-museum-dark text-gray-900 dark:text-slate-100 text-sm"
              />
              <textarea
                rows={2}
                placeholder="Marathi Description (optional)"
                value={form.mrDesc}
                onChange={e => setForm(f => ({ ...f, mrDesc: e.target.value }))}
                className="px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-600 bg-white dark:bg-museum-dark text-gray-900 dark:text-slate-100 text-sm"
              />
            </div>
            {formMsg.text && (
              <p className={`text-xs font-semibold ${formMsg.type === 'err' ? 'text-red-500' : 'text-emerald-500'}`}>
                {formMsg.text}
              </p>
            )}
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-primary-500 text-white text-sm font-bold hover:bg-primary-600"
            >
              Save Exhibit
            </button>
          </form>
        )}

        {/* ── How It Works ── */}
        <div className="grid sm:grid-cols-3 gap-4">
          {[
            { icon: '🖨️', step: '1', title: 'Generate & Print',   desc: 'Download QR PNG files and print them at A5 or larger size.' },
            { icon: '🏛️', step: '2', title: 'Place on Exhibits',   desc: 'Attach each QR code to its corresponding exhibit panel.' },
            { icon: '📱', step: '3', title: 'Visitors Scan',       desc: 'Any phone camera scans the code and opens the exhibit page instantly.' },
          ].map(s => (
            <div key={s.step} className="flex gap-4 p-5 rounded-2xl
              bg-white dark:bg-museum-card
              border border-gray-100 dark:border-slate-700">
              <div className="flex-shrink-0 w-10 h-10 rounded-xl
                bg-primary-50 dark:bg-primary-900/30
                flex items-center justify-center text-xl">
                {s.icon}
              </div>
              <div>
                <p className="font-bold text-gray-900 dark:text-slate-50 text-sm">{s.title}</p>
                <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5 leading-relaxed">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* ── Base URL Config ── */}
        <div className="bg-white dark:bg-museum-card border border-gray-100 dark:border-slate-700 rounded-2xl p-6">
          <h2 className="font-bold text-gray-900 dark:text-slate-50 text-base mb-1">
            🔗 Deployment URL
          </h2>
          <p className="text-xs text-gray-500 dark:text-slate-400 mb-5">
            The URL encoded into the QR codes. Use your production URL when printing for real deployment.
          </p>

          <div className="grid sm:grid-cols-2 gap-3 mb-4">
            {[
              { label: 'Current Network URL',  value: window.location.origin },
              { label: 'Production / Custom',  value: 'custom' },
            ].map(opt => (
              <label key={opt.value}
                className={`flex items-center gap-3 p-4 rounded-xl border-2 cursor-pointer transition-all
                  ${(!useCustom && opt.value !== 'custom') || (useCustom && opt.value === 'custom')
                    ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                    : 'border-gray-200 dark:border-slate-600 hover:border-gray-300'
                  }`}
              >
                <input
                  type="radio"
                  className="accent-primary-500"
                  checked={opt.value === 'custom' ? useCustom : !useCustom}
                  onChange={() => {
                    setUseCustom(opt.value === 'custom');
                    if (opt.value !== 'custom') setBaseUrl(opt.value);
                  }}
                />
                <div>
                  <p className="text-sm font-semibold text-gray-800 dark:text-slate-100">{opt.label}</p>
                  {opt.value !== 'custom' && (
                    <p className="text-xs text-gray-400 dark:text-slate-500 font-mono">{opt.value}</p>
                  )}
                </div>
              </label>
            ))}
          </div>

          {useCustom && (
            <input
              type="url"
              value={customUrl}
              onChange={e => setCustomUrl(e.target.value)}
              placeholder="https://your-museum-app.example.com"
              className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 dark:border-slate-600
                bg-white dark:bg-museum-dark
                text-gray-900 dark:text-slate-100
                placeholder-gray-400 dark:placeholder-slate-500
                focus:outline-none focus:border-primary-500
                font-mono text-sm transition-colors"
            />
          )}

          <div className="mt-4 p-3 rounded-xl bg-primary-50 dark:bg-primary-900/20 border border-primary-200/50 dark:border-primary-700/30">
            <p className="text-xs text-primary-700 dark:text-primary-300 font-medium">
              QR codes will encode: <span className="font-mono font-bold">{effectiveUrl}/exhibit/{'<id>'}</span>
            </p>
          </div>
        </div>

        {/* ── Exhibit QR Grid ── */}
        <div>
          <h2 className="font-bold text-gray-900 dark:text-slate-50 text-lg mb-5">
            All Exhibits ({exhibits.length})
          </h2>

          {loading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[1,2,3,4,5,6].map(i => (
                <div key={i} className="skeleton h-80 rounded-2xl" />
              ))}
            </div>
          ) : error ? (
            <div className="text-center py-16 rounded-2xl bg-white dark:bg-museum-card border border-gray-100 dark:border-slate-700">
              <p className="text-3xl mb-3">⚠️</p>
              <p className="font-bold text-gray-800 dark:text-slate-100">Backend not reachable</p>
              <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">
                Make sure the Python backend is running on port 8000.
              </p>
              <code className="mt-3 block text-xs text-primary-500 font-mono">
                uvicorn main:app --reload --port 8000
              </code>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {exhibits.map(ex => (
                <div key={ex.id}
                  className="flex flex-col bg-white dark:bg-museum-card
                    border border-gray-100 dark:border-slate-700
                    rounded-2xl overflow-hidden shadow-sm museum-card"
                >
                  <div className="bg-white p-6 flex items-center justify-center">
                    <img
                      src={qrUrl(ex.id)}
                      alt={`QR code for ${ex.title}`}
                      className="w-48 h-auto rounded-xl shadow-md"
                      loading="lazy"
                    />
                  </div>

                  <div className="flex-1 p-4 border-t border-gray-100 dark:border-slate-700">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[10px] font-black tracking-museum text-primary-500 uppercase">
                        Exhibit #{ex.id}
                      </span>
                      <button
                        onClick={() => handleDeleteExhibit(ex.id, ex.title)}
                        className="text-[11px] font-bold text-red-500 hover:underline"
                        title="Delete exhibit"
                      >
                        Delete
                      </button>
                    </div>
                    <p className="font-bold text-sm text-gray-900 dark:text-slate-50 leading-snug mb-1">
                      {ex.title}
                    </p>
                    <p className="text-[10px] text-gray-400 dark:text-slate-500 font-mono break-all">
                      {exhibitUrl(ex.id)}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 p-4 pt-0">
                    <a
                      href={exhibitUrl(ex.id)}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl
                        bg-gray-100 dark:bg-slate-800
                        text-gray-700 dark:text-slate-200
                        hover:bg-gray-200 dark:hover:bg-slate-700
                        text-xs font-semibold transition-all duration-200 active:scale-95"
                    >
                      <span>↗</span> Preview
                    </a>
                    <button
                      onClick={() => downloadQR(ex.id)}
                      disabled={downloading[ex.id]}
                      className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl
                        bg-primary-500 text-white
                        hover:bg-primary-600
                        text-xs font-bold transition-all duration-200 active:scale-95
                        disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {downloading[ex.id] ? (
                        <span className="animate-pulse">Saving…</span>
                      ) : (
                        <><span>⬇</span> Download</>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── Print Instructions ── */}
        {exhibits.length > 0 && !error && (
          <div className="p-6 rounded-2xl bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-700/30">
            <h3 className="font-bold text-amber-800 dark:text-amber-300 text-sm mb-3 flex items-center gap-2">
              <span>🖨️</span> Printing Instructions
            </h3>
            <ul className="space-y-1.5 text-sm text-amber-700 dark:text-amber-400">
              <li>• Print at <strong>minimum A5 size (148×210 mm)</strong> for reliable scanning</li>
              <li>• Use high-quality paper — glossy or matte card stock recommended</li>
              <li>• Laminate for durability in the museum environment</li>
              <li>• Test each QR code with multiple phones before placing on exhibits</li>
              <li>• Exhibits are stored in SQLite (auto-seeded from <code className="font-mono text-xs bg-amber-100 dark:bg-amber-900/30 px-1 rounded">exhibits.json</code>)</li>
            </ul>
          </div>
        )}

      </div>
    </div>
  );
}
