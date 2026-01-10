import React, { useMemo } from 'react';
import Plot from 'react-plotly.js';

function HeatmapChart({ data }) {
  const chartData = useMemo(() => {
    if (!data || data.length === 0) {
      const emptyData = Array(7).fill().map(() => Array(24).fill(0));
      return [{
        z: emptyData,
        x: Array.from({ length: 24 }, (_, i) => i),
        y: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
        type: 'heatmap',
        colorscale: 'Viridis',
        hovertemplate: 'Day: %{y}<br>Hour: %{x}:00<br>Crashes: %{z}<extra></extra>'
      }];
    }

    const heatmapData = Array(7).fill().map(() => Array(24).fill(0));
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    
    data.forEach(row => {
      try {
        // Extract day of week from CRASH DATE
        const crashDate = row['CRASH DATE'] || row['CRASH_DATE'];
        let dayOfWeek = null;
        let hour = null;

        if (crashDate) {
          try {
            const date = new Date(crashDate);
            if (!isNaN(date.getTime())) {
              dayOfWeek = date.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
            }
          } catch (e) {
            console.warn('Error parsing date:', crashDate);
          }
        }

        // Extract hour from CRASH TIME
        const crashTime = row['CRASH TIME'] || row['CRASH_TIME'] || row['CRASH TIME'];
        if (crashTime) {
          try {
            // Handle different time formats: "HH:MM", "HH:MM:SS", "HHMM"
            let timeStr = String(crashTime);
            
            // Remove colons and spaces
            timeStr = timeStr.replace(/[: ]/g, '');
            
            if (timeStr.length >= 2) {
              const hourStr = timeStr.substring(0, 2);
              hour = parseInt(hourStr, 10);
              
              // Validate hour (0-23)
              if (isNaN(hour) || hour < 0 || hour > 23) {
                hour = null;
              }
            }
          } catch (e) {
            console.warn('Error parsing time:', crashTime);
          }
        }

        // If we have both day and hour, add to heatmap
        if (dayOfWeek !== null && hour !== null) {
          // dayOfWeek is 0-6 (0=Sunday), but our array is Sunday to Saturday
          heatmapData[dayOfWeek][hour]++;
        }
      } catch (e) {
        console.warn('Error processing row for heatmap:', e);
      }
    });

    console.log('Heatmap data processed. Total crashes:', 
      heatmapData.flat().reduce((sum, val) => sum + val, 0));

    const totalCrashes = heatmapData.flat().reduce((sum, val) => sum + val, 0);
    
    if (totalCrashes === 0) {
      return [{
        z: heatmapData,
        x: Array.from({ length: 24 }, (_, i) => i),
        y: days,
        type: 'heatmap',
        colorscale: [[0, '#e0e0e0'], [1, '#e0e0e0']], // Gray for no data
        hovertemplate: 'Day: %{y}<br>Hour: %{x}:00<br>Crashes: %{z}<extra></extra>',
        showscale: false
      }];
    }

    return [{
      z: heatmapData,
      x: Array.from({ length: 24 }, (_, i) => i + ':00'),
      y: days,
      type: 'heatmap',
      colorscale: 'Viridis',
      hovertemplate: 'Day: %{y}<br>Hour: %{x}<br>Crashes: %{z}<extra></extra>'
    }];
  }, [data]);

  const totalCrashes = chartData[0].z.flat().reduce((sum, val) => sum + val, 0);

  return (
    <div style={{ width: '100%', minHeight: '400px' }}>
      {totalCrashes === 0 ? (
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center', 
          height: '400px',
          color: '#718096',
          fontSize: '16px'
        }}>
          ⚠️ No time data available. Make sure your CSV has 'CRASH DATE' and 'CRASH TIME' columns.
        </div>
      ) : (
        <Plot
          data={chartData}
          layout={{
            autosize: true,
            margin: { l: 80, r: 50, t: 30, b: 50 },
            xaxis: { 
              title: 'Hour of Day', 
              tickmode: 'linear',
              tick0: 0,
              dtick: 2,
              tickangle: -45
            },
            yaxis: { title: 'Day of Week' }
          }}
          config={{ responsive: true }}
          style={{ width: '100%', height: '400px' }}
        />
      )}
    </div>
  );
}

export default HeatmapChart;