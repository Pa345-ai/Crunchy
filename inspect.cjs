const fs = require('fs');
const buffer = fs.readFileSync('ferrari.glb');
// minimal glb parser to find json
const magic = buffer.readUInt32LE(0);
const jsonChunkLength = buffer.readUInt32LE(12);
const jsonChunkType = buffer.readUInt32LE(16);
const jsonString = buffer.toString('utf8', 20, 20 + jsonChunkLength);
const json = JSON.parse(jsonString);
console.log(json.nodes.map((n, i) => i + ": " + n.name));
