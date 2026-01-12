import React, { useMemo } from 'react';
import Plot from 'react-plotly.js';

function InjuryTypeChart({ data }) {

  const chartData = useMemo(() => {
    const injuryCounts = {};

    data.forEach(row => {
      if (row.PERSON_INJURY) {
        injuryCounts[row.PERSON_INJURY] =
          (injuryCounts[row.PERSON_INJURY] || 0) + 1;
      }
    });

    const types = Object.keys(injuryCounts);
    const counts = Object.values(injuryCounts);

    // 🎨 Color mapping by injury severity
    const colorMap = {
      'UNSPECIFIED': '#3182ce', // blue
      'INJURED': '#38a169',     // green
      'KILLED': '#e53e3e'       // red
    };

    const colors = types.map(
      type => colorMap[type] || '#a0aec0' // gray fallback
    );

    return [
      {
        x: counts,
        y: types,
        type: 'bar',
        orientation: 'h',
        marker: {
          color: colors
        },
        text: counts.map(c => c.toLocaleString()),
        textposition: 'auto',
        hovertemplate:
          'Type: %{y}<br>Count: %{x:,}<extra></extra>'
      }
    ];
  }, [data]);

  return (
    <Plot
      data={chartData}
      layout={{
        autosize: true,
        margin: { l: 140, r: 30, t: 30, b: 50 },
        xaxis: { title: 'Number of Records' },
        yaxis: { title: '' },
        hovermode: 'closest'
      }}
      config={{ responsive: true }}
      style={{ width: '100%', height: '400px' }}
    />
  );
}

export default InjuryTypeChart;
