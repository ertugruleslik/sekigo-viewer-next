'use client';

import React from 'react';

const ColorLayerControl = ({ onColorToggle }) => {
  const colorLayers = [
    { name: 'Cyan', key: 'cyan' },
    { name: 'Magenta', key: 'magenta' },
    { name: 'Yellow', key: 'yellow' },
    { name: 'Black', key: 'black' },
  ];

  return (
    <div id="color-options">
      {colorLayers.map((layer) => (
        <div
          key={layer.key}
          className="color-layer"
          data-color={layer.key}
          onClick={() => onColorToggle && onColorToggle(layer.key)}
        >
          {layer.name}
        </div>
      ))}
    </div>
  );
};

export default ColorLayerControl;
