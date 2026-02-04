'use client';

import React, { useState } from 'react';
import { colorTypeFormat, egInkToRGB } from '@/lib/utils/annotationUtils';

const ColorSeparation = ({ inks, visible, onColorChange }) => {
  const [selectedColors, setSelectedColors] = useState({});

  const handleColorToggle = (colorKey, isChecked) => {
    setSelectedColors(prev => ({
      ...prev,
      [colorKey]: isChecked
    }));

    if (onColorChange) {
      onColorChange(colorKey, isChecked);
    }
  };

  if (!visible || !inks || inks.length === 0) return null;

  return (
    <div className="color-list">
      <div id="inkList">
        {inks.map((ink, index) => {
          const [red, green, blue] = egInkToRGB(
            parseFloat(ink["egInk:r"]),
            parseFloat(ink["egInk:g"]),
            parseFloat(ink["egInk:b"])
          );
          const rgbColor = `rgb(${red},${green},${blue})`;
          const colorLabel = colorTypeFormat(ink);
          const colorKey = `${red},${green},${blue}`;

          return (
            <label key={index} className="check-item">
              <input
                type="checkbox"
                value={colorLabel}
                defaultChecked={true}
                data-color={colorKey}
                onChange={(e) => handleColorToggle(colorKey, e.target.checked)}
              />
              {colorLabel}
              <span
                className="checkmark"
                style={{
                  backgroundColor: rgbColor,
                  border: `3px solid ${rgbColor}`
                }}
              ></span>
            </label>
          );
        })}
      </div>
    </div>
  );
};

export default ColorSeparation;
