export function aggregateByDate(data) {
    const dateMap = {};
    
    data.forEach(row => {
      if (row.CRASH_DATE) {
        const date = row.CRASH_DATE.split(' ')[0];
        dateMap[date] = (dateMap[date] || 0) + 1;
      }
    });
    
    return dateMap;
  }
  
  export function aggregateByBorough(data) {
    const boroughMap = {};
    
    data.forEach(row => {
      if (row.BOROUGH) {
        boroughMap[row.BOROUGH] = (boroughMap[row.BOROUGH] || 0) + 1;
      }
    });
    
    return boroughMap;
  }
  
  export function getTopN(data, field, n = 10) {
    const countMap = {};
    
    data.forEach(row => {
      if (row[field]) {
        countMap[row[field]] = (countMap[row[field]] || 0) + 1;
      }
    });
    
    return Object.entries(countMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, n);
  }