const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const app = express();
// app.set('trust proxy', 1);
app.use(express.json({ limit: '20kb' }));

// CORS — in production, restrict to your frontend domain
app.use(cors({
  origin: process.env.ALLOWED_ORIGIN || 'http://localhost:3000',
  methods: ['POST'],
}));

// Rate limiting: 20 requests per 15 minutes per IP
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: 'Too many requests. Please wait before trying again.' },
});
app.use('/api/analyze', limiter);

// Input validation
function validatePoem(text) {
  if (!text || typeof text !== 'string') return 'Poem text is required.';
  if (text.trim().length < 5) return 'Poem is too short.';
  if (text.length > 10000) return 'Poem is too long (max 10,000 characters).';
  return null;
}

// POST /api/analyze
app.post('/api/analyze', async (req, res) => {
  const { poem, language } = req.body;

  const validationError = validatePoem(poem);
  if (validationError) return res.status(400).json({ error: validationError });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(500).json({ error: 'Server misconfiguration: API key missing.' });

  const systemPrompt = `You are a legendary Multilingual Poetry Slam Coach specializing in Hindi, Hinglish, and English performance poetry. 
Analyze the given poem for live stage performance. Language preference: ${language || 'auto-detect'}.
Return ONLY valid JSON (no markdown, no backticks) with this exact structure:
{
  "timing": "M:SS",
  "rasa": "Hindi/Eng emotional rasa label",
  "overallScore": 8.5,
  "audience_vibe": "Energetic|Heavy|Quiet|Electric",
  "coaching": [
    {
      "line": "exact line from poem",
      "direction": "vocal delivery instruction",
      "body_language": "hand/body movement cue",
      "pause": "e.g. 1.5s or null",
      "energy": "High|Low|Steady"
    }
  ],
  "audience_reactions": [
    {
      "line_trigger": "short text fragment",
      "reaction": "Snaps|Murmurs|Silence|Cheers",
      "impact": "brief description"
    }
  ],
  "meter": "rhythm and flow feedback",
  "vocab": "vocabulary and word choice feedback",
  "exit_strategy": "instructions for final hold and stage exit",
  "rewrites": [
    {
      "original": "original line",
      "suggested": "improved line",
      "reason": "why this is stronger"
    }
  ]
}`;

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey}`;
    const payload = {
      contents: [{ parts: [{ text: poem }] }],
      system_instruction: { parts: [{ text: systemPrompt }] },
      generation_config: {
        response_mime_type: 'application/json',
        temperature: 0.7,
        max_output_tokens: 4096,
      },
    };

    const geminiRes = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!geminiRes.ok) {
      const errData = await geminiRes.json();
      const msg = errData?.error?.message || `Gemini API error ${geminiRes.status}`;
      return res.status(502).json({ error: msg });
    }

    const geminiData = await geminiRes.json();
    const rawText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return res.status(502).json({ error: 'Empty response from AI.' });

    // Parse and re-serialize to ensure clean JSON is returned
    const parsed = JSON.parse(rawText.replace(/```json|```/g, '').trim());
    return res.json(parsed);

  } catch (err) {
    console.error('Backend error:', err.message);
    if (err instanceof SyntaxError) {
      return res.status(502).json({ error: 'AI returned malformed data. Please try again.' });
    }
    return res.status(500).json({ error: 'Unexpected server error. Please try again.' });
  }
});

// Health check
app.get('/health', (_, res) => res.json({ status: 'ok' }));

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`🎤 PoeticPulse backend running on http://localhost:${PORT}`));
