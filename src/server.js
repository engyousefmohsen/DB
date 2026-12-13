require('dotenv').config();
const path = require('path');
const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '100kb' }));
app.use((req, _res, next) => { req.body ??= {}; next(); });   // Express 5 leaves body undefined when none is sent

app.use('/api', require('./routes/api'));
app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));

// The storefront (public/) is served by the same server, so there is no CORS to configure.
app.use(express.static(path.join(__dirname, '..', 'public')));

// Express 5 forwards errors from async handlers here.
app.use((err, _req, res, _next) => {
  console.error(err);
  const detail = process.env.NODE_ENV === 'production' ? '' : `: ${err.message}`;
  res.status(err.status || 500).json({ error: `Something went wrong${detail}` });
});

app.listen(PORT, () => console.log(`MEGATRONICS running on http://localhost:${PORT}`));
