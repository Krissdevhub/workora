process.env.NODE_OPTIONS = ((process.env.NODE_OPTIONS || '') + ' --max-http-header-size=2097152').trim();
require('next/dist/bin/next');

