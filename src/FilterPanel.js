import React, { useMemo } from 'react';
import './FilterPanel.css';

function FilterPanel({ filters, data, onFilterChange, onReset }) {
  // Extract unique values for dropdowns
  const uniqueValues = useMemo(() => {
    const boroughs = ['All', ...new Set(data.map(row => row.BOROUGH).filter(Boolean))];
    const years = ['All', ...new Set(data.map(row => row.YEAR).filter(Boolean).sort())];
    const vehicleTypes = ['All', ...new Set(data.map(row => row.VEHICLE_TYPE_CODE_1).filter(Boolean))];
    const factors = ['All', ...new Set(data.map(row => row.CONTRIBUTING_FACTOR_VEHICLE_1).filter(Boolean))];
    const injuryTypes = ['All', ...new Set(data.map(row => row.PERSON_INJURY).filter(Boolean))];
    const months = ['All', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];

    return { boroughs, years, vehicleTypes, factors, injuryTypes, months };
  }, [data]);

  const monthNames = {
    'All': 'All Months',
    '1': 'January', '2': 'February', '3': 'March', '4': 'April',
    '5': 'May', '6': 'June', '7': 'July', '8': 'August',
    '9': 'September', '10': 'October', '11': 'November', '12': 'December'
  };

  return (
    <div className="filter-panel">
      <div className="filter-header">
        <h2>📋 Filter Options</h2>
        <button className="reset-button" onClick={onReset}>
          ↻ Reset All
        </button>
      </div>
      
      <div className="filters-grid">
        <div className="filter-group">
          <label>Borough</label>
          <select
            value={filters.borough}
            onChange={(e) => onFilterChange('borough', e.target.value)}
          >
            {uniqueValues.boroughs.map(borough => (
              <option key={borough} value={borough}>{borough}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label>Year</label>
          <select
            value={filters.year}
            onChange={(e) => onFilterChange('year', e.target.value)}
          >
            {uniqueValues.years.map(year => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label>Month</label>
          <select
            value={filters.month}
            onChange={(e) => onFilterChange('month', e.target.value)}
          >
            {uniqueValues.months.map(month => (
              <option key={month} value={month}>{monthNames[month]}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label>Vehicle Type</label>
          <select
            value={filters.vehicleType}
            onChange={(e) => onFilterChange('vehicleType', e.target.value)}
          >
            {uniqueValues.vehicleTypes.slice(0, 50).map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label>Contributing Factor</label>
          <select
            value={filters.contributingFactor}
            onChange={(e) => onFilterChange('contributingFactor', e.target.value)}
          >
            {uniqueValues.factors.slice(0, 50).map(factor => (
              <option key={factor} value={factor}>{factor}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label>Injury Type</label>
          <select
            value={filters.injuryType}
            onChange={(e) => onFilterChange('injuryType', e.target.value)}
          >
            {uniqueValues.injuryTypes.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}

export default FilterPanel;