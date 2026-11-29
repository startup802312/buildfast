import express from 'express';
import multer from 'multer';
import { chatWithAssistant, recognizeMaterial, generateDeliveryAudio } from '../services/gemini';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

// POST chat message
router.post('/chat', async (req, res) => {
  const { message, previousInteractionId } = req.body;
  if (!message) return res.status(400).json({ error: 'message is required' });

  try {
    const result = await chatWithAssistant(message, previousInteractionId);
    res.json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'AI chat failed';
    res.status(500).json({ error: msg });
  }
});

// POST image material recognition
router.post('/recognize', upload.single('image'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Image file is required' });

  try {
    const base64 = req.file.buffer.toString('base64');
    const mimeType = req.file.mimetype;
    const result = await recognizeMaterial(base64, mimeType);
    res.json({ result });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Material recognition failed';
    res.status(500).json({ error: msg });
  }
});

// POST generate TTS audio for a message
router.post('/tts', async (req, res) => {
  const { message } = req.body;
  if (!message) return res.status(400).json({ error: 'message is required' });

  try {
    const audioBase64 = await generateDeliveryAudio(message);
    res.json({ audio: audioBase64, mimeType: 'audio/wav' });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'TTS generation failed';
    res.status(500).json({ error: msg });
  }
});

export default router;
