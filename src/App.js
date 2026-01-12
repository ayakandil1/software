import React, { useState, useEffect } from 'react';
import Papa from 'papaparse';
import pako from 'pako';
import './App.css';
import Dashboard from './components/Dashboard';

function App() {
  const [data, setData] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [error, setError] = useState(null);
  const [reportGenerated, setReportGenerated] = useState(false);

  const [filters, setFilters] = useState({
    borough: 'All',
    year: 'All',
    vehicleType: 'All',
    contributingFactor: 'All',
    injuryType: 'All',
    month: 'All'
  });

  // Load CSV data - ONLY FIRST 50 ROWS
  useEffect(() => {
    const MAX_ROWS = 9526;
    const loadedRows = [];

    fetch('/data/preprocessed_df_merged.csv.gz')
      .then(response => {
        if (!response.ok) throw new Error('Failed to load CSV file');
        return response.arrayBuffer();
      })
      .then(arrayBuffer => {
        setLoadingProgress(30);
        console.log('Decompressing gzip file...');
        
        const decompressed = pako.ungzip(new Uint8Array(arrayBuffer), { to: 'string' });
        setLoadingProgress(60);
        
        console.log('Parsing CSV (first', MAX_ROWS, 'rows only)...');
        return decompressed;
      })
      .then(csvText => {
        Papa.parse(csvText, {
          header: true,
          dynamicTyping: true,
          skipEmptyLines: true,
          worker: false,
          step: (results, parser) => {
            if (loadedRows.length < MAX_ROWS) {
              if (results.data && typeof results.data === 'object' && Object.keys(results.data).length > 0) {
                loadedRows.push(results.data);
              }
              setLoadingProgress(60 + (loadedRows.length / MAX_ROWS) * 35);
            } else {
              parser.abort();
              console.log('Stopped parsing after', MAX_ROWS, 'rows');
            }
          },
          complete: (results) => {
            console.log('✅ Data loaded:', loadedRows.length, 'rows');
            
            if (loadedRows.length > 0) {
              console.log('📋 Available columns:', Object.keys(loadedRows[0]));
              console.log('📊 First row sample:', loadedRows[0]);
            }
            
            if (loadedRows.length === 0) {
              setError('No valid data rows found in CSV file');
              setLoading(false);
              return;
            }
            
            setData(loadedRows);
            setFilteredData(loadedRows);
            setLoadingProgress(100);
            setLoading(false);
          },
          error: (parseError) => {
            setError('Error parsing CSV: ' + parseError.message);
            setLoading(false);
          }
        });
      })
      .catch(err => {
        console.error('Load error:', err);
        setError(
          'Error loading CSV: ' +
          err.message +
          '. Make sure preprocessed_df_merged.csv.gz is in public/data/ folder and install pako: npm install pako'
        );
        setLoading(false);
      });
  }, []);

  // Get unique values for filters - using EXACT column names from your CSV
   // Improved function to find column by trying multiple name variations
   const findColumnName = (preferredNames) => {
    if (!data || data.length === 0) return null;
    
    const availableColumns = Object.keys(data[0] || {});
    console.log('🔍 Available columns:', availableColumns);
    
    // Try exact match first
    for (const name of preferredNames) {
      if (availableColumns.includes(name)) {
        console.log(`✅ Found column: "${name}"`);
        return name;
      }
    }
    
    // Try case-insensitive match
    for (const name of preferredNames) {
      const found = availableColumns.find(col => 
        col.toLowerCase() === name.toLowerCase()
      );
      if (found) {
        console.log(`✅ Found column (case-insensitive): "${found}" (looking for "${name}")`);
        return found;
      }
    }
    
    // Try partial match (contains)
    for (const name of preferredNames) {
      const found = availableColumns.find(col => 
        col.toLowerCase().includes(name.toLowerCase()) || 
        name.toLowerCase().includes(col.toLowerCase())
      );
      if (found) {
        console.log(`✅ Found column (partial match): "${found}" (looking for "${name}")`);
        return found;
      }
    }
    
    console.warn(`⚠️ Column not found. Tried:`, preferredNames);
    console.warn(`   Available columns:`, availableColumns);
    return null;
  };

  // Get unique values for filters - improved with column name finding
  const getUniqueValues = (columnName, alternativeNames = []) => {
    if (!data || data.length === 0) return ['All'];
    
    const preferredNames = [columnName, ...alternativeNames];
    const actualColumnName = findColumnName(preferredNames);
    
    if (!actualColumnName) {
      return ['All'];
    }
    
    const values = data
      .map(row => row[actualColumnName])
      .filter(v => {
        if (v === null || v === undefined) return false;
        if (typeof v === 'string' && v.trim() === '') return false;
        if (typeof v === 'number' && isNaN(v)) return false;
        return true;
      });
    
    const uniqueValues = Array.from(new Set(values));
    console.log(`📊 Column "${actualColumnName}": ${uniqueValues.length} unique values`, uniqueValues.slice(0, 5));
    
    return ['All', ...uniqueValues].slice(0, 100);
  };

  // Extract unique years from CRASH DATE - improved
  const getUniqueYears = () => {
    if (!data || data.length === 0) return ['All'];
    
    // Find the date column
    const dateColumn = findColumnName(['CRASH DATE', 'CRASH_DATE', 'CRASH DATE', 'Date', 'date']);
    
    if (!dateColumn) {
      console.warn('⚠️ No date column found for extracting years');
      return ['All'];
    }
    
    console.log(`📅 Extracting years from column: "${dateColumn}"`);
    
    const years = data
      .map(row => {
        const crashDate = row[dateColumn];
        if (!crashDate) return null;
        
        try {
          // Handle different date formats
          let date;
          
          if (typeof crashDate === 'string') {
            // Try parsing as-is
            date = new Date(crashDate);
            
            // If that fails, try common formats
            if (isNaN(date.getTime())) {
              // Try MM/DD/YYYY
              const parts = crashDate.split('/');
              if (parts.length === 3) {
                date = new Date(parts[2], parts[0] - 1, parts[1]);
              }
            }
            
            // If still fails, try YYYY-MM-DD
            if (isNaN(date.getTime())) {
              date = new Date(crashDate.split(' ')[0]);
            }
          } else if (crashDate instanceof Date) {
            date = crashDate;
          } else {
            return null;
          }
          
          if (!isNaN(date.getTime())) {
            const year = date.getFullYear();
            // Validate year (reasonable range)
            if (year >= 2000 && year <= 2030) {
              return year;
            }
          }
        } catch (e) {
          console.warn('Error parsing date for year:', crashDate, e);
        }
        return null;
      })
      .filter(y => y !== null);
    
    const uniqueYears = Array.from(new Set(years)).sort((a, b) => a - b);
    console.log('✅ Years extracted:', uniqueYears);
    
    return uniqueYears.length > 0 ? ['All', ...uniqueYears] : ['All'];
  };

  // Extract unique months from CRASH DATE - improved
  const getUniqueMonths = () => {
    if (!data || data.length === 0) return ['All'];
    
    // Find the date column
    const dateColumn = findColumnName(['CRASH DATE', 'CRASH_DATE', 'CRASH DATE', 'Date', 'date']);
    
    if (!dateColumn) {
      console.warn('⚠️ No date column found for extracting months');
      // Fallback: return all months
      return ['All', 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    }
    
    console.log(`📅 Extracting months from column: "${dateColumn}"`);
    
    const months = data
      .map(row => {
        const crashDate = row[dateColumn];
        if (!crashDate) return null;
        
        try {
          // Handle different date formats
          let date;
          
          if (typeof crashDate === 'string') {
            date = new Date(crashDate);
            
            // If that fails, try common formats
            if (isNaN(date.getTime())) {
              const parts = crashDate.split('/');
              if (parts.length === 3) {
                date = new Date(parts[2], parts[0] - 1, parts[1]);
              }
            }
            
            if (isNaN(date.getTime())) {
              date = new Date(crashDate.split(' ')[0]);
            }
          } else if (crashDate instanceof Date) {
            date = crashDate;
          } else {
            return null;
          }
          
          if (!isNaN(date.getTime())) {
            const month = date.getMonth() + 1; // getMonth returns 0-11
            if (month >= 1 && month <= 12) {
              return month;
            }
          }
        } catch (e) {
          console.warn('Error parsing date for month:', crashDate, e);
        }
        return null;
      })
      .filter(m => m !== null && m >= 1 && m <= 12);
    
    const uniqueMonths = Array.from(new Set(months)).sort((a, b) => a - b);
    console.log('✅ Months extracted:', uniqueMonths);
    
    // If no months found, return all months as fallback
    return uniqueMonths.length > 0 ? ['All', ...uniqueMonths] : ['All', 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  };

  // Get injury types based on available columns
   // Get injury types from the dataset - tries multiple approaches
   const getInjuryTypes = () => {
    if (!data || data.length === 0) return ['All'];
    
    // First, try to find a direct injury type column
    const injuryTypeColumn = findColumnName([
      'PERSON_INJURY',
      'person_injury', 
      'Person Injury',
      'INJURY_TYPE',
      'injury_type',
      'Injury Type',
      'INJURY',
      'injury',
      'Injury'
    ]);
    
    // If we found a direct injury type column, use it
    if (injuryTypeColumn) {
      console.log(`✅ Found injury type column: "${injuryTypeColumn}"`);
      const uniqueTypes = getUniqueValues(injuryTypeColumn);
      return uniqueTypes.length > 1 ? uniqueTypes : ['All'];
    }
    
    // Otherwise, derive injury types from the data based on injury/killed counts
    console.log('⚠️ No direct injury type column found. Deriving from injury/killed data...');
    
    const injuryTypes = new Set(['All']);
    
    data.forEach(row => {
      // Get all injury counts
      const pedestriansInjured = parseInt(row['NUMBER OF PEDESTRIANS INJURED']) || 0;
      const pedestriansKilled = parseInt(row['NUMBER OF PEDESTRIANS KILLED']) || 0;
      const cyclistsInjured = parseInt(row['NUMBER OF CYCLIST INJURED']) || 0;
      const cyclistsKilled = parseInt(row['NUMBER OF CYCLIST KILLED']) || 0;
      const motoristsInjured = parseInt(row['NUMBER OF MOTORIST INJURED']) || 0;
      const motoristsKilled = parseInt(row['NUMBER OF MOTORIST KILLED']) || 0;
      const totalInjured = parseInt(row['NUMBER OF PERSONS INJURED']) || parseInt(row['INJURED_PERSONS']) || 0;
      const totalKilled = parseInt(row['NUMBER OF PERSONS KILLED']) || parseInt(row['KILLED_PERSONS']) || 0;
      
      // Create categories based on what happened
      if (pedestriansInjured > 0) injuryTypes.add('Pedestrian Injured');
      if (pedestriansKilled > 0) injuryTypes.add('Pedestrian Killed');
      if (cyclistsInjured > 0) injuryTypes.add('Cyclist Injured');
      if (cyclistsKilled > 0) injuryTypes.add('Cyclist Killed');
      if (motoristsInjured > 0) injuryTypes.add('Motorist Injured');
      if (motoristsKilled > 0) injuryTypes.add('Motorist Killed');
      
      // Also add general categories
      if (totalInjured > 0 && totalKilled === 0) injuryTypes.add('Injured Only');
      if (totalKilled > 0) injuryTypes.add('Fatalities');
      if (totalInjured === 0 && totalKilled === 0) injuryTypes.add('No Injuries');
    });
    
    const typesArray = Array.from(injuryTypes).filter(type => type !== 'All');
    console.log(`✅ Derived injury types from data:`, typesArray);
    
    return ['All', ...typesArray.sort()];
  };

  const monthNames = {
    All: 'All Months',
    1: 'January', 2: 'February', 3: 'March', 4: 'April',
    5: 'May', 6: 'June', 7: 'July', 8: 'August',
    9: 'September', 10: 'October', 11: 'November', 12: 'December'
  };

  // Apply filters - using EXACT column names
  const applyFilters = () => {
    let filtered = [...data];

    if (filters.borough !== 'All') {
      filtered = filtered.filter(row => {
        const borough = row['BOROUGH'];
        return borough && String(borough).toLowerCase() === String(filters.borough).toLowerCase();
      });
    }

    if (filters.year !== 'All') {
      filtered = filtered.filter(row => {
        const crashDate = row['CRASH DATE'];
        if (!crashDate) return false;
        try {
          const date = new Date(crashDate);
          return !isNaN(date.getTime()) && date.getFullYear() === parseInt(filters.year);
        } catch (e) {
          return false;
        }
      });
    }

    if (filters.vehicleType !== 'All') {
      filtered = filtered.filter(row => {
        const vehicleType = row['VEHICLE TYPE CODE 1'];
        return vehicleType && 
          String(vehicleType).toLowerCase().includes(String(filters.vehicleType).toLowerCase());
      });
    }

    if (filters.contributingFactor !== 'All') {
      filtered = filtered.filter(row => {
        const factor = row['CONTRIBUTING FACTOR VEHICLE 1'];
        return factor && 
          String(factor).toLowerCase().includes(String(filters.contributingFactor).toLowerCase());
      });
    }

    if (filters.injuryType !== 'All') {
      filtered = filtered.filter(row => {
        const injuryType = filters.injuryType.toLowerCase();
        
        // Get injury counts
        const pedestriansInjured = parseInt(row['NUMBER OF PEDESTRIANS INJURED']) || 0;
        const pedestriansKilled = parseInt(row['NUMBER OF PEDESTRIANS KILLED']) || 0;
        const cyclistsInjured = parseInt(row['NUMBER OF CYCLIST INJURED']) || 0;
        const cyclistsKilled = parseInt(row['NUMBER OF CYCLIST KILLED']) || 0;
        const motoristsInjured = parseInt(row['NUMBER OF MOTORIST INJURED']) || 0;
        const motoristsKilled = parseInt(row['NUMBER OF MOTORIST KILLED']) || 0;
        const totalInjured = parseInt(row['NUMBER OF PERSONS INJURED']) || parseInt(row['INJURED_PERSONS']) || 0;
        const totalKilled = parseInt(row['NUMBER OF PERSONS KILLED']) || parseInt(row['KILLED_PERSONS']) || 0;
        
        // Check for specific injury types (case-insensitive)
        if (injuryType.includes('pedestrian')) {
          if (injuryType.includes('injured')) {
            return pedestriansInjured > 0;
          } else if (injuryType.includes('killed')) {
            return pedestriansKilled > 0;
          } else {
            return pedestriansInjured > 0 || pedestriansKilled > 0;
          }
        } else if (injuryType.includes('cyclist')) {
          if (injuryType.includes('injured')) {
            return cyclistsInjured > 0;
          } else if (injuryType.includes('killed')) {
            return cyclistsKilled > 0;
          } else {
            return cyclistsInjured > 0 || cyclistsKilled > 0;
          }
        } else if (injuryType.includes('motorist')) {
          if (injuryType.includes('injured')) {
            return motoristsInjured > 0;
          } else if (injuryType.includes('killed')) {
            return motoristsKilled > 0;
          } else {
            return motoristsInjured > 0 || motoristsKilled > 0;
          }
        } else if (injuryType.includes('injured') && injuryType.includes('only')) {
          return totalInjured > 0 && totalKilled === 0;
        } else if (injuryType.includes('fatalities')) {
          return totalKilled > 0;
        } else if (injuryType.includes('no injuries')) {
          return totalInjured === 0 && totalKilled === 0;
        } else if (injuryType.includes('injured')) {
          return totalInjured > 0;
        } else if (injuryType.includes('killed')) {
          return totalKilled > 0;
        }
        
        // If it's a direct match (from a column), check the actual column value
        const injuryTypeColumn = findColumnName([
          'PERSON_INJURY',
          'person_injury',
          'INJURY_TYPE',
          'injury_type',
          'INJURY',
          'injury'
        ]);
        
        if (injuryTypeColumn) {
          const rowValue = row[injuryTypeColumn];
          return rowValue && String(rowValue).toLowerCase() === injuryType;
        }
        
        return true;
      });
    }

    if (filters.month !== 'All') {
      filtered = filtered.filter(row => {
        const crashDate = row['CRASH DATE'];
        if (!crashDate) return false;
        try {
          const date = new Date(crashDate);
          return !isNaN(date.getTime()) && (date.getMonth() + 1) === parseInt(filters.month);
        } catch (e) {
          return false;
        }
      });
    }

    setFilteredData(filtered);
    setReportGenerated(true);
    console.log('✅ Filtered records:', filtered.length);
  };

  const handleFilterChange = (filterName, value) => {
    setFilters(prev => ({
      ...prev,
      [filterName]: value
    }));
  };

  const handleReset = () => {
    setFilters({
      borough: 'All',
      year: 'All',
      vehicleType: 'All',
      contributingFactor: 'All',
      injuryType: 'All',
      month: 'All'
    });
    setFilteredData(data);
    setReportGenerated(false);
  };

  if (loading) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          height: '100vh',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          fontSize: '24px'
        }}
      >
        <div>
          <div style={{ marginBottom: '20px' }}>Loading crash data...</div>
          <div style={{ fontSize: '16px', opacity: 0.8, marginBottom: '20px' }}>
            Please wait while we decompress and load the dataset
          </div>
          <div style={{ 
            width: '400px', 
            height: '20px', 
            background: 'rgba(255,255,255,0.3)', 
            borderRadius: '10px',
            overflow: 'hidden'
          }}>
            <div style={{
              width: `${loadingProgress}%`,
              height: '100%',
              background: 'white',
              transition: 'width 0.3s ease'
            }}></div>
          </div>
          <div style={{ fontSize: '14px', marginTop: '10px' }}>
            {Math.round(loadingProgress)}%
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          height: '100vh',
          background: '#fc8181',
          color: 'white',
          padding: '40px',
          textAlign: 'center'
        }}
      >
        <h1 style={{ fontSize: '32px', marginBottom: '20px' }}>⚠️ Error Loading Data</h1>
        <p style={{ fontSize: '18px', marginBottom: '10px' }}>{error}</p>
      </div>
    );
  }

  // Get filter values using EXACT column names from your CSV
   // Get filter values using EXACT column names from your CSV + alternatives
   const boroughs = getUniqueValues('BOROUGH', ['borough', 'Borough']);
   const years = getUniqueYears();
   const vehicleTypes = getUniqueValues('VEHICLE TYPE CODE 1', [
     'VEHICLE_TYPE_CODE_1', 
     'vehicle type code 1',
     'Vehicle Type Code 1',
     'VEHICLE TYPE CODE 1'
   ]);
   const factors = getUniqueValues('CONTRIBUTING FACTOR VEHICLE 1', [
     'CONTRIBUTING_FACTOR_VEHICLE_1',
     'contributing factor vehicle 1',
     'Contributing Factor Vehicle 1',
     'CONTRIBUTING FACTOR VEHICLE 1'
   ]);
   const injuryTypes = getInjuryTypes();
   const months = getUniqueMonths();

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        padding: '20px'
      }}
    >
      <div
        style={{
          background: 'white',
          padding: '30px',
          borderRadius: '12px',
          maxWidth: '1400px',
          margin: '0 auto',
          boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
        }}
      >
        <h1
          style={{
            textAlign: 'center',
            color: '#2d3748',
            fontSize: '2.5rem',
            marginBottom: '10px'
          }}
        >
          🚗 NYC Vehicle Crash Analysis Dashboard
        </h1>
        <p
          style={{
            textAlign: 'center',
            color: '#718096',
            fontSize: '1.1rem',
            marginBottom: '30px'
          }}
        >
          Interactive visualization of vehicle crashes in New York City
        </p>

        {/* Stats Bar */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '20px',
            marginBottom: '30px'
          }}
        >
          <div
            style={{
              background: '#f7fafc',
              padding: '20px',
              borderRadius: '8px',
              textAlign: 'center'
            }}
          >
            <h3
              style={{
                color: '#718096',
                fontSize: '14px',
                marginBottom: '8px'
              }}
            >
              Total Records
            </h3>
            <p
              style={{
                fontSize: '32px',
                fontWeight: 'bold',
                color: '#2d3748'
              }}
            >
              {data.length.toLocaleString()}
            </p>
          </div>
          <div
            style={{
              background: '#f7fafc',
              padding: '20px',
              borderRadius: '8px',
              textAlign: 'center'
            }}
          >
            <h3
              style={{
                color: '#718096',
                fontSize: '14px',
                marginBottom: '8px'
              }}
            >
              Filtered Records
            </h3>
            <p
              style={{
                fontSize: '32px',
                fontWeight: 'bold',
                color: '#667eea'
              }}
            >
              {filteredData.length.toLocaleString()}
            </p>
          </div>
          <div
            style={{
              background: '#f7fafc',
              padding: '20px',
              borderRadius: '8px',
              textAlign: 'center'
            }}
          >
            <h3
              style={{
                color: '#718096',
                fontSize: '14px',
                marginBottom: '8px'
              }}
            >
              Total Injuries
            </h3>
            <p
              style={{
                fontSize: '32px',
                fontWeight: 'bold',
                color: '#48bb78'
              }}
            >
              {filteredData
                .reduce((sum, row) => {
                  // Try multiple column names and handle different data types
                  const injured = row['NUMBER OF PERSONS INJURED'] || 
                                 row['NUMBER_OF_PERSONS_INJURED'] || 
                                 row['INJURED_PERSONS'] ||
                                 0;
                  
                  // Convert to number safely
                  const numInjured = typeof injured === 'number' ? injured : parseInt(injured) || 0;
                  
                  return sum + (numInjured >= 0 ? numInjured : 0);
                }, 0)
                .toLocaleString()}
            </p>
          </div>
          <div
            style={{
              background: '#f7fafc',
              padding: '20px',
              borderRadius: '8px',
              textAlign: 'center'
            }}
          >
            <h3
              style={{
                color: '#718096',
                fontSize: '14px',
                marginBottom: '8px'
              }}
            >
              Total Killed
            </h3>
            <p
              style={{
                fontSize: '32px',
                fontWeight: 'bold',
                color: '#fc8181'
              }}
            >
              {filteredData
                .reduce(
                  (sum, row) => sum + (parseInt(row['NUMBER OF PERSONS KILLED']) || 0),
                  0
                )
                .toLocaleString()}
            </p>
          </div>
        </div>

        {/* Filters */}
        <div
          style={{
            background: '#f7fafc',
            padding: '20px',
            borderRadius: '8px',
            marginBottom: '20px'
          }}
        >
          <h2
            style={{
              color: '#2d3748',
              marginBottom: '20px'
            }}
          >
            📋 Filter Options
          </h2>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
              gap: '15px',
              marginBottom: '20px'
            }}
          >
            <div>
              <label
                style={{
                  display: 'block',
                  marginBottom: '5px',
                  color: '#4a5568',
                  fontWeight: '600'
                }}
              >
                Borough
              </label>
              <select
                value={filters.borough}
                onChange={(e) => handleFilterChange('borough', e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px',
                  border: '2px solid #e2e8f0',
                  borderRadius: '6px',
                  fontSize: '14px'
                }}
              >
                {boroughs.map(borough => (
                  <option key={borough} value={borough}>
                    {borough}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                style={{
                  display: 'block',
                  marginBottom: '5px',
                  color: '#4a5568',
                  fontWeight: '600'
                }}
              >
                Year
              </label>
              <select
                value={filters.year}
                onChange={(e) => handleFilterChange('year', e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px',
                  border: '2px solid #e2e8f0',
                  borderRadius: '6px',
                  fontSize: '14px'
                }}
              >
                {years.map(year => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                style={{
                  display: 'block',
                  marginBottom: '5px',
                  color: '#4a5568',
                  fontWeight: '600'
                }}
              >
                Vehicle Type
              </label>
              <select
                value={filters.vehicleType}
                onChange={(e) => handleFilterChange('vehicleType', e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px',
                  border: '2px solid #e2e8f0',
                  borderRadius: '6px',
                  fontSize: '14px'
                }}
              >
                {vehicleTypes.map(type => (
                  <option key={type} value={type}>
                    {String(type).length > 40 ? String(type).substring(0, 40) + '...' : type}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                style={{
                  display: 'block',
                  marginBottom: '5px',
                  color: '#4a5568',
                  fontWeight: '600'
                }}
              >
                Contributing Factor
              </label>
              <select
                value={filters.contributingFactor}
                onChange={(e) => handleFilterChange('contributingFactor', e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px',
                  border: '2px solid #e2e8f0',
                  borderRadius: '6px',
                  fontSize: '14px'
                }}
              >
                {factors.map(factor => (
                  <option key={factor} value={factor}>
                    {String(factor).length > 40 ? String(factor).substring(0, 40) + '...' : factor}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                style={{
                  display: 'block',
                  marginBottom: '5px',
                  color: '#4a5568',
                  fontWeight: '600'
                }}
              >
                Injury Type
              </label>
              <select
                value={filters.injuryType}
                onChange={(e) => handleFilterChange('injuryType', e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px',
                  border: '2px solid #e2e8f0',
                  borderRadius: '6px',
                  fontSize: '14px'
                }}
              >
                {injuryTypes.map(type => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                style={{
                  display: 'block',
                  marginBottom: '5px',
                  color: '#4a5568',
                  fontWeight: '600'
                }}
              >
                Month
              </label>
              <select
                value={filters.month}
                onChange={(e) => handleFilterChange('month', e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px',
                  border: '2px solid #e2e8f0',
                  borderRadius: '6px',
                  fontSize: '14px'
                }}
              >
                {months.map(m => (
                  <option key={m} value={m}>
                    {m === 'All' ? 'All Months' : monthNames[m]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              onClick={applyFilters}
              style={{
                padding: '12px 30px',
                fontSize: '16px',
                fontWeight: '700',
                color: 'white',
                background: 'linear-gradient(135deg, #48bb78 0%, #38a169 100%)',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
              }}
            >
              📊 Generate Report
            </button>

            <button
              onClick={handleReset}
              style={{
                padding: '12px 30px',
                fontSize: '16px',
                fontWeight: '600',
                color: 'white',
                background: '#fc8181',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer'
              }}
            >
              ↻ Reset Filters
            </button>
          </div>
        </div>

        {/* Show Dashboard only after report is generated */}
        {reportGenerated && filteredData.length > 0 && (
          <Dashboard
            data={filteredData}
            totalRecords={data.length}
            filteredRecords={filteredData.length}
          />
        )}

        {!reportGenerated && (
          <div
            style={{
              background: '#f7fafc',
              padding: '20px',
              borderRadius: '8px',
              marginTop: '20px'
            }}
          >
            <h2
              style={{
                color: '#2d3748',
                marginBottom: '15px'
              }}
            >
              ✅ Data Loaded Successfully!
            </h2>
            <p
              style={{
                color: '#718096',
                lineHeight: '1.6'
              }}
            >
              Your crash data is ready! This dashboard shows{' '}
              <strong>{data.length.toLocaleString()}</strong> records. Choose filters above and click
              <strong> Generate Report</strong> to see charts for the selected fields.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;