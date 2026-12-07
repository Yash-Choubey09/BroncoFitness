import { GoogleGenerativeAI } from '@google/generative-ai';
import { HfInference } from '@huggingface/inference';

const configuredKey = (key) => key && !/^YOUR_|^mocked_/i.test(key) ? key : null;

export const chatWithAssistant = async (req, res) => {
  const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
  if (!message) return res.status(400).json({ message: 'Enter a message for your coach.' });
  if (message.length > 4000) return res.status(400).json({ message: 'Messages must be 4,000 characters or fewer.' });

  const hfKey = configuredKey(process.env.HF_API_KEY);
  const geminiKey = configuredKey(process.env.GEMINI_API_KEY);
  if (!hfKey && !geminiKey) {
    return res.status(503).json({ message: 'AI coaching is unavailable until an AI provider is configured.' });
  }

  let providerError;
  if (hfKey) {
    try {
      const hf = new HfInference(hfKey);
      const response = await hf.chatCompletion({
        model: 'Qwen/Qwen2.5-72B-Instruct',
        messages: [
          { role: 'system', content: 'You are BroncoFitness, a supportive fitness coach. Give concise, general fitness guidance. Ask follow-up questions when personal context is missing. Do not diagnose, promise outcomes, or present estimates as measurements. Recommend a qualified clinician for medical concerns.' },
          { role: 'user', content: message },
        ],
        max_tokens: 500,
      });
      const reply = response.choices?.[0]?.message?.content?.trim();
      if (reply) return res.json({ reply });
      throw new Error('The AI provider returned an empty response.');
    } catch (error) {
      providerError = error;
      console.error('AI provider request failed.');
    }
  }

  if (geminiKey) {
    try {
      const genAI = new GoogleGenerativeAI(geminiKey);
      const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
      const prompt = `You are BroncoFitness, a supportive fitness coach. Give concise, general fitness guidance. Ask follow-up questions when personal context is missing. Do not diagnose, promise outcomes, or present estimates as measurements. Recommend a qualified clinician for medical concerns.\n\nUser message: ${message}`;
      const result = await model.generateContent(prompt);
      const reply = result.response.text().trim();
      if (reply) return res.json({ reply });
      throw new Error('The AI provider returned an empty response.');
    } catch (error) {
      providerError = error;
      console.error('AI provider request failed.');
    }
  }

  return res.status(502).json({ message: 'The AI coach could not respond right now. Please try again shortly.' });
};
