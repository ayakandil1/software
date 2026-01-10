import React, { useState } from 'react';
import './SearchBar.css';

function SearchBar({ onSearch }) {
  const [query, setQuery] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    onSearch(query);
  };

  return (
    <div className="search-bar-container">
      <form onSubmit={handleSubmit} className="search-form">
        <input
          type="text"
          className="search-input"
          placeholder='Try: "Brooklyn 2023 pedestrian crashes" or "Manhattan sedan driver"'
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button type="submit" className="search-button">
          🔍 Search
        </button>
      </form>
      <p className="search-hint">
        Search examples: Borough + Year + Injury Type, or Vehicle Type + Factor
      </p>
    </div>
  );
}

export default SearchBar;