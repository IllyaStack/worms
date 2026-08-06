const { PrismaClient } = require('./src/generated/prisma/index.js');
const { executeTickIfNeeded } = require('./src/lib/tickEngine.js'); // wait, tickEngine is TS, can't easily require it here unless compiled.
