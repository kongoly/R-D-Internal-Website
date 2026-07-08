/**
 * src/components/TagFilter.js
 * Tag sidebar used by Products page.
 * Responsibilities:
 * - derive unique tag list from products
 * - track selected tags
 * - report selected tags upward to parent filter logic
 */
import React, { useState } from 'react';
import Button from '../components/Buttons';
import '../css/TagFilter.css';
import '../css/ScrollbarLight.css';
import '../css/Buttons.css';
import { resolveTxtValue } from '../config/runtimeConfig';

const TagFilter = ({ products, onFilterChange }) => {
  // Current selected tag set in the sidebar UI.
  const [selectedTags, setSelectedTags] = useState([]);
  const titleText = resolveTxtValue('links.txt', 'ui.tagFilter.title', '');
  const clearText = resolveTxtValue('links.txt', 'ui.tagFilter.clearButton', '');

  const tags = Array.from(
    new Set(products.flatMap((product) => product.tags))
  ).sort();

  const handleCheckboxChange = (tag) => {
    const updatedTags = selectedTags.includes(tag)
      ? selectedTags.filter((t) => t !== tag)
      : [...selectedTags, tag];

    setSelectedTags(updatedTags);
    // Keep parent filter update after local state change.
    setTimeout(() => onFilterChange(updatedTags), 0);
  };

  const handleClearTags = () => {
    if (selectedTags.length > 0) {
      setSelectedTags([]);
      onFilterChange([]);
    }
  };

  return (
    <div className="tag-filter">
      <div className="tag-filter-header">
        <h3>{titleText}</h3>
      </div>

      <div className="tag-list scrollbar">
        {tags.map((tag, index) => (
          <label key={tag} className="tag-checkbox fade-in" style={{ animationDelay: `${index * 0.03}s` }}>
            <input
              type="checkbox"
              checked={selectedTags.includes(tag)}
              onChange={() => handleCheckboxChange(tag)}
            />
            {tag}
          </label>
        ))}
      </div>

      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <Button variant="secondary" as="button" onClick={handleClearTags}>
          {clearText}
        </Button>
      </div>
    </div>
  );
};

export default TagFilter;

