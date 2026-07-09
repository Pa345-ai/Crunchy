const fs = require('fs');
let app = fs.readFileSync('src/App.tsx', 'utf-8');
app = app.replace('disableNormalPass', '');
fs.writeFileSync('src/App.tsx', app);

let car = fs.readFileSync('src/components/Car.tsx', 'utf-8');
if (!car.includes('useLayoutEffect }')) {
  car = car.replace('import { useMemo, useRef, useState, useEffect } from \'react\';', 'import { useMemo, useRef, useState, useEffect, useLayoutEffect } from \'react\';');
}
if (!car.includes('useLayoutEffect }')) {
   car = car.replace('import React,', 'import React, { useLayoutEffect }');
}
fs.writeFileSync('src/components/Car.tsx', car);
