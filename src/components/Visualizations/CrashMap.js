import React, { useMemo } from 'react';
import Plot from 'react-plotly.js';

function CrashMap({ data }) {
  const mapData = useMemo(() => {
    // Sample data for performance (max 1000 points)
    const sampledData = data.length > 1000 
      ? data.filter((_, i) => i % Math.ceil(data.length / 1000) === 0)
      : data;

    const validPoints = sampledData.filter(
      row => row.LATITUDE && row.LONGITUDE && 
             row.LATITUDE > 40 && row.LATITUDE < 41 &&
             row.LONGITUDE > -74.5 && row.LONGITUDE < -73.5
    );

    return [{
      type: 'scattermapbox',
      lat: validPoints.map(row => row.LATITUDE),
      lon: validPoints.map(row => row.LONGITUDE),
      mode: 'markers',
      marker: {
        size: 6,
        color: validPoints.map(row => row.FATAL ? 'red' : 'blue'),
        opacity: 0.6
      },
      text: validPoints.map(row => 
        `Borough: ${row.BOROUGH || 'Unknown'}<br>` +
        `Date: ${row.CRASH_DATE || 'Unknown'}<br>` +
        `Injuries: ${row.NUMBER_OF_PERSONS_INJURED || 0}`
      ),
      hoverinfo: 'text'
    }];
  }, [data]);

  return (
    <Plot
      data={mapData}
      layout={{
        autosize: true,
        margin: { l: 0, r: 0, t: 0, b: 0 },
        mapbox: {
          style: 'open-street-map',
          center: { lat: 40.7128, lon: -74.0060 },
          zoom: 9
        },
        hovermode: 'closest'
      }}
      config={{ responsive: true }}
      style={{ width: '100%', height: '500px' }}
    />
  );
}

export default CrashMap;