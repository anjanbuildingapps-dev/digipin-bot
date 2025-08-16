const express = require('express');
const router = express.Router();
const { getDigiPin, getLatLngFromDigiPin } = require('../digipin');
const twilio = require('twilio');

// ---------------- Existing Routes ---------------- //

// POST /encode - Accepts JSON body { latitude, longitude }
router.post('/encode', (req, res) => {
  const { latitude, longitude } = req.body;
  try {
    const code = getDigiPin(latitude, longitude);
    res.json({ digipin: code });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// POST /decode - Accepts JSON body { digipin }
router.post('/decode', (req, res) => {
  const { digipin } = req.body;
  try {
    const coords = getLatLngFromDigiPin(digipin);
    res.json(coords);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// GET /encode?latitude=..&longitude=.. - URL query parameters
router.get('/encode', (req, res) => {
  const { latitude, longitude } = req.query;
  try {
    const code = getDigiPin(parseFloat(latitude), parseFloat(longitude));
    res.json({ digipin: code });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// GET /decode?digipin=.. - URL query parameters
router.get('/decode', (req, res) => {
  const { digipin } = req.query;
  try {
    const coords = getLatLngFromDigiPin(digipin);
    const mapsLink = `https://www.google.com/maps?q=${coords.latitude},${coords.longitude}`;
    res.json({
      latitude: coords.latitude,
      longitude: coords.longitude,
      mapsLink: mapsLink
    });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// ---------------- New WhatsApp Webhook Route ---------------- //

router.post('/whatsapp', (req, res) => {
  const incomingMsg = req.body.Body; // Message from user
  const from = req.body.From; // User's WhatsApp number

  let reply = '';

  // Handle ENCODE and DECODE commands
  if (incomingMsg.toUpperCase().startsWith('ENCODE')) {
    const parts = incomingMsg.split(' ');
    if (parts.length === 3) {
      const lat = parseFloat(parts[1]);
      const lon = parseFloat(parts[2]);
      try {
        const code = getDigiPin(lat, lon);
        reply = `DIGIPIN: ${code}`;
      } catch (e) {
        reply = `Error: ${e.message}`;
      }
    } else {
      reply = 'Use format: ENCODE <latitude> <longitude>';
    }
  } else if (incomingMsg.toUpperCase().startsWith('DECODE')) {
    const parts = incomingMsg.split(' ');
    if (parts.length === 2) {
      const pin = parts[1];
      try {
        const coords = getLatLngFromDigiPin(pin);
        reply = `Latitude: ${coords.latitude}, Longitude: ${coords.longitude}\nGoogle Maps: https://www.google.com/maps?q=${coords.latitude},${coords.longitude}`;
      } catch (e) {
        reply = `Error: ${e.message}`;
      }
    } else {
      reply = 'Use format: DECODE <digipin>';
    }
  } else {
    reply = 'Send ENCODE <lat> <lon> or DECODE <digipin>';
  }

  // Send response back to WhatsApp
  const MessagingResponse = twilio.twiml.MessagingResponse;
  const twiml = new MessagingResponse();
  twiml.message(reply);

  res.writeHead(200, { 'Content-Type': 'text/xml' });
  res.end(twiml.toString());
});

module.exports = router;
