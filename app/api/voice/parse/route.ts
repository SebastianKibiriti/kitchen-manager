import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { transcription, context } = await request.json();

    console.log('=== PARSE REQUEST START ===');
    console.log('Transcription:', transcription);
    console.log('Context:', context);

    if (!transcription) {
      return NextResponse.json(
        { error: 'No transcription provided' },
        { status: 400 }
      );
    }

    const apiKey = process.env.OPENROUTER_API_KEY;
    console.log('API Key configured:', !!apiKey && apiKey.length > 0);

    if (!apiKey || apiKey.trim() === '') {
      console.error('OPENROUTER_API_KEY is empty or missing');
      return NextResponse.json(
        { error: 'OpenRouter API key not configured' },
        { status: 500 }
      );
    }

    let prompt = '';

    if (context === 'meal') {
      prompt = `Extract meal information from this voice input: "${transcription}"

Return ONLY a valid JSON object with these fields. For each ingredient provide the QUANTITY PER SERVING as a number and the UNIT (e.g., g, kg, ml, l, pieces):
{
  "name": "the meal name",
  "description": "short description or empty string",
  "servings": 1,
  "suggested_ingredients": [
    {"name": "ingredient name", "quantity_per_serving": 100, "unit": "g", "notes": "optional"}
  ]
}

Example:
{
  "name": "Lasagne",
  "description": "Classic beef lasagne",
  "servings": 4,
  "suggested_ingredients": [
    {"name": "Ground beef", "quantity_per_serving": 100, "unit": "g"},
    {"name": "Lasagne sheets", "quantity_per_serving": 2, "unit": "pieces"},
    {"name": "Tomato sauce", "quantity_per_serving": 80, "unit": "g"}
  ]
}

Be precise. Return ONLY JSON, nothing else.`;
    } else {
      prompt = `Extract food item information from this voice input: "${transcription}"

Return ONLY a valid JSON object with these fields:
{
  "name": "item name",
  "category": "Vegetables|Fruits|Dairy|Meat|Grains|Beverages|Pantry|Frozen",
  "quantity": 1,
  "unit": "kg|g|l|ml|pieces",
  "expiration_date": "2026-02-20 or null",
  "location": "fridge|freezer|pantry|counter|fridge",
  "confidence": 85
}

Be precise. Return ONLY JSON, nothing else.`;
    }

    console.log('Prompt:', prompt);

    // Send request to OpenRouter with exponential backoff retries for transient errors (429/502/503)
    const maxAttempts = 4;
    let attempt = 0;
    let response;
    let responseBody: any = null;

    while (attempt < maxAttempts) {
      attempt++;
      try {
        response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'http://localhost:3000',
          },
          body: JSON.stringify({
            model: 'arcee-ai/trinity-large-preview:free',
            messages: [
              {
                role: 'user',
                content: prompt
              }
            ],
            temperature: 0.3,
            max_tokens: 500,
          }),
        });

        // Try to parse body (may fail if non-json)
        try {
          responseBody = await response.clone().json().catch(() => null);
        } catch (err) {
          responseBody = null;
        }

        if (response.ok) break; // success

        // If rate limit or server error, attempt retry with backoff
        if (response.status === 429 || response.status === 502 || response.status === 503 || response.status === 504) {
          const retryAfter = response.headers.get('Retry-After');
          const waitSeconds = retryAfter ? parseInt(retryAfter, 10) : Math.pow(2, attempt);
          console.warn(`OpenRouter returned ${response.status}, attempt ${attempt}/${maxAttempts}. Retrying after ${waitSeconds}s`);
          await new Promise(r => setTimeout(r, waitSeconds * 1000));
          continue;
        }

        // Non-retryable error
        console.error('OpenRouter API error (non-retryable):', responseBody || `status ${response.status}`);
        break;
      } catch (err) {
        console.error(`Network error on OpenRouter request (attempt ${attempt}):`, err);
        // wait and retry
        await new Promise(r => setTimeout(r, Math.pow(2, attempt) * 1000));
      }
    }

    if (!response || !response.ok) {
      console.error('OpenRouter final failure:', responseBody || (response && `status ${response.status}`));
      const status = response ? response.status : 500;
      throw new Error(`OpenRouter error: ${status}`);
    }

    const data = await response.json().catch(() => responseBody || {});
    const responseText = data.choices?.[0]?.message?.content || '';

    console.log('Raw OpenRouter response:', responseText);

    // Try to extract and parse JSON
    let parsedData;

    // First try: Direct JSON parse
    try {
      parsedData = JSON.parse(responseText);
      console.log('✓ Direct JSON parse succeeded');
    } catch (e) {
      console.log('Direct parse failed, attempting extraction...');

      // Second try: Extract JSON object
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        try {
          parsedData = JSON.parse(jsonMatch[0]);
          console.log('✓ Extracted JSON parse succeeded');
        } catch (e2) {
          console.log('Extracted JSON parse failed');
          // Fallthrough to fallback parsing for inventory/context-specific heuristics
          parsedData = null;
        }
      } else {
        console.log('No JSON object found in response');
        parsedData = null;
      }
    }

    // If AI didn't return JSON or extraction failed, try a local heuristic parser for receipts when context is inventory
    if (!parsedData && context === 'inventory') {
      console.warn('AI response not JSON; attempting local receipt parsing fallback');
      const lines = transcription.split(/\r?\n/).map((l: string) => l.trim()).filter(Boolean);
      const items: any[] = [];

      const ignorePatterns = [/^total/i, /^tax/i, /^vat/i, /^cash/i, /^card/i, /invoice/i, /subtotal/i, /payment/i, /^t\/paper/i];

      for (const line of lines) {
        const lower = line.toLowerCase();
        if (ignorePatterns.some(rx => rx.test(lower))) continue;

        // Try to capture price at end of line
        const priceMatch = line.match(/(.{2,120}?)\s+([0-9]+(?:[.,][0-9]{2,3})?)(?:\s*[#vV])?$/);
        if (priceMatch) {
          let namePart = priceMatch[1].replace(/[xX\|]+/g, '').trim();
          let priceRaw = priceMatch[2].replace(',', '.');
          const price = parseFloat(priceRaw);

          // try to detect quantity/unit inside namePart (e.g., 'WILD ROCKET 80g')
          const qtyMatch = namePart.match(/(\d+(?:[.,]\d+)?)\s*(g|kg|ml|l|ea|pcs|pieces|pack|x)/i);
          let quantity = 1;
          let unit = 'pieces';
          if (qtyMatch) {
            quantity = parseFloat(qtyMatch[1].replace(',', '.'));
            unit = qtyMatch[2].toLowerCase();
            // remove qty token from name
            namePart = namePart.replace(qtyMatch[0], '').trim();
          }

          items.push({ name: namePart, quantity, unit, price });
          continue;
        }

        // Try lines that have 'NAME qty unit' like 'BANANAS 1.5kg'
        const qtyLineMatch = line.match(/(.{2,80}?)\s+(\d+(?:[.,]\d+)?)\s*(g|kg|ml|l|ea|pcs|pieces|kg|pack)/i);
        if (qtyLineMatch) {
          const namePart = qtyLineMatch[1].trim();
          const quantity = parseFloat(qtyLineMatch[2].replace(',', '.'));
          const unit = qtyLineMatch[3].toLowerCase();
          items.push({ name: namePart, quantity, unit, price: null });
          continue;
        }
      }

      if (items.length > 0) {
        console.log('Local receipt parser produced items:', items);
        console.log('=== PARSE REQUEST END (FALLBACK) ===');
        return NextResponse.json({ items });
      }

      console.log('Local fallback parser found no items');
    }

    if (parsedData) {
      console.log('Final parsed data:', parsedData);
      console.log('=== PARSE REQUEST END ===');
      return NextResponse.json(parsedData);
    }

    // If we reach here, no parsed data available
    console.log('No parsed data available after all attempts');
    console.log('=== PARSE REQUEST END ===');
    return NextResponse.json({ error: 'Could not parse AI response as JSON and fallback parsing produced no items' }, { status: 500 });
  } catch (error) {
    console.error('=== PARSE ERROR ===');
    console.error('Error type:', error instanceof Error ? error.constructor.name : typeof error);
    console.error('Error message:', error instanceof Error ? error.message : String(error));
    console.error('Full error:', error);

    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';

    return NextResponse.json(
      { 
        error: `Parse failed: ${errorMessage}`,
        details: process.env.NODE_ENV === 'development' ? errorMessage : undefined
      },
      { status: 500 }
    );
  }
}
