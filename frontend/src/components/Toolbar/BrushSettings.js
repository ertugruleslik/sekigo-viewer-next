'use client';

import React, { useState } from 'react';
import { usePDF } from '@/contexts/PDFContext';

const BrushSettings = () => {
  const { setBrushSize, setColor, color } = usePDF();
  const [activeSize, setActiveSize] = useState(1);

  const colors = [
    { name: 'black', value: '#1f1f1f' },
    { name: 'blue', value: '#1e6bc1' },
    { name: 'pink', value: '#d84b8a' },
    { name: 'green', value: '#2e8b3c' },
    { name: 'orange', value: '#f59f00' },
    { name: 'red', value: '#e03131' },
    { name: 'indigo', value: '#3946d4' },
    { name: 'teal', value: '#10b981' },
    { name: 'purple', value: '#6f42c1' },
  ];

  const sizes = [
    { value: 1, label: 'Ince', lineWidth: 14, lineHeight: 2 },
    { value: 4, label: 'Orta', lineWidth: 20, lineHeight: 3 },
    { value: 8, label: 'Kalın', lineWidth: 26, lineHeight: 4 },
  ];

  const handleSizeClick = (size) => {
    setActiveSize(size);
    setBrushSize(size);
  };

  return (
    <div className="brush-settings">
      <div className="brush-colors">
        {colors.map((c) => (
          <button
            key={c.name}
            type="button"
            className={`brush-color ${color === c.value ? 'active' : ''}`}
            style={{ backgroundColor: c.value }}
            onClick={() => setColor(c.value)}
            aria-label={`${c.name} color`}
          />
        ))}
      </div>
      <div className="brush-divider" />
      <div className="brush-size">
        <span className="brush-size-label">Kalınlık</span>
        <div className="brush-size-options">
          {sizes.map((size) => (
            <button
              key={size.value}
              type="button"
              className={`brush-size-button ${activeSize === size.value ? 'active' : ''}`}
              onClick={() => handleSizeClick(size.value)}
              aria-label={`${size.label} fırça`}
            >
              <span
                className="brush-size-line"
                style={{ width: `${size.lineWidth}px`, height: `${size.lineHeight}px` }}
              />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default BrushSettings;
