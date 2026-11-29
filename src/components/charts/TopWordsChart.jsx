import React, { useState, useEffect } from 'react';
import { AlignLeft, AlertCircle } from 'lucide-react';
import { api } from '../../services/api';

export default function TopWordsChart({ refreshTrigger }) {
  const [topWords, setTopWords] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadWords() {
      setIsLoading(true);
      try {
        const res = await api.getTopWords(10);
        if (res && res.success && res.words) {
          setTopWords(res.words);
        } else {
          setTopWords([]);
        }
      } catch (e) {
        setTopWords([]);
      } finally {
        setIsLoading(false);
      }
    }
    loadWords();
  }, [refreshTrigger]);

  const maxCount = topWords.length > 0 ? Math.max(...topWords.map(w => w.frequency || w.count || 1)) : 1;

  return (
    <div className="rounded-2xl bg-card border border-border-subtle p-5">
      <div className="flex items-center space-x-2 mb-4">
        <AlignLeft size={18} className="text-indigo-400" />
        <h3 className="text-sm font-semibold text-white tracking-wide">Top 10 Most Frequent Words</h3>
      </div>

      {isLoading ? (
        <div className="space-y-3 py-6">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-6 bg-white/5 animate-pulse rounded-lg" />
          ))}
        </div>
      ) : topWords.length === 0 ? (
        <div className="py-10 text-center text-text-muted space-y-2">
          <p className="text-xs">No processed vocabulary detected yet.</p>
          <p className="text-[11px] text-text-muted/70">Run a MapReduce word count job to populate frequent words.</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {topWords.map((item) => {
            const count = item.frequency || item.count || 0;
            const widthPercent = (count / maxCount) * 100;

            return (
              <div key={item.word} className="flex items-center justify-between text-xs group">
                <span className="w-24 text-text-secondary truncate font-medium group-hover:text-white transition-colors">
                  {item.word}
                </span>

                {/* Progress bar matching reference image (gradient purple to cyan) */}
                <div className="flex-1 mx-3 h-3 bg-white/5 rounded-full overflow-hidden p-0.5">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-400 transition-all duration-500 shadow-sm"
                    style={{ width: `${Math.max(widthPercent, 4)}%` }}
                  />
                </div>

                <span className="w-12 text-right font-mono font-semibold text-slate-300">
                  {count.toLocaleString()}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
