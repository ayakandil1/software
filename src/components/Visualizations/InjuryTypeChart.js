import React, { useMemo } from 'react';
import Plot from 'react-plotly.js';

function InjuryTypeChart({ data }) {
  const chartData = useMemo(() => {
    const injuryCounts = {};
    
    data.forEach(row => {
      if (row.PERSON_INJURY) {
        injuryCounts[row.PERSON_INJURY] = (injuryCounts[row.PERSON_INJURY] || 0) + 1;
      }
    });

    const types = Object.keys(injuryCounts);
    const counts = Object.values(injuryCounts);

    return [{
      x: counts,
      y: types,
      type: 'bar',
      orientation: 'h',
      marker: { color: '#48bb78' },
      text: counts.map(c => c.toLocaleString()),
      textposition: 'auto'
    }];
  }, [data]);

  return (
    <Plot
      data={chartData}
      layout={{
        autosize: true,
        margin: { l: 120, r: 30, t: 30, b: 50 },
        xaxis: { title: 'Count' },
        yaxis: { title: '' },
        hovermode: 'closest'
      }}
      config={{ responsive: true }}
      style={{ width: '100%', height: '400px' }}
    />
  );
}

export default InjuryTypeChart;