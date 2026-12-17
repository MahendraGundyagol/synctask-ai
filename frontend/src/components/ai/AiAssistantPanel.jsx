import { useCallback, useEffect, useState } from 'react';
import { Flame, Lightbulb, RefreshCw, Sparkles } from 'lucide-react';
import { aiService } from '../../services/aiService';
import { Alert } from '../common/Alert';

export function AiAssistantPanel({ taskCountSignature }) {
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadInsights = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await aiService.getInsights();
      setInsights(res.data);
    } catch (err) {
      setError(err.message || 'Unable to generate AI productivity insights.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInsights();
  }, [loadInsights, taskCountSignature]);

  return (
    <aside className="rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/90 via-white to-violet-50/70 p-5 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900">AI Productivity Coach</h2>
              {insights?.provider && (
                <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-indigo-700 ring-1 ring-indigo-200">
                  {insights.provider === 'gemini' ? 'Gemini AI' : 'Mock AI Mode'}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">
              Smart focus suggestions based on your active deadlines & priorities
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={loadInsights}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-50 disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {loading && !insights ? (
        <div className="mt-4 space-y-2.5 animate-pulse">
          <div className="h-4 w-3/4 rounded bg-indigo-100" />
          <div className="h-3 w-full rounded bg-slate-200/70" />
          <div className="grid gap-2 pt-1 md:grid-cols-3">
            <div className="h-16 rounded-xl bg-white/80" />
            <div className="h-16 rounded-xl bg-white/80" />
            <div className="h-16 rounded-xl bg-white/80" />
          </div>
        </div>
      ) : error ? (
        <div className="mt-4">
          <Alert
            variant="error"
            message={error}
            action={
              <button
                type="button"
                onClick={loadInsights}
                className="rounded-lg bg-rose-100 px-2.5 py-1 text-xs font-semibold text-rose-800 hover:bg-rose-200"
              >
                Retry
              </button>
            }
          />
        </div>
      ) : insights ? (
        <div className="mt-4 space-y-3">
          <div className="rounded-xl bg-white/90 p-3.5 ring-1 ring-indigo-100">
            <p className="text-sm font-semibold text-slate-900">{insights.headline}</p>
            {insights.focusTip && (
              <p className="mt-1 flex items-start gap-1.5 text-xs text-slate-600">
                <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                <span>{insights.focusTip}</span>
              </p>
            )}
          </div>

          {insights.recommendations?.length > 0 && (
            <div className="grid gap-2.5 md:grid-cols-3">
              {insights.recommendations.map((rec, idx) => (
                <div
                  key={`${rec.title}-${idx}`}
                  className="rounded-xl bg-white p-3 ring-1 ring-slate-200/80"
                >
                  <div className="flex items-start gap-2">
                    <Flame className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                    <div>
                      <p className="text-xs font-semibold text-slate-900">{rec.title}</p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-500">
                        {rec.reason}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}
    </aside>
  );
}
