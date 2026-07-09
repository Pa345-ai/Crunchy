const fs = require('fs');
let car = fs.readFileSync('src/components/Car.tsx', 'utf-8');
car = car.replace("import React, { useLayoutEffect } { useRef, useMemo, useState, useEffect } from 'react';", "import React, { useRef, useMemo, useState, useEffect, useLayoutEffect } from 'react';");
fs.writeFileSync('src/components/Car.tsx', car);
