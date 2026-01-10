export function parseSearchQuery(query) {
    const lowerQuery = query.toLowerCase();
    const filters = {};
  
    // Parse Borough
    const boroughs = ['brooklyn', 'manhattan', 'queens', 'bronx', 'staten island'];
    boroughs.forEach(borough => {
      if (lowerQuery.includes(borough)) {
        filters.borough = borough.charAt(0).toUpperCase() + borough.slice(1);
      }
    });
  
    // Parse Year
    const yearMatch = lowerQuery.match(/\b(202[0-3]|2021|2022|2023)\b/);
    if (yearMatch) {
      filters.year = yearMatch[0];
    }
  
    // Parse Injury Type
    if (lowerQuery.includes('pedestrian')) {
      filters.injuryType = 'Pedestrian';
    } else if (lowerQuery.includes('cyclist')) {
      filters.injuryType = 'Cyclist';
    } else if (lowerQuery.includes('driver') || lowerQuery.includes('motorist')) {
      filters.injuryType = 'Occupant';
    }
  
    // Parse Vehicle Type
    if (lowerQuery.includes('sedan')) {
      filters.vehicleType = 'Sedan';
    } else if (lowerQuery.includes('suv')) {
      filters.vehicleType = 'Station Wagon/Sport Utility Vehicle';
    } else if (lowerQuery.includes('truck')) {
      filters.vehicleType = 'Truck';
    } else if (lowerQuery.includes('taxi')) {
      filters.vehicleType = 'Taxi';
    } else if (lowerQuery.includes('bus')) {
      filters.vehicleType = 'Bus';
    }
  
    // Parse months
    const months = {
      'january': '1', 'february': '2', 'march': '3', 'april': '4',
      'may': '5', 'june': '6', 'july': '7', 'august': '8',
      'september': '9', 'october': '10', 'november': '11', 'december': '12'
    };
    
    Object.entries(months).forEach(([monthName, monthNum]) => {
      if (lowerQuery.includes(monthName)) {
        filters.month = monthNum;
      }
    });
  
    return filters;
  }