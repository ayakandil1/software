import React, { useMemo } from 'react';
import Plot from 'react-plotly.js';

function BoroughBarChart({ data }) {
  const chartData = useMemo(() => {
    const boroughCounts = {};
    
    data.forEach(row => {
      if (row.BOROUGH) {
        boroughCounts[row.BOROUGH] = (boroughCounts[row.BOROUGH] || 0) + 1;
      }
    });

    const boroughs = Object.keys(boroughCounts);
    const counts = Object.values(boroughCounts);

    return [{
      x: boroughs,
      y: counts,
      type: 'bar',
      marker: {
        color: ['#667eea', '#764ba2', '#f093fb', '#4facfe', '#43e97b']
      },
      text: counts.map(c => c.toLocaleString()),
      textposition: 'auto'
    }];
  }, [data]);

  return (
    <Plot
      data={chartData}
      layout={{
        autosize: true,
        margin: { l: 50, r: 30, t: 30, b: 80 },
        xaxis: { title: 'Borough' },
        yaxis: { title: 'Number of Crashes' },
        hovermode: 'closest'
      }}
      config={{ responsive: true }}
      style={{ width: '100%', height: '400px' }}
    />
  );
}

export default BoroughBarChart;