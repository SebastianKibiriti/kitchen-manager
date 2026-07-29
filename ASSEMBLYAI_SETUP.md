# AssemblyAI Voice Transcription Setup

Your Kitchen Manager now uses **AssemblyAI** for audio transcription and **Google Gemini** for AI parsing. This guide walks you through the setup.

## API Requirements

### 1. AssemblyAI API Key
Used for converting audio to text (speech-to-text).

**Get your key:**
1. Go to [AssemblyAI Dashboard](https://www.assemblyai.com/)
2. Sign up for a free account
3. Go to your API tokens page
4. Copy your API key

**Add to `.env.local`:**
```bash
ASSEMBLYAI_API_KEY=your_api_key_here
GOOGLE_API_KEY=your_google_gemini_key
```

### 2. Google Gemini API Key
Used for parsing transcriptions into structured data.

**Get your key:**
1. Go to [Google AI Studio](https://aistudio.google.com/apikey)
2. Click "Create API Key"
3. Copy your key

## Voice Features in Kitchen Manager

### 1. **Inventory (Already Working)**
- Click **"+"** button → **"🎤 Voice"** tab
- Say: *"2 cups of milk in the fridge, expires in 2 weeks"*
- Form auto-populates with: name, quantity, unit, location, expiration date

### 2. **Meals (NEW)**
- Click **"+"** button → **"🎤 Voice"** tab
- Say: *"Spaghetti Carbonara, 4 servings"*
- Form auto-populates with: name, description, servings

## How It Works

### Voice Processing Flow

```
┌────────────────────────────────┐
│  User speaks into microphone   │
└──────────────┬─────────────────┘
               ↓
┌────────────────────────────────┐
│  Audio recorded as WebM/Opus   │
└──────────────┬─────────────────┘
               ↓
┌────────────────────────────────┐
│  Sent to AssemblyAI API        │
└──────────────┬─────────────────┘
               ↓
┌────────────────────────────────┐
│  "2 cups of milk in fridge"    │ (text transcription)
└──────────────┬─────────────────┘
               ↓
┌────────────────────────────────┐
│  Sent to Google Gemini API     │
└──────────────┬─────────────────┘
               ↓
┌────────────────────────────────────┐
│ {                                  │
│   name: "Milk",                    │
│   category: "Dairy",               │
│   quantity: 2,                     │
│   unit: "cups",                    │
│   location: "fridge",              │
│   expiration_date: "2026-02-20",   │
│   confidence: 92%                  │
│ }                                  │
└──────────────┬─────────────────────┘
               ↓
┌────────────────────────────────┐
│  Form fields auto-populate     │
│  User confirms & submits       │
└────────────────────────────────┘
```

## AssemblyAI Pricing

### Free Tier
✅ **600 minutes/month** of free transcription
✅ **Unlimited requests** to transcribe endpoint

### Paid Tier
- $0.015 per minute (after free tier)
- No setup fees
- Pay as you go

## Troubleshooting

### "ASSEMBLYAI_API_KEY not found"
- Check `.env.local` has: `ASSEMBLYAI_API_KEY=sk_...`
- Verify key is correct from AssemblyAI dashboard
- Restart dev server after adding key

### Transcription Fails
- Check that audio is clear
- Ensure microphone permissions are granted in browser
- Check browser console for detailed error messages
- Verify ASSEMBLYAI_API_KEY is valid

### Audio Upload Timeout
- Check your internet connection
- Try again with shorter audio (30 seconds)
- Verify API key has remaining quota

### Form Fields Don't Populate
- Check that Google API key is set
- Ensure transcription completed successfully
- Review browser console for errors

## Testing

### Test Inventory Voice
1. Go to **Inventory** page
2. Click **"+"** button
3. Click **"🎤 Voice"** tab
4. Say clearly: *"5 kg of chicken, freezer, expires next month"*
5. Watch fields populate!

### Test Meals Voice
1. Go to **Meals** page
2. Click **"+"** button
3. Click **"🎤 Voice"** tab
4. Say clearly: *"Chicken Pasta, hearty pasta dish, 6 servings"*
5. Watch fields populate!

## API Configuration Files

### `/app/api/voice/transcribe/route.ts`
- Handles audio upload to AssemblyAI
- Polls for transcription completion
- Returns text transcript

### `/app/api/voice/parse/route.ts`
- Receives transcription text
- Sends to Google Gemini API
- Returns structured JSON with parsed fields
- Auto-assigns to correct categories

## Environment Variables

```bash
# Required for voice transcription
ASSEMBLYAI_API_KEY=sk_...

# Required for voice parsing
GOOGLE_API_KEY=sk_...

# Already configured (Supabase)
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
```

## Free Tier Limitations

### AssemblyAI
- 600 minutes of transcription per month
- Suitable for personal/development use
- Upgrade when needed for production

### Google Gemini
- Unlimited free tier
- No rate limiting for small projects
- Ideal for parsing operations

## Supported Audio Formats

AssemblyAI accepts:
- WebM/Opus (default from browser recording)
- MP3, WAV, FLAC, PCM
- Various video formats (MP4, MOV, etc.)

## Next Steps

1. ✅ Add `ASSEMBLYAI_API_KEY` to `.env.local`
2. ✅ Add `GOOGLE_API_KEY` to `.env.local`
3. ✅ Test voice on Inventory page
4. ✅ Test voice on Meals page
5. ✅ Add ingredients/items via voice

You're all set! 🎤✨
