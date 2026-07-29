# Voice Parsing - Robust Implementation

## What Changed

The parse API has been completely rewritten for **reliability and clarity**:

### Key Improvements

1. **Simplified Prompts** - No complex system prompts, just direct instructions
2. **Better Error Handling** - Detailed logging at every step
3. **Flexible JSON Parsing** - Multiple fallback strategies
4. **Error Messages** - Clear feedback on what went wrong
5. **Developer Friendly** - Console logs show exactly what's happening

## How It Works Now

### Step 1: Transcription
```
User speaks → AssemblyAI converts to text
Example: "2 cups of milk in fridge expires in 2 weeks"
```

### Step 2: Parsing with Gemini
```
Text sent to Gemini with simple prompt:
"Extract food item information from: '2 cups of milk...'"

Gemini returns:
{
  "name": "Milk",
  "category": "Dairy",
  "quantity": 2,
  "unit": "cups",
  "location": "fridge",
  "expiration_date": "2026-02-20",
  "confidence": 90
}
```

### Step 3: Auto-Fill Form
```
Frontend receives JSON
Automatically fills form fields:
- Name field ← "Milk"
- Category ← "Dairy"
- Quantity ← 2
- Unit ← "cups"
- Location ← "fridge"
- Expiration ← "2026-02-20"
```

## Debugging Console Logs

When you use voice input, check Browser DevTools (F12 → Console) for:

### Success Case
```
=== PARSE REQUEST START ===
Transcription: 2 cups of milk in fridge
Context: inventory
API Key configured: true
Prompt: Extract food item information from: "2 cups of milk..."
Raw Gemini response: {
  "name": "Milk",
  "category": "Dairy",
  ...
}
✓ Direct JSON parse succeeded
Final parsed data: {...}
=== PARSE REQUEST END ===
```

### Error Case
```
=== PARSE REQUEST START ===
...
Error type: Error
Error message: Google API key not configured
Full error: [Error object]
```

## Common Issues & Solutions

### Issue 1: "AI service not configured"
**Cause:** `GOOGLE_API_KEY` is empty or missing

**Solution:**
1. Open `.env.local`
2. Add: `GOOGLE_API_KEY=sk_...` (from Google AI Studio)
3. Restart dev server: `npm run dev`

### Issue 2: "Parse failed: Could not parse AI response"
**Cause:** Gemini didn't return valid JSON

**Solution:**
1. Check console logs (look for "Raw Gemini response:")
2. Speak more clearly and try again
3. Use shorter phrases: "milk in fridge" instead of complex sentences

### Issue 3: "No JSON found in response"
**Cause:** Gemini returned text instead of JSON

**Solution:**
1. The prompt is too complex for Gemini
2. Restart server to reload updated prompt
3. Try simpler input

## API Endpoint Details

### POST /api/voice/parse

**Request:**
```json
{
  "transcription": "2 cups of milk in fridge",
  "context": "inventory"
}
```

**Response (Success):**
```json
{
  "name": "Milk",
  "category": "Dairy",
  "quantity": 2,
  "unit": "cups",
  "location": "fridge",
  "expiration_date": "2026-02-20",
  "confidence": 90
}
```

**Response (Error):**
```json
{
  "error": "Parse failed: Google API key not configured",
  "details": "..."
}
```

## Form Auto-Fill Examples

### Inventory Form
Input: "2 kg chicken in freezer expires next month"
```
Name: Chicken
Category: Meat (auto-selected)
Quantity: 2
Unit: kg (auto-selected)
Location: Freezer (auto-selected)
Expiration: 2026-03-13
```

### Meals Form
Input: "Spaghetti Carbonara for 4 people"
```
Name: Spaghetti Carbonara
Description: (auto-filled if possible)
Servings: 4
Suggested Ingredients: (auto-added if available)
  - Pasta: 400g
  - Eggs: 4
  - Bacon: 200g
  - Cheese: 100g
```

## Testing Voice Input

1. **Go to Inventory**
   - Click "+" button
   - Switch to "🎤 Voice" tab
   - Say: "2 cups milk in fridge"
   - Check console (F12) for logs
   - Form should auto-fill

2. **Go to Meals**
   - Click "+" button
   - Switch to "🎤 Voice" tab
   - Say: "Spaghetti Carbonara for 4"
   - Check console for logs
   - Form should auto-fill with ingredients

## What to Check if It Fails

### In Browser Console (F12)
- [ ] Look for "PARSE REQUEST START" logs
- [ ] Check "API Key configured: true"
- [ ] Look for "Raw Gemini response:"
- [ ] Check for JSON parse success message
- [ ] Look for errors in red text

### In .env.local
- [ ] `GOOGLE_API_KEY=sk_...` (not empty)
- [ ] `ASSEMBLYAI_API_KEY=sk_...` (not empty)

### In Server
- [ ] Dev server running: `npm run dev`
- [ ] No TypeScript errors
- [ ] Port 3000 accessible

## Future Improvements

- [ ] Add voice feedback confirmation
- [ ] Show confidence score to user
- [ ] Allow user to edit before submitting
- [ ] Support more complex meal descriptions
- [ ] Auto-detect units (cups → ml conversion)

## Files Modified

- `app/api/voice/parse/route.ts` - Core parsing logic
- `components/VoiceInput.tsx` - Frontend error handling
- `app/meals/page.tsx` - Meal form handling

All changes maintain backward compatibility with existing code.
