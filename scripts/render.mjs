import fs from 'node:fs';
import { render } from '../.render/server.js';
const template = fs.readFileSync('index.template.html','utf8');
fs.writeFileSync('index.html',template.replace('<!-- PORTFOLIO_BODY -->',()=>render()));
