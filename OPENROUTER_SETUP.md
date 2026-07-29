# OpenRouter Setup Guide

## Overview

The Kitchen Manager app now uses **OpenRouter** for AI-powered voice parsing. OpenRouter provides free access to high-quality open-source models like Mistral 7B with no credit card required.

## Why OpenRouter?

✅ **Free tier** - Completely free for Mistral 7B and other open models
✅ **Better rate limits** - More requests per minute than HuggingFace free tier
✅ **Reliable** - Professional API with consistent uptime
✅ **No quota exhaustion** - Unlike Google Gemini, no aggressive per-minute limits
✅ **Open source models** - Mistral 7B is a capable, lightweight model

## Setup Steps

### 1. Get Your API Key

1. Go to [openrouter.ai](https://openrouter.ai)
2. Click **"Sign Up"** (no credit card needed for free models)
3. After signup, go to **Settings** → **API Keys**
4. Create a new API key or copy your existing one

### 2. Add to .env.local

Create or edit `.env.local` in your project root:

```bash
# OpenRouter API Key (get from https://openrouter.ai)
OPENROUTER_API_KEY=sk_...

# AssemblyAI API Key (for transcription)
ASSEMBLYAI_API_KEY=sk_...
```

### 3. Restart Dev Server

```bash
npm run dev
```

The dev server will pick up the new environment variables automatically.

## How It Works

### Voice Input Flow

1. **User speaks** → Microphone records audio
2. **AssemblyAI transcribes** → Converts audio to text
3. **OpenRouter parses** → Mistral 7B extracts structured JSON
4. **Form auto-fills** → Fields populate with parsed data

### Models Used

- **Transcription**: AssemblyAI (free tier: 600 min/month)
- **Parsing**: Mistral 7B via OpenRouter (completely free)

### Sample Request

```
User says: "2 cups of milk in fridge"

AssemblyAI returns: "2 cups of milk in fridge"

Mistral 7B returns:
{
  "name": "milk",
  "category": "Dairy",
  "quantity": 2,
  "unit": "cups",
  "location": "fridge",
  "expiration_date": null,
  "confidence": 90
}

Form auto-fills with all this data!
```

## Free Tier Limits

### OpenRouter Free Models

- **Mistral 7B**: Completely free
- **Rate limit**: ~5 requests per minute (soft limit)
- **No daily cap**: Use as much as you want
- **No credit card required**

### AssemblyAI Free Tier

- **600 minutes per month**
- **Enough for ~100 daily voice inputs**
- **More than enough for testing/development**

## Debugging

If you get an error:

1. **Open DevTools** (F12 → Console)
2. **Check for logs** like:
   ```
   === PARSE REQUEST START ===
   API Key configured: true
   Raw OpenRouter response: {...}
   ✓ Direct JSON parse succeeded
   === PARSE REQUEST END ===
   ```

3. **Common issues**:
   - **"API key not configured"** → Check .env.local has OPENROUTER_API_KEY
   - **"OpenRouter error"** → Check API key is valid, restart dev server
   - **JSON parse failed** → Try simpler voice input (e.g., just say "milk" instead of complex sentence)

## Switching to Paid Models

If you want better performance or more requests:

1. Add credit to your OpenRouter account
2. Change model in `/app/api/voice/parse/route.ts`:
   ```js
   model: 'openai/gpt-4-turbo' // or any other model
   ```
3. Restart dev server

## More Information

- **OpenRouter Docs**: https://openrouter.ai/docs
- **Model used via OpenRouter**: google/gemini-2.0-flash-exp:free (Google Gemini experimental free model available through OpenRouter)
- **Free Model List**: https://openrouter.ai/models?filter=free

---

**Status**: ✅ All free, no paid requirements. Voice parsing works completely free via OpenRouter's free tier!
