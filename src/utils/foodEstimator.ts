import { Nutrition } from '../types';

export interface FoodEstimateResult {
  matchedLabel: string;
  nutrition: Nutrition;
  confidence: 'high' | 'medium' | 'rough';
  note: string;
}

interface FoodEntry {
  label: string;
  keywords: string[];
  nutrition: Nutrition;
}

/**
 * Curated Singaporean hawker, kopitiam, cafe, and everyday nutrition reference database.
 * Values reflect typical Singapore Health Promotion Board (HPB) / standard single-serving portions.
 */
export const FOOD_ESTIMATE_DB: FoodEntry[] = [
  // Singaporean Hawker & Local Mains
  { label: 'Hainanese Chicken Rice (Steamed)', keywords: ['chicken rice', 'hainanese chicken', 'steamed chicken rice'], nutrition: { calories: 605, protein: 28, carbs: 74, fat: 21 } },
  { label: 'Roasted Chicken Rice', keywords: ['roasted chicken rice', 'roast chicken rice'], nutrition: { calories: 660, protein: 29, carbs: 74, fat: 26 } },
  { label: 'Cai Fan / Economy Rice (1 meat, 2 veg)', keywords: ['cai fan', 'cai png', 'economy rice', 'mixed veg rice', 'economic rice'], nutrition: { calories: 560, protein: 26, carbs: 68, fat: 19 } },
  { label: 'Yong Tau Foo (Clear Soup, 6 pcs + Bee Hoon)', keywords: ['yong tau foo', 'ytf'], nutrition: { calories: 410, protein: 24, carbs: 46, fat: 13 } },
  { label: 'Sliced Fish Soup with Rice / Bee Hoon', keywords: ['fish soup', 'sliced fish soup', 'fish bee hoon', 'teochew fish'], nutrition: { calories: 430, protein: 32, carbs: 54, fat: 8 } },
  { label: 'Fried Fish Soup with Milk', keywords: ['fried fish soup', 'fish soup with milk'], nutrition: { calories: 620, protein: 28, carbs: 62, fat: 28 } },
  { label: 'Thunder Tea Rice (Lei Cha)', keywords: ['thunder tea', 'lei cha'], nutrition: { calories: 480, protein: 20, carbs: 62, fat: 16 } },
  { label: 'Bak Chor Mee (Dry)', keywords: ['bak chor mee', 'bcm', 'minced meat noodles'], nutrition: { calories: 515, protein: 24, carbs: 60, fat: 20 } },
  { label: 'Fishball Noodles (Soup)', keywords: ['fishball noodle', 'fishball noodles', 'fishball mee'], nutrition: { calories: 380, protein: 20, carbs: 55, fat: 8 } },
  { label: 'Wanton Mee (Dry)', keywords: ['wanton mee', 'wonton mee', 'wanton noodle'], nutrition: { calories: 480, protein: 22, carbs: 62, fat: 15 } },
  { label: 'Ban Mian (Soup)', keywords: ['ban mian', 'you mian', 'mee hoon kueh'], nutrition: { calories: 475, protein: 26, carbs: 64, fat: 12 } },
  { label: 'Laksa', keywords: ['laksa', 'katong laksa'], nutrition: { calories: 615, protein: 22, carbs: 60, fat: 32 } },
  { label: 'Char Kway Teow', keywords: ['char kway teow', 'ckt', 'kway teow'], nutrition: { calories: 745, protein: 22, carbs: 80, fat: 37 } },
  { label: 'Hokkien Mee', keywords: ['hokkien mee', 'fried hokkien'], nutrition: { calories: 615, protein: 25, carbs: 74, fat: 24 } },
  { label: 'Nasi Lemak (with Chicken Wing & Egg)', keywords: ['nasi lemak'], nutrition: { calories: 660, protein: 24, carbs: 72, fat: 30 } },
  { label: 'Nasi Padang (Rendang & Veg)', keywords: ['nasi padang', 'beef rendang', 'rendang'], nutrition: { calories: 690, protein: 28, carbs: 70, fat: 32 } },
  { label: 'Nasi Briyani (Chicken)', keywords: ['briyani', 'biryani', 'nasi briyani'], nutrition: { calories: 750, protein: 32, carbs: 90, fat: 28 } },
  { label: 'Mee Siam', keywords: ['mee siam'], nutrition: { calories: 520, protein: 16, carbs: 74, fat: 18 } },
  { label: 'Mee Rebus', keywords: ['mee rebus'], nutrition: { calories: 555, protein: 18, carbs: 82, fat: 17 } },
  { label: 'Mee Soto', keywords: ['mee soto'], nutrition: { calories: 430, protein: 24, carbs: 56, fat: 12 } },
  { label: 'Bak Kut Teh with Rice', keywords: ['bak kut teh', 'bkt'], nutrition: { calories: 540, protein: 32, carbs: 52, fat: 22 } },
  { label: 'Chicken Porridge / Congee', keywords: ['porridge', 'congee', 'century egg porridge'], nutrition: { calories: 340, protein: 20, carbs: 48, fat: 7 } },
  { label: 'Mala Xiang Guo (1 pax bowl)', keywords: ['mala', 'mala xiang guo', 'mala tang'], nutrition: { calories: 680, protein: 30, carbs: 42, fat: 42 } },
  { label: 'Duck Rice (Braised)', keywords: ['duck rice', 'braised duck'], nutrition: { calories: 610, protein: 30, carbs: 72, fat: 22 } },
  { label: 'Char Siew / Roast Pork Rice', keywords: ['char siew', 'sio bak', 'roast pork rice'], nutrition: { calories: 640, protein: 26, carbs: 76, fat: 25 } },
  { label: 'Claypot Chicken Rice', keywords: ['claypot rice', 'claypot chicken'], nutrition: { calories: 620, protein: 32, carbs: 78, fat: 19 } },
  { label: 'Satay (6 sticks + peanut sauce)', keywords: ['satay'], nutrition: { calories: 420, protein: 28, carbs: 24, fat: 23 } },
  { label: 'Carrot Cake (Chai Tow Kway, White/Black)', keywords: ['carrot cake', 'chai tow kway'], nutrition: { calories: 480, protein: 12, carbs: 54, fat: 24 } },
  { label: 'Popiah (1 roll)', keywords: ['popiah'], nutrition: { calories: 190, protein: 6, carbs: 26, fat: 7 } },
  { label: 'Chwee Kueh (4 pcs)', keywords: ['chwee kueh'], nutrition: { calories: 310, protein: 5, carbs: 46, fat: 12 } },
  { label: 'Roti Prata (Plain, 1 pc)', keywords: ['roti prata', 'prata', 'prata kosong'], nutrition: { calories: 295, protein: 7, carbs: 42, fat: 11 } },
  { label: 'Egg Prata (1 pc)', keywords: ['egg prata', 'prata egg'], nutrition: { calories: 365, protein: 13, carbs: 42, fat: 16 } },
  { label: 'Thosai (Plain with Chutney)', keywords: ['thosai', 'dosa', 'dosai'], nutrition: { calories: 260, protein: 7, carbs: 44, fat: 6 } },
  { label: 'Kaya Butter Toast (2 slices)', keywords: ['kaya toast', 'kaya butter toast'], nutrition: { calories: 360, protein: 8, carbs: 50, fat: 14 } },
  { label: 'Soft-Boiled Eggs (2 pcs)', keywords: ['soft boiled egg', 'half boiled egg', 'boiled eggs', '2 eggs'], nutrition: { calories: 155, protein: 13, carbs: 1, fat: 11 } },
  { label: 'Curry Puff (1 pc)', keywords: ['curry puff', 'epok epok', 'old chang kee'], nutrition: { calories: 290, protein: 6, carbs: 32, fat: 15 } },
  { label: 'Pau / Steamed Bun (Char Siew / Chicken)', keywords: ['char siew pau', 'chicken pau', 'bao', 'pau'], nutrition: { calories: 245, protein: 9, carbs: 38, fat: 6 } },
  { label: 'Tau Huay / Soya Beancurd', keywords: ['tau huay', 'beancurd', 'soya beancurd'], nutrition: { calories: 190, protein: 10, carbs: 26, fat: 5 } },
  { label: 'Pad Kra Pao / Basil Chicken Rice', keywords: ['pad kra pao', 'basil chicken', 'basil pork'], nutrition: { calories: 580, protein: 32, carbs: 64, fat: 21 } },
  { label: 'Ramen (Tonkotsu / Shoyu)', keywords: ['ramen', 'tonkotsu', 'shoyu ramen'], nutrition: { calories: 640, protein: 28, carbs: 74, fat: 25 } },
  { label: 'Sushi / Salmon Don', keywords: ['salmon don', 'poke bowl', 'chirashi', 'sushi'], nutrition: { calories: 520, protein: 30, carbs: 66, fat: 14 } },
  { label: 'Bibimbap', keywords: ['bibimbap'], nutrition: { calories: 560, protein: 24, carbs: 78, fat: 16 } },
  { label: 'Fried Rice', keywords: ['fried rice', 'yang chow', 'egg fried rice'], nutrition: { calories: 610, protein: 18, carbs: 80, fat: 24 } },

  // Kopitiam & Cafe Drinks
  { label: 'Kopi O Kosong / Black Coffee / Americano', keywords: ['kopi o kosong', 'black coffee', 'americano', 'espresso', 'teh o kosong', 'green tea', 'oolong'], nutrition: { calories: 5, protein: 0, carbs: 1, fat: 0 } },
  { label: 'Kopi O (with sugar)', keywords: ['kopi o', 'teh o'], nutrition: { calories: 70, protein: 0, carbs: 17, fat: 0 } },
  { label: 'Kopi / Teh (with condensed milk)', keywords: ['kopi', 'teh', 'teh tarik'], nutrition: { calories: 145, protein: 3, carbs: 24, fat: 4 } },
  { label: 'Kopi C / Teh C (evaporated milk)', keywords: ['kopi c', 'teh c'], nutrition: { calories: 120, protein: 3, carbs: 18, fat: 4 } },
  { label: 'Iced Latte / Flat White / Cappuccino', keywords: ['latte', 'iced latte', 'oat latte', 'flat white', 'cappuccino', 'matcha latte'], nutrition: { calories: 140, protein: 7, carbs: 14, fat: 6 } },
  { label: 'Milo (Iced / Hot)', keywords: ['milo', 'milo dinosaur'], nutrition: { calories: 185, protein: 5, carbs: 29, fat: 5 } },
  { label: 'Bubble Tea / Milk Tea with Pearls', keywords: ['bubble tea', 'bbt', 'milk tea', 'boba', 'koi', 'liho', 'chicha'], nutrition: { calories: 360, protein: 3, carbs: 66, fat: 9 } },
  { label: 'Soy Milk (Fresh, Less Sugar)', keywords: ['soy milk', 'soya milk', 'mr bean'], nutrition: { calories: 120, protein: 8, carbs: 14, fat: 4 } },
  { label: 'Sugarcane / Fresh Fruit Juice', keywords: ['sugarcane', 'orange juice', 'fruit juice'], nutrition: { calories: 150, protein: 1, carbs: 36, fat: 0 } },

  // Everyday, Western & Snacks
  { label: 'Grilled Chicken Salad', keywords: ['chicken salad', 'caesar salad', 'salad bowl'], nutrition: { calories: 380, protein: 34, carbs: 18, fat: 19 } },
  { label: 'Avocado Toast with Egg', keywords: ['avocado toast', 'avo toast'], nutrition: { calories: 410, protein: 16, carbs: 34, fat: 23 } },
  { label: 'Oatmeal / Overnight Oats', keywords: ['oatmeal', 'oats', 'overnight oats'], nutrition: { calories: 340, protein: 14, carbs: 52, fat: 8 } },
  { label: 'Greek Yogurt Bowl', keywords: ['greek yogurt', 'yogurt', 'yoghurt'], nutrition: { calories: 180, protein: 18, carbs: 16, fat: 4 } },
  { label: 'Protein Shake / Whey Scoop', keywords: ['protein shake', 'whey', 'protein powder'], nutrition: { calories: 140, protein: 25, carbs: 5, fat: 2 } },
  { label: 'Chicken Breast (Grilled/Steamed, 150g)', keywords: ['chicken breast', 'grilled chicken'], nutrition: { calories: 245, protein: 45, carbs: 0, fat: 6 } },
  { label: 'Salmon Fillet (Grilled/Baked, 150g)', keywords: ['salmon', 'grilled salmon'], nutrition: { calories: 310, protein: 34, carbs: 0, fat: 19 } },
  { label: 'Pasta (Tomato / Aglio Olio / Carbonara)', keywords: ['pasta', 'spaghetti', 'aglio olio', 'carbonara', 'bolognese'], nutrition: { calories: 560, protein: 22, carbs: 72, fat: 20 } },
  { label: 'Burger (Single Beef / Chicken)', keywords: ['burger', 'mcspicy', 'big mac', 'cheeseburger'], nutrition: { calories: 540, protein: 27, carbs: 46, fat: 27 } },
  { label: 'Pizza (2 slices)', keywords: ['pizza'], nutrition: { calories: 550, protein: 22, carbs: 64, fat: 22 } },
  { label: 'Sandwich / Subway 6-inch', keywords: ['sandwich', 'subway', 'wrap'], nutrition: { calories: 390, protein: 22, carbs: 48, fat: 12 } },
  { label: 'Banana (1 medium)', keywords: ['banana'], nutrition: { calories: 105, protein: 1, carbs: 27, fat: 0 } },
  { label: 'Apple (1 medium)', keywords: ['apple'], nutrition: { calories: 95, protein: 0, carbs: 25, fat: 0 } },
  { label: 'Handful of Nuts / Almonds (30g)', keywords: ['almonds', 'nuts', 'walnuts', 'cashews', 'peanuts'], nutrition: { calories: 175, protein: 6, carbs: 6, fat: 15 } },
  { label: 'Bread / Toast (1 slice)', keywords: ['bread', 'toast', 'sourdough'], nutrition: { calories: 110, protein: 4, carbs: 21, fat: 1 } },
  { label: 'Steamed White Rice (1 bowl)', keywords: ['white rice', 'rice bowl', 'jasmine rice', 'brown rice'], nutrition: { calories: 240, protein: 4, carbs: 53, fat: 0 } },
  { label: 'French Fries (Regular)', keywords: ['fries', 'french fries'], nutrition: { calories: 320, protein: 4, carbs: 42, fat: 15 } },
  { label: 'Cake / Pastry / Croissant', keywords: ['cake', 'croissant', 'pastry', 'muffin', 'brownie', 'donut'], nutrition: { calories: 340, protein: 5, carbs: 42, fat: 17 } },
  { label: 'Ice Cream (1 scoop)', keywords: ['ice cream', 'gelato', 'acai'], nutrition: { calories: 230, protein: 4, carbs: 28, fat: 11 } },
];

/**
 * Search matching food suggestions as the user types.
 */
export function searchFoodSuggestions(query: string, limit = 5): FoodEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return FOOD_ESTIMATE_DB.filter(
    (entry) =>
      entry.label.toLowerCase().includes(q) ||
      entry.keywords.some((k) => k.includes(q) || q.includes(k))
  ).slice(0, limit);
}

/**
 * Estimates calories & macros from a free-text food name,
 * applying smart Singaporean & portion modifiers (less rice, kosong, siu dai, half, no skin, large, etc.).
 */
export function estimateNutritionFromName(rawInput: string): FoodEstimateResult {
  const input = rawInput.trim().toLowerCase();

  // Score best match in DB
  let best: FoodEntry | null = null;
  let bestScore = 0;

  for (const entry of FOOD_ESTIMATE_DB) {
    let score = 0;
    for (const kw of entry.keywords) {
      if (input === kw) score = Math.max(score, 100 + kw.length);
      else if (input.includes(kw)) score = Math.max(score, 60 + kw.length);
      else {
        // word overlap
        const kwWords = kw.split(' ');
        const matchedWords = kwWords.filter((w) => w.length > 2 && input.includes(w));
        if (matchedWords.length > 0) {
          score = Math.max(score, (matchedWords.length / kwWords.length) * 45);
        }
      }
    }
    if (score > bestScore) {
      bestScore = score;
      best = entry;
    }
  }

  let base: Nutrition;
  let matchedLabel: string;
  let confidence: 'high' | 'medium' | 'rough';

  if (best && bestScore >= 40) {
    base = { ...best.nutrition };
    matchedLabel = best.label;
    confidence = bestScore >= 60 ? 'high' : 'medium';
  } else {
    // Intelligent fallback heuristic based on food category words
    confidence = 'rough';
    matchedLabel = 'General meal estimate';
    if (/(drink|tea|coffee|juice|latte|milo|soda|coke|smoothie)/.test(input)) {
      base = { calories: 140, protein: 3, carbs: 24, fat: 3 };
    } else if (/(fruit|apple|orange|berry|mango|papaya|watermelon|grape|pear)/.test(input)) {
      base = { calories: 95, protein: 1, carbs: 24, fat: 0 };
    } else if (/(salad|veg|broccoli|spinach|soup)/.test(input)) {
      base = { calories: 290, protein: 18, carbs: 26, fat: 12 };
    } else if (/(cake|cookie|chip|chocolate|biscuit|snack|bar|puff|tart|kueh)/.test(input)) {
      base = { calories: 240, protein: 4, carbs: 32, fat: 11 };
    } else if (/(fried|crispy|crispy|curry|creamy|cheese|burger|pizza)/.test(input)) {
      base = { calories: 620, protein: 24, carbs: 64, fat: 29 };
    } else {
      base = { calories: 460, protein: 24, carbs: 54, fat: 16 };
    }
  }

  // Apply Singaporean & portion modifiers
  const notes: string[] = [];
  let mult = 1;

  if (/\b(half|0\.5|small|mini)\b/.test(input)) {
    mult *= 0.6;
    notes.push('smaller portion');
  } else if (/\b(large|upsize|big|double|2x|two|extra)\b/.test(input)) {
    mult *= 1.35;
    notes.push('larger portion');
  }

  if (/(less rice|half rice|no rice|siew dai rice)/.test(input)) {
    base.carbs = Math.max(5, Math.round(base.carbs * 0.55));
    base.calories = Math.max(120, base.calories - 120);
    notes.push('less rice');
  }
  if (/(kosong|unsweetened|0%|no sugar|zero sugar)/.test(input)) {
    base.carbs = Math.max(0, base.carbs - 16);
    base.calories = Math.max(5, base.calories - 65);
    notes.push('kosong / no sugar');
  } else if (/(siu dai|siew dai|less sweet|less sugar|25%|50%)/.test(input)) {
    base.carbs = Math.max(2, base.carbs - 8);
    base.calories = Math.max(15, base.calories - 35);
    notes.push('siu dai / less sugar');
  }
  if (/(no skin|skinless|breast|lean)/.test(input)) {
    base.fat = Math.max(2, Math.round(base.fat * 0.65));
    base.calories = Math.max(150, base.calories - 75);
    notes.push('lean / no skin');
  }
  if (/(with egg|add egg|\+ egg)/.test(input) && !matchedLabel.toLowerCase().includes('egg')) {
    base.calories += 80;
    base.protein += 6;
    base.fat += 6;
    notes.push('+ egg');
  }
  if (/\bsoup\b/.test(input) && matchedLabel.toLowerCase().includes('dry')) {
    base.fat = Math.max(4, base.fat - 8);
    base.calories = Math.max(200, base.calories - 75);
    notes.push('soup version');
  }

  const finalNutr: Nutrition = {
    calories: Math.max(0, Math.round((base.calories * mult) / 5) * 5),
    protein: Math.max(0, Math.round(base.protein * mult)),
    carbs: Math.max(0, Math.round(base.carbs * mult)),
    fat: Math.max(0, Math.round(base.fat * mult)),
  };

  return {
    matchedLabel,
    nutrition: finalNutr,
    confidence,
    note: notes.length > 0 ? `Adjusted for: ${notes.join(', ')}` : `Based on ${matchedLabel}`,
  };
}

/**
 * Compresses an uploaded/captured photo into a lightweight JPEG data URL
 * suitable for storing in localStorage and optional AI vision analysis.
 */
export function compressImageFile(file: File, maxDim = 480, quality = 0.72): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas unavailable'));
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Optional Gemini Vision photo analysis if user provides their own Gemini API key.
 */
export async function analyzeFoodPhotoWithGemini(
  photoDataUrl: string,
  apiKey: string
): Promise<{ name: string; nutrition: Nutrition; note: string }> {
  const base64 = photoDataUrl.split(',')[1] ?? '';
  const mimeType = photoDataUrl.match(/^data:(.*?);/)?.[1] ?? 'image/jpeg';

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: 'Identify the food in this photo (note Singaporean/Asian dishes accurately if applicable) and estimate calories and macros for the portion shown. Reply ONLY with valid JSON: {"name":"short dish name","calories":number,"protein":number,"carbs":number,"fat":number,"note":"brief 1-line portion note"}',
              },
              { inline_data: { mime_type: mimeType, data: base64 } },
            ],
          },
        ],
      }),
    }
  );

  if (!res.ok) {
    throw new Error(`Gemini API error (${res.status})`);
  }

  const data = await res.json();
  const rawText: string = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  const jsonMatch = rawText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('Could not parse AI response');
  const parsed = JSON.parse(jsonMatch[0]);
  return {
    name: String(parsed.name || 'Logged Meal'),
    nutrition: {
      calories: Math.max(0, Math.round(Number(parsed.calories) || 0)),
      protein: Math.max(0, Math.round(Number(parsed.protein) || 0)),
      carbs: Math.max(0, Math.round(Number(parsed.carbs) || 0)),
      fat: Math.max(0, Math.round(Number(parsed.fat) || 0)),
    },
    note: String(parsed.note || 'Estimated by Gemini Vision'),
  };
}
