import React, { useState, useEffect } from 'react';
import { Download, Search, BarChart3, PieChart as PieIcon, AlignLeft } from 'lucide-react';
import { exportToCSV } from '../utils/exportCSV';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { useJobs } from '../context/JobContext';
import { api } from '../services/api';

export default function Analytics() {
  const { jobs } = useJobs();
  const [topRange, setTopRange] = useState(10);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortOption, setSortOption] = useState('freq-desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [wordData, setWordData] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [summary, setSummary] = useState({
    total_words: 0,
    unique_words: 0,
    average_word_length: 0.0,
    most_frequent_word: '—',
    most_frequent_count: 0,
    least_frequent_word: '—',
    least_frequent_count: 0,
    vocabulary_diversity_percentage: 0.0,
  });

  const itemsPerPage = 10;

  // Load real word frequency for selected job or aggregate
  useEffect(() => {
    async function loadJobWords() {
      setIsLoading(true);
      try {
        const res = await api.getWordFrequency(selectedJobId);
        if (res && res.success && res.words) {
          setWordData(res.words);
          setSummary({
            total_words: res.total_words || 0,
            unique_words: res.unique_words || 0,
            average_word_length: res.average_word_length || 0.0,
            most_frequent_word: res.most_frequent_word || '—',
            most_frequent_count: res.most_frequent_count || 0,
            least_frequent_word: res.least_frequent_word || '—',
            least_frequent_count: res.least_frequent_count || 0,
            vocabulary_diversity_percentage: res.vocabulary_diversity_percentage || 0.0,
          });
        } else {
          setWordData([]);
          setSummary({
            total_words: 0,
            unique_words: 0,
            average_word_length: 0.0,
            most_frequent_word: '—',
            most_frequent_count: 0,
            least_frequent_word: '—',
            least_frequent_count: 0,
            vocabulary_diversity_percentage: 0.0,
          });
        }
      } catch (e) {
        setWordData([]);
      } finally {
        setIsLoading(false);
      }
    }
    loadJobWords();
  }, [selectedJobId]);

  // Sliced words for charts
  const topWords = wordData.slice(0, topRange);
  const maxFreq = topWords.length > 0 ? Math.max(...topWords.map((w) => w.frequency || w.count || 1)) : 1;

  // Real dynamic distribution calculation based on actual word frequency list
  const top10Sum = wordData.slice(0, 10).reduce((a, b) => a + (b.frequency || b.count || 0), 0);
  const next15Sum = wordData.slice(10, 25).reduce((a, b) => a + (b.frequency || b.count || 0), 0);
  const tailSum = wordData.slice(25).reduce((a, b) => a + (b.frequency || b.count || 0), 0);

  const distributionData = wordData.length > 0 ? [
    { name: 'Top 10 Words', count: top10Sum, color: '#6366F1' },
    { name: 'Next 15 Words', count: next15Sum, color: '#22D3EE' },
    { name: 'Remaining Tail', count: tailSum, color: '#10B981' },
  ].filter(d => d.count > 0) : [{ name: 'No Data', count: 1, color: '#1E293B' }];

  // Filtering & sorting for table
  const filteredWords = wordData
    .map((item) => ({
      word: item.word,
      count: item.frequency !== undefined ? item.frequency : item.count,
      percentage: item.percentage || 0.0,
    }))
    .filter((item) => item.word.toLowerCase().includes(searchTerm.toLowerCase()))
    .sort((a, b) => {
      switch (sortOption) {
        case 'freq-asc':
          return a.count - b.count;
        case 'alpha-asc':
          return a.word.localeCompare(b.word);
        case 'alpha-desc':
          return b.word.localeCompare(a.word);
        case 'freq-desc':
        default:
          return b.count - a.count;
      }
    });

  const totalPages = Math.ceil(filteredWords.length / itemsPerPage);
  const paginatedWords = filteredWords.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const handleExportCSV = () => {
    if (filteredWords.length === 0) return;
    exportToCSV(filteredWords, `word_frequency_${selectedJobId}_${filteredWords.length}_words.csv`);
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Word Frequency Analytics</h2>
          <p className="text-sm text-text-secondary mt-1">
            Real statistical word distributions parsed directly from Hadoop MapReduce outputs.
          </p>
        </div>

        <div className="flex items-center space-x-3 w-full sm:w-auto">
          {/* Job Dataset Selector Dropdown */}
          <div className="relative">
            <select
              value={selectedJobId}
              onChange={(e) => setSelectedJobId(e.target.value)}
              className="bg-card border border-border-subtle rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-primary cursor-pointer"
            >
              <option value="all">Aggregate All Jobs</option>
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.id} ({j.datasetName})
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={handleExportCSV}
            disabled={filteredWords.length === 0}
            className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 disabled:opacity-40 text-white font-semibold text-xs shadow-glow-purple transition-all"
            title="Download the currently filtered word frequency dataset"
          >
            <Download size={15} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* 6 Real Statistical Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="p-4 rounded-xl bg-card border border-border-subtle">
          <span className="text-[10px] text-text-muted uppercase font-semibold">Total Words</span>
          <p className="text-lg font-bold text-white mt-1">
            {summary.total_words.toLocaleString()}
          </p>
        </div>
        <div className="p-4 rounded-xl bg-card border border-border-subtle">
          <span className="text-[10px] text-text-muted uppercase font-semibold">Unique Words</span>
          <p className="text-lg font-bold text-white mt-1">
            {summary.unique_words.toLocaleString()}
          </p>
        </div>
        <div className="p-4 rounded-xl bg-card border border-border-subtle">
          <span className="text-[10px] text-text-muted uppercase font-semibold">Avg Word Length</span>
          <p className="text-lg font-bold text-cyan-400 mt-1">
            {summary.average_word_length} chars
          </p>
        </div>
        <div className="p-4 rounded-xl bg-card border border-border-subtle">
          <span className="text-[10px] text-text-muted uppercase font-semibold">Most Frequent</span>
          <p className="text-lg font-bold text-indigo-400 mt-1 truncate" title={summary.most_frequent_word}>
            {summary.most_frequent_word} {summary.most_frequent_count > 0 && `(${summary.most_frequent_count})`}
          </p>
        </div>
        <div className="p-4 rounded-xl bg-card border border-border-subtle">
          <span className="text-[10px] text-text-muted uppercase font-semibold">Least Frequent</span>
          <p className="text-lg font-bold text-slate-300 mt-1 truncate" title={summary.least_frequent_word}>
            {summary.least_frequent_word} {summary.least_frequent_count > 0 && `(${summary.least_frequent_count})`}
          </p>
        </div>
        <div className="p-4 rounded-xl bg-card border border-border-subtle">
          <span className="text-[10px] text-text-muted uppercase font-semibold">Vocab Diversity</span>
          <p className="text-lg font-bold text-emerald-400 mt-1">
            {summary.vocabulary_diversity_percentage}%
          </p>
        </div>
      </div>

      {/* Top Words Chart & Word Distribution Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Horizontal Bar Chart */}
        <div className="lg:col-span-2 rounded-2xl bg-card border border-border-subtle p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <BarChart3 size={18} className="text-indigo-400" />
              <h3 className="text-sm font-semibold text-white tracking-wide">Word Frequency Breakdown</h3>
            </div>
            {/* Range Toggle */}
            <div className="flex items-center bg-[#090D16] p-1 rounded-xl border border-border-subtle">
              {[10, 25, 50].map((num) => (
                <button
                  key={num}
                  onClick={() => setTopRange(num)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                    topRange === num ? 'bg-indigo-600 text-white shadow-sm' : 'text-text-muted hover:text-white'
                  }`}
                >
                  Top {num}
                </button>
              ))}
            </div>
          </div>

          {isLoading ? (
            <div className="h-48 flex items-center justify-center">
              <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : topWords.length === 0 ? (
            <div className="h-48 flex flex-col items-center justify-center text-text-muted text-xs space-y-1">
              <p>No processed vocabulary available for {selectedJobId === 'all' ? 'the cluster' : selectedJobId}.</p>
              <p className="text-text-muted/60">Upload and process a text dataset in File Processing to populate analytics.</p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-96 overflow-y-auto pr-2">
              {topWords.map((item, idx) => {
                const countVal = item.frequency !== undefined ? item.frequency : item.count;
                const width = (countVal / maxFreq) * 100;
                return (
                  <div key={item.word} className="flex items-center justify-between text-xs group">
                    <span className="w-6 font-mono text-text-muted">#{idx + 1}</span>
                    <span className="w-24 text-text-secondary truncate font-medium group-hover:text-white transition-colors">
                      {item.word}
                    </span>
                    <div className="flex-1 mx-3 h-3 bg-white/5 rounded-full overflow-hidden p-0.5">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-400 transition-all duration-300"
                        style={{ width: `${Math.max(width, 4)}%` }}
                      />
                    </div>
                    <span className="w-14 text-right font-mono font-semibold text-slate-300">
                      {countVal.toLocaleString()}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Word Distribution Donut */}
        <div className="lg:col-span-1 rounded-2xl bg-card border border-border-subtle p-5 flex flex-col justify-between">
          <div className="flex items-center space-x-2 mb-4">
            <PieIcon size={18} className="text-secondary" />
            <h3 className="text-sm font-semibold text-white tracking-wide">Volume Share</h3>
          </div>

          <div className="h-56 relative flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={distributionData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={75}
                  paddingAngle={wordData.length > 0 ? 4 : 0}
                  dataKey="count"
                >
                  {distributionData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} stroke="#121B2B" strokeWidth={3} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-xl font-bold text-white">
                {wordData.length > 0 ? '100%' : '0%'}
              </span>
              <span className="text-[10px] text-text-muted">Distribution</span>
            </div>
          </div>

          <div className="space-y-2 mt-3">
            {wordData.length > 0 ? (
              distributionData.map((d) => (
                <div key={d.name} className="flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }}></span>
                    <span className="text-text-secondary">{d.name}</span>
                  </div>
                  <span className="font-mono text-white font-medium">{d.count.toLocaleString()}</span>
                </div>
              ))
            ) : (
              <p className="text-center text-text-muted text-xs py-2">No volume data.</p>
            )}
          </div>
        </div>
      </div>

      {/* Complete Word Frequency Table */}
      <div className="rounded-2xl bg-card border border-border-subtle p-5 space-y-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-2">
            <AlignLeft size={18} className="text-indigo-400" />
            <h3 className="text-sm font-semibold text-white">Complete Word Frequency Table</h3>
            <span className="text-xs text-text-muted font-mono font-medium">({filteredWords.length} words)</span>
          </div>

          <div className="flex items-center space-x-3 w-full sm:w-auto">
            {/* Search Input */}
            <div className="relative flex-1 sm:w-56">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
              <input
                type="text"
                placeholder="Search words..."
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                className="w-full bg-[#0D1320] border border-border-subtle rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-text-muted focus:outline-none focus:border-primary"
              />
            </div>

            {/* Sort Dropdown */}
            <select
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value)}
              className="bg-[#0D1320] border border-border-subtle rounded-xl px-3 py-1.5 text-xs text-text-secondary focus:outline-none focus:border-primary cursor-pointer"
            >
              <option value="freq-desc">Frequency (High → Low)</option>
              <option value="freq-asc">Frequency (Low → High)</option>
              <option value="alpha-asc">Alphabetical (A → Z)</option>
              <option value="alpha-desc">Alphabetical (Z → A)</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border-subtle text-text-muted font-medium">
                <th className="py-3 px-3">Rank</th>
                <th className="py-3 px-3">Word</th>
                <th className="py-3 px-3">Frequency</th>
                <th className="py-3 px-3">Percentage</th>
                <th className="py-3 px-3">Distribution Bar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {filteredWords.length === 0 ? (
                <tr>
                  <td colSpan="5" className="text-center py-8 text-text-muted">
                    {searchTerm 
                      ? `No words found matching "${searchTerm}"` 
                      : 'No word frequencies available yet. Process a text dataset to view records.'}
                  </td>
                </tr>
              ) : (
                paginatedWords.map((item, idx) => {
                  const globalRank = (currentPage - 1) * itemsPerPage + idx + 1;
                  const itemWidth = maxFreq > 0 ? (item.count / maxFreq) * 100 : 0;
                  return (
                    <tr key={item.word} className="hover:bg-white/[0.02]">
                      <td className="py-3 px-3 font-mono text-text-muted">#{globalRank}</td>
                      <td className="py-3 px-3 font-semibold text-white">{item.word}</td>
                      <td className="py-3 px-3 font-mono text-cyan-400 font-semibold">{item.count.toLocaleString()}</td>
                      <td className="py-3 px-3 text-text-muted">{item.percentage}%</td>
                      <td className="py-3 px-3 w-48">
                        <div className="w-full h-2 rounded-full bg-background overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-400"
                            style={{ width: `${Math.max(itemWidth, 4)}%` }}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between pt-3 text-xs text-text-muted border-t border-border-subtle">
          <span>Showing page {currentPage} of {totalPages || 1}</span>
          <div className="flex items-center space-x-2">
            <button
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => p - 1)}
              className="px-3 py-1 rounded-lg bg-[#0D1320] border border-border-subtle disabled:opacity-40 text-white hover:bg-white/5 transition-colors"
            >
              Previous
            </button>
            <button
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => p + 1)}
              className="px-3 py-1 rounded-lg bg-[#0D1320] border border-border-subtle disabled:opacity-40 text-white hover:bg-white/5 transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
