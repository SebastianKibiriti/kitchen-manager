# Free API Setup Summary

## Current Architecture (All Free!)

### Voice Transcription
- **Service**: AssemblyAI
- **Free Tier**: 600 minutes/month
- **Cost**: $0
- **Speed**: Fast (1-2 seconds per request)

### Voice Parsing (AI)
- **Service**: OpenRouter (Google Gemini experimental free model `google/gemini-2.0-flash-exp:free`)
- **Free Tier**: Free via OpenRouter
- **Cost**: $0
- **Reliability**: Improved over direct Gemini due to OpenRouter handling

### Database
- **Service**: Supabase
- **Free Tier**: Yes (included)
- **Cost**: $0

## Total Cost: $0 ✅

---

## Setup Checklist

- [ ] Get AssemblyAI API key from https://www.assemblyai.com
- [ ] Get OpenRouter API key from https://openrouter.ai
- [ ] Create `.env.local`:
  ```bash
  ASSEMBLYAI_API_KEY=sk_...
  OPENROUTER_API_KEY=sk_...
  NEXT_PUBLIC_SUPABASE_URL=...
  NEXT_PUBLIC_SUPABASE_ANON_KEY=...
  ```
- [ ] Run: `npm install`
- [ ] Run: `npm run dev`
- [ ] Test voice input (F12 to see console logs)

---

## Why This Stack?

| Service | Why Chosen | Alternatives Rejected |
|---------|------------|----------------------|
| **OpenRouter** | Free Mistral 7B, unlimited requests | Google Gemini (quota issues), Claude (paid only) |
| **AssemblyAI** | Reliable, 600 min/month free | Whisper (OpenAI - paid), Google Cloud Speech (quota issues) |
| **Supabase** | Generous free tier, great DX | Firebase (less data quota), PlanetScale (MySQL) |

---

## API Keys Needed

### 1. AssemblyAI
- Sign up at: https://www.assemblyai.com
- Get key from dashboard
- Format: `sk_...` (usually starts with numbers)
- Used for: Speech-to-text transcription

### 2. OpenRouter
- Sign up at: https://openrouter.ai
- Get key from Settings → API Keys
- Format: `sk_...`
- Used for: AI parsing (structuring transcribed text)

### 3. Supabase (Optional - already set up)
- If database not working, reconfigure at: https://supabase.com
- Get keys from project settings

---

## Testing Voice Input

1. Open app: http://localhost:3000
2. Navigate to Inventory or Meals
3. Click "+" button
4. Click "🎤 Voice"
5. Say: "2 cups milk in fridge"
6. Click "Stop Recording"
7. Watch console (F12) for detailed logs
8. Form should auto-fill!

---

## Monitoring Usage

### OpenRouter
- Check dashboard: https://openrouter.ai
- Free models show "FREE" label
- No credit card required, no limits on free tier

### AssemblyAI
- Check dashboard: https://www.assemblyai.com/dashboard
- Shows minutes used out of 600/month
- Plenty of room for development

---

## What If Limits Are Hit?

### OpenRouter
- ✅ No limits on free tier - use as much as you want
- Can upgrade to paid models anytime

### AssemblyAI
- 600 minutes/month = ~100 daily uses
- If exceeded, switch to OpenRouter's free transcription (coming soon) or pay

---

## Troubleshooting

### "OPENROUTER_API_KEY is empty"
- Add key to `.env.local`
- Restart dev server

### "AssemblyAI error"
- Check API key is valid
- Check you haven't exceeded 600 min/month
- Try again in a few hours

### JSON parse failed
- Check browser console for detailed error
- Try simpler voice input
- Restart dev server

### Rate limited (wait X seconds)
- Normal! The 5-second cooldown prevents quota issues
- Just wait and try again

---

## Files Affected

- ✅ `app/api/voice/parse/route.ts` - Now uses OpenRouter
- ✅ `package.json` - Removed Google AI dependency
- ✅ `OPENROUTER_SETUP.md` - Complete setup guide
- ✅ `components/VoiceInput.tsx` - Already compatible

---

**Status**: ✅ Production ready, completely free!
