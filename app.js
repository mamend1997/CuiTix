'use strict';

const fs = require('node:fs');
const path = require('node:path');

process.env.NODE_ENV = 'production';
process.env.HOSTNAME = process.env.HOSTNAME || '0.0.0.0';
process.env.PORT = process.env.PORT || '3000';

const standaloneServer = path.join(__dirname, 'server.js');
if (fs.existsSync(standaloneServer)) {
  require(standaloneServer);
} else {
  const next = require('next');
  const { createServer } = require('node:http');
  const app = next({ dev: false, hostname: process.env.HOSTNAME, port: Number(process.env.PORT) });
  const handle = app.getRequestHandler();
  app.prepare().then(() => {
    createServer((request, response) => handle(request, response)).listen(Number(process.env.PORT), process.env.HOSTNAME);
  });
}
