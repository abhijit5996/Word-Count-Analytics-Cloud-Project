/**
 * Exports data to CSV and triggers browser download
 * @param {Array} data - Array of word objects { word, count, percentage }
 * @param {string} filename - Filename to save as
 */
export function exportToCSV(data, filename = 'hadoop_wordcount_results.csv') {
  if (!data || !data.length) return;

  const headers = ['Word', 'Frequency', 'Percentage'];
  const rows = data.map(item => [
    `"${String(item.word).replace(/"/g, '""')}"`,
    item.count,
    item.percentage ? `${item.percentage}%` : '0%'
  ]);

  const csvContent = [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
