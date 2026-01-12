import React, { useMemo } from 'react';
import Plot from 'react-plotly.js';

function YearCrashScatter({ data }) {

  const chartData = useMemo(() => {
    if (!data || data.length === 0) return [];

    const yearCounts = {};

    data.forEach(row => {
      const crashDate = row['CRASH DATE'] || row['CRASH_DATE'];
      if (crashDate) {
        const date = new Date(crashDate);
        if (!isNaN(date.getTime())) {
          const year = date.getFullYear();
          yearCounts[year] = (yearCounts[year] || 0) + 1;
        }
      }
    });

    const years = Object.keys(yearCounts)
      .map(Number)
      .sort((a, b) => a - b);

    const counts = years.map(y => yearCounts[y]);

    // log-safe values (visual only)
    const logSafeCounts = counts.map(c => (c === 0 ? 1 : c));

    return [
      {
        x: years,
        y: logSafeCounts,
        type: 'scatter',
        mode: 'markers+lines',
        marker: {
          size: 10,
          color: counts,              // 🔹 color by crash count
          colorscale: [
            [0, '#2b6cb0'],            // low → blue
            [0.4, '#38a169'],          // medium → green
            [0.7, '#ecc94b'],          // high → yellow
            [1, '#e53e3e']              // very high → red
          ],
          showscale: true,
          colorbar: {
            title: 'Crash Count'
          }
        },
        line: {
          width: 2,
          color: '#4a5568'
        },
        customdata: counts,
        hovertemplate:
          'Year: %{x}<br>Crashes: %{customdata}<extra></extra>'
      }
    ];
  }, [data]);

  return (
    <Plot
      data={chartData}
      layout={{
        autosize: true,
        margin: { l: 80, r: 60, t: 30, b: 60 },
        xaxis: {
          title: 'Year',
          tickmode: 'linear',
          dtick: 1
        },
        yaxis: {
          title: 'Number of Crashes (log scale)',
          type: 'log'
        }
      }}
      config={{ responsive: true }}
      style={{ width: '100%', height: '400px' }}
    />
  );
}

export default YearCrashScatter;
