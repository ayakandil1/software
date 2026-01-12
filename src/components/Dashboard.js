import React from 'react';
import './Dashboard.css';
import CrashTrendChart from './Visualizations/CrashTrendChart';
import BoroughBarChart from './Visualizations/BoroughBarChart';
import InjuryTypeChart from './Visualizations/InjuryTypeChart';
import HeatmapChart from './Visualizations/HeatmapChart';
import CrashMap from './Visualizations/CrashMap';
import YearCrashScatter from './Visualizations/area';

function Dashboard({ data, totalRecords, filteredRecords }) {
  const totalInjuries = data.reduce((sum, row) => {
    const injured = row['NUMBER OF PERSONS INJURED'] || 
                   row['NUMBER_OF_PERSONS_INJURED'] || 
                   row['INJURED_PERSONS'] ||
                   0;
    const numInjured = typeof injured === 'number' ? injured : parseInt(injured) || 0;
    return sum + (numInjured >= 0 ? numInjured : 0);
  }, 0);

  // Calculate total killed
  const totalKilled = data.reduce((sum, row) => {
    const killed = row['NUMBER OF PERSONS KILLED'] || 
                  row['NUMBER_OF_PERSONS_KILLED'] || 
                  row['KILLED_PERSONS'] ||
                  0;
    const numKilled = typeof killed === 'number' ? killed : parseInt(killed) || 0;
    return sum + (numKilled >= 0 ? numKilled : 0);
  }, 0);
  return (
    <div className="dashboard">
      <div className="stats-bar">
        <div className="stat-card">
          <h3>Total Records</h3>
          <p className="stat-value">{totalRecords.toLocaleString()}</p>
        </div>
        <div className="stat-card">
          <h3>Filtered Records</h3>
          <p className="stat-value">{filteredRecords.toLocaleString()}</p>
        </div>
        <div className="stat-card">
          <h3>Total Injuries</h3>
          <p className="stat-value">{totalInjuries.toLocaleString()}
          </p>
        </div>
        <div className="stat-card">
          <h3>Fatal Crashes</h3>
          <p className="stat-value">
            {totalKilled.toLocaleString()}
          </p>
        </div>
      </div>

      <div className="charts-grid">
        <div className="chart-container full-width">
          <h3>📈 Crash Trends Over Time</h3>
          <CrashTrendChart data={data} />
        </div>

        <div className="chart-container">
          <h3>🏙️ Crashes by Borough</h3>
          <BoroughBarChart data={data} />
        </div>

        <div className="chart-container">
          <h3>🚑 Injury Types Distribution</h3>
          <InjuryTypeChart data={data} />
        </div>

        <div className="chart-container">
          <h3>🏙️ Yearly Crash Frequency</h3>
          <YearCrashScatter data={data} />
        </div>


        <div className="chart-container">
          <h3>🕐 Crashes by Hour and Day</h3>
          <HeatmapChart data={data} />
        </div>


        <div className="chart-container full-width">
          <h3>🗺️ Geographic Distribution</h3>
          <CrashMap data={data} />
        </div>
      </div>
    </div>
  );
}

export default Dashboard;