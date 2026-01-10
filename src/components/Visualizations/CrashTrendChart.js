import React, { useMemo } from 'react';
import Plot from 'react-plotly.js';

function CrashTrendChart({ data }) {
  const chartData = useMemo(() => {
    if (!data || data.length === 0) {
      return [{
        x: [],
        y: [],
        type: 'scatter',
        mode: 'lines+markers',
        marker: { color: '#667eea', size: 4 },
        line: { color: '#667eea', width: 2 },
        name: 'Crashes'
      }];
    }

    const crashesByDate = {};
    
    data.forEach(row => {
      // Use EXACT column name: 'CRASH DATE' (with space)
      const crashDate = row['CRASH DATE'];
      
      if (crashDate) {
        try {
          const date = new Date(crashDate);
          if (!isNaN(date.getTime())) {
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');
            const formattedDate = `${year}-${month}-${day}`;
            
            crashesByDate[formattedDate] = (crashesByDate[formattedDate] || 0) + 1;
          }
        } catch (e) {
          console.warn('Error parsing date:', crashDate, e);
        }
      }
    });

    const sortedDates = Object.keys(crashesByDate).sort();
    const counts = sortedDates.map(date => crashesByDate[date]);

    if (sortedDates.length === 0) {
      return [{
        x: ['No Data'],
        y: [0],
        type: 'scatter',
        mode: 'lines+markers',
        marker: { color: '#fc8181', size: 4 },
        line: { color: '#fc8181', width: 2 },
        name: 'No Data Available'
      }];
    }

    return [{
      x: sortedDates,
      y: counts,
      type: 'scatter',
      mode: 'lines+markers',
      marker: { color: '#667eea', size: 4 },
      line: { color: '#667eea', width: 2 },
      name: 'Crashes'
    }];
  }, [data]);

  return (
    <div style={{ width: '100%', minHeight: '400px' }}>
      {chartData[0].x.length === 0 || (chartData[0].x.length === 1 && chartData[0].x[0] === 'No Data') ? (
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center', 
          height: '400px',
          color: '#718096',
          fontSize: '16px'
        }}>
          ⚠️ No date data available for trend chart.
        </div>
      ) : (
        <Plot
          data={chartData}
          layout={{
            autosize: true,
            margin: { l: 50, r: 30, t: 30, b: 70 },
            xaxis: { 
              title: 'Date', 
              type: 'date',
              tickangle: -45
            },
            yaxis: { title: 'Number of Crashes' },
            hovermode: 'closest',
            showlegend: false
          }}
          config={{ responsive: true, displayModeBar: true }}
          style={{ width: '100%', height: '400px' }}
        />
      )}
    </div>
  );
}

export default CrashTrendChart;