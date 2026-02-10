// Unified AI Service - Multi-provider with automatic fallback
// Priority: Ollama (free/local) -> OpenAI -> Gemini -> Demo

const OLLAMA_BASE_URL = process.env.OLLAMA_URL || 'http://localhost:11434';

// ============= RECIPE CACHE =============
// In-memory cache for recipes (in production, use Redis or database)
const recipeCache = {
  options: new Map(),    // Cache for recipe options
  recipes: new Map(),    // Cache for full recipes
  substitutions: new Map() // Cache for ingredient substitutions
};

// Cache settings
const CACHE_CONFIG = {
  maxAge: 24 * 60 * 60 * 1000, // 24 hours in milliseconds
  maxEntries: 100              // Max entries per cache type
};

// Generate cache key from parameters
function getCacheKey(type, ...params) {
  return `${type}:${params.map(p => String(p).toLowerCase().trim()).join(':')}`;
}

// Get from cache
function getFromCache(cacheType, key) {
  const cache = recipeCache[cacheType];
  if (!cache) return null;
  
  const entry = cache.get(key);
  if (!entry) return null;
  
  // Check if expired
  if (Date.now() - entry.timestamp > CACHE_CONFIG.maxAge) {
    cache.delete(key);
    console.log(`[Cache] Expired entry removed: ${key}`);
    return null;
  }
  
  console.log(`[Cache] HIT for ${key}`);
  return entry.data;
}

// Save to cache
function saveToCache(cacheType, key, data) {
  const cache = recipeCache[cacheType];
  if (!cache) return;
  
  // Enforce max entries (remove oldest if exceeded)
  if (cache.size >= CACHE_CONFIG.maxEntries) {
    const oldestKey = cache.keys().next().value;
    cache.delete(oldestKey);
    console.log(`[Cache] Removed oldest entry: ${oldestKey}`);
  }
  
  cache.set(key, {
    data: data,
    timestamp: Date.now()
  });
  
  console.log(`[Cache] SAVED: ${key}`);
}

// Get cache statistics
function getCacheStats() {
  return {
    options: recipeCache.options.size,
    recipes: recipeCache.recipes.size,
    substitutions: recipeCache.substitutions.size,
    maxAge: CACHE_CONFIG.maxAge / 1000 / 60 / 60 + ' hours'
  };
}

// Clear cache
function clearCache(cacheType = null) {
  if (cacheType && recipeCache[cacheType]) {
    recipeCache[cacheType].clear();
  } else {
    recipeCache.options.clear();
    recipeCache.recipes.clear();
    recipeCache.substitutions.clear();
  }
  console.log(`[Cache] Cleared: ${cacheType || 'all'}`);
}

// Provider status tracking
const providerStatus = {
  ollama: { available: true, lastError: null },
  openai: { available: true, lastError: null },
  gemini: { available: true, lastError: null }
};

// ============= OLLAMA PROVIDER =============
async function callOllama(prompt, model = 'llama3.2') {
  try {
    console.log(`[Ollama] Calling with model: ${model}...`);
    
    const response = await fetch(`${OLLAMA_BASE_URL}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: model,
        prompt: prompt,
        stream: false,
        options: { temperature: 0.7 }
      }),
      signal: AbortSignal.timeout(120000) // 2 minute timeout
    });

    if (!response.ok) {
      throw new Error(`Ollama error ${response.status}`);
    }

    const data = await response.json();
    providerStatus.ollama.available = true;
    return data.response;
  } catch (error) {
    providerStatus.ollama.available = false;
    providerStatus.ollama.lastError = error.message;
    throw error;
  }
}

// ============= OPENAI PROVIDER =============
async function callOpenAI(prompt) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey || apiKey === 'your_openai_api_key_here') {
    throw new Error('OpenAI API key not configured');
  }

  try {
    console.log('[OpenAI] Calling API...');
    
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: 'You are a professional chef. Always respond with valid JSON only, no additional text.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.7,
        max_tokens: 2000
      }),
      signal: AbortSignal.timeout(60000)
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`OpenAI error: ${error.error?.message || response.status}`);
    }

    const data = await response.json();
    providerStatus.openai.available = true;
    return data.choices[0].message.content;
  } catch (error) {
    providerStatus.openai.available = false;
    providerStatus.openai.lastError = error.message;
    throw error;
  }
}

// ============= GEMINI PROVIDER =============
async function callGemini(prompt) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Gemini API key not configured');
  }

  try {
    console.log('[Gemini] Calling API...');
    
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 2000
          }
        }),
        signal: AbortSignal.timeout(60000)
      }
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Gemini error: ${error.error?.message || response.status}`);
    }

    const data = await response.json();
    providerStatus.gemini.available = true;
    return data.candidates[0].content.parts[0].text;
  } catch (error) {
    providerStatus.gemini.available = false;
    providerStatus.gemini.lastError = error.message;
    throw error;
  }
}

// ============= MULTI-PROVIDER CALL WITH FALLBACK =============
async function callAIWithFallback(prompt) {
  const providers = [
    { name: 'Ollama', call: () => callOllama(prompt) },
    { name: 'OpenAI', call: () => callOpenAI(prompt) },
    { name: 'Gemini', call: () => callGemini(prompt) }
  ];

  const errors = [];

  for (const provider of providers) {
    try {
      console.log(`[AI] Trying ${provider.name}...`);
      const result = await provider.call();
      console.log(`[AI] Success with ${provider.name}`);
      return { result, provider: provider.name };
    } catch (error) {
      console.log(`[AI] ${provider.name} failed: ${error.message}`);
      errors.push({ provider: provider.name, error: error.message });
    }
  }

  // All providers failed
  throw new Error(`All AI providers failed: ${errors.map(e => `${e.provider}: ${e.error}`).join('; ')}`);
}

// ============= JSON EXTRACTION =============
function extractJSON(text) {
  try {
    return JSON.parse(text);
  } catch (e) {
    // Try to find JSON object in text
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        return JSON.parse(jsonMatch[0]);
      } catch (e2) {
        const arrayMatch = text.match(/\[[\s\S]*\]/);
        if (arrayMatch) {
          return JSON.parse(arrayMatch[0]);
        }
      }
    }
    throw new Error('Could not parse JSON from response');
  }
}

// ============= RECIPE GENERATION FUNCTIONS =============
async function generateRecipeOptions(dishName, servings, dietaryPreferences = []) {
  console.log(`\n[Recipe] Generating options for: ${dishName}, servings: ${servings}`);
  
  // Check cache first
  const cacheKey = getCacheKey('options', dishName, servings, dietaryPreferences.join(','));
  const cachedData = getFromCache('options', cacheKey);
  
  if (cachedData) {
    console.log(`[Recipe] Returning cached options for: ${dishName}`);
    return { options: cachedData.options, provider: 'cache', fromCache: true, cachedAt: cachedData.cachedAt };
  }
  
  const dietaryText = dietaryPreferences.length > 0 
    ? `Consider these dietary preferences: ${dietaryPreferences.join(', ')}.` 
    : '';

  const prompt = `You are a professional chef. Generate exactly 3 different recipe options for "${dishName}" serving ${servings} people. ${dietaryText}

Return ONLY a valid JSON object with this exact structure, no additional text:
{
  "options": [
    {
      "id": 1,
      "title": "Recipe Title",
      "description": "Brief description",
      "difficulty": "Easy|Medium|Hard",
      "prepTime": 15,
      "cookTime": 30,
      "cuisine": "Cuisine type",
      "highlights": ["highlight1", "highlight2", "highlight3"]
    }
  ]
}

Generate 3 different variations: one classic, one gourmet, and one quick & easy version.`;

  try {
    const { result, provider } = await callAIWithFallback(prompt);
    console.log(`[Recipe] Response from ${provider}`);
    const parsed = extractJSON(result);
    
    // Flatten options if they're nested (AI sometimes wraps each option in an object)
    let options = parsed.options || parsed;
    if (Array.isArray(options) && options.length > 0 && options[0].options) {
      // Each element has its own 'options' array - flatten it
      options = options.flatMap(item => item.options || item);
    }
    
    // Save to cache
    const dataToCache = { options, cachedAt: new Date().toISOString() };
    saveToCache('options', cacheKey, dataToCache);
    
    return { options, provider, fromCache: false };
  } catch (error) {
    console.error('[Recipe] All providers failed:', error.message);
    throw error;
  }
}

async function generateFullRecipe(dishName, servings, recipeOption, dietaryPreferences = []) {
  console.log(`\n[Recipe] Generating full recipe for: ${recipeOption.title}`);
  
  // Check cache first
  const cacheKey = getCacheKey('recipes', recipeOption.title, servings, dietaryPreferences.join(','));
  const cachedData = getFromCache('recipes', cacheKey);
  
  if (cachedData) {
    console.log(`[Recipe] Returning cached recipe for: ${recipeOption.title}`);
    return { recipe: cachedData.recipe, provider: 'cache', fromCache: true, cachedAt: cachedData.cachedAt };
  }
  
  const dietaryText = dietaryPreferences.length > 0 
    ? `Dietary preferences: ${dietaryPreferences.join(', ')}.` 
    : '';

  const prompt = `You are a professional chef. Generate a complete detailed recipe for "${recipeOption.title}" (a ${dishName} dish) serving ${servings} people. ${dietaryText}

Return ONLY a valid JSON object with this exact structure, no additional text:
{
  "id": "${recipeOption.id}",
  "title": "${recipeOption.title}",
  "description": "${recipeOption.description}",
  "servings": ${servings},
  "prepTime": ${recipeOption.prepTime || 20},
  "cookTime": ${recipeOption.cookTime || 30},
  "difficulty": "${recipeOption.difficulty || 'Medium'}",
  "cuisine": "${recipeOption.cuisine || 'International'}",
  "ingredients": [
    {"item": "ingredient name", "amount": "1", "unit": "cup", "notes": "optional notes"}
  ],
  "steps": [
    {"step": 1, "instruction": "Step instruction", "duration": 5, "tips": "optional tip"}
  ],
  "nutritionPerServing": {
    "calories": 350,
    "protein": "25g",
    "carbs": "30g",
    "fat": "15g",
    "fiber": "5g"
  },
  "tips": ["tip1", "tip2"],
  "variations": ["variation1", "variation2"]
}

Be specific with measurements and include at least 8-12 ingredients and 6-10 detailed steps.`;

  try {
    const { result, provider } = await callAIWithFallback(prompt);
    console.log(`[Recipe] Full recipe from ${provider}`);
    const parsed = extractJSON(result);
    
    // Save to cache
    const dataToCache = { recipe: parsed, cachedAt: new Date().toISOString() };
    saveToCache('recipes', cacheKey, dataToCache);
    
    return { recipe: parsed, provider, fromCache: false };
  } catch (error) {
    console.error('[Recipe] All providers failed:', error.message);
    throw error;
  }
}

async function getSubstitutions(ingredient, dietaryPreferences = []) {
  console.log(`\n[Recipe] Getting substitutions for: ${ingredient}`);
  
  // Check cache first
  const cacheKey = getCacheKey('substitutions', ingredient, dietaryPreferences.join(','));
  const cachedData = getFromCache('substitutions', cacheKey);
  
  if (cachedData) {
    console.log(`[Recipe] Returning cached substitutions for: ${ingredient}`);
    return { ...cachedData.data, provider: 'cache', fromCache: true };
  }
  
  const dietaryText = dietaryPreferences.length > 0 
    ? `Consider these dietary preferences: ${dietaryPreferences.join(', ')}.` 
    : '';

  const prompt = `Suggest 3-5 substitutions for "${ingredient}" in cooking. ${dietaryText}

Return ONLY a valid JSON object with this exact structure:
{
  "original": "${ingredient}",
  "substitutions": [
    {
      "name": "substitution name",
      "ratio": "1:1",
      "notes": "when to use this substitution",
      "dietaryInfo": ["vegan", "gluten-free"]
    }
  ]
}`;

  try {
    const { result, provider } = await callAIWithFallback(prompt);
    const parsed = extractJSON(result);
    
    // Save to cache
    saveToCache('substitutions', cacheKey, { data: parsed });
    
    return { ...parsed, provider, fromCache: false };
  } catch (error) {
    console.error('[Recipe] All providers failed:', error.message);
    throw error;
  }
}

// ============= STATUS CHECK =============
async function checkProvidersStatus() {
  const status = { providers: {} };

  // Check Ollama
  try {
    const response = await fetch(`${OLLAMA_BASE_URL}/api/tags`, {
      method: 'GET',
      signal: AbortSignal.timeout(3000)
    });
    if (response.ok) {
      const data = await response.json();
      status.providers.ollama = { 
        available: true, 
        models: data.models?.map(m => m.name) || [],
        type: 'local'
      };
    } else {
      status.providers.ollama = { available: false, type: 'local' };
    }
  } catch (e) {
    status.providers.ollama = { available: false, error: e.message, type: 'local' };
  }

  // Check OpenAI config
  const openaiKey = process.env.OPENAI_API_KEY;
  status.providers.openai = {
    configured: !!(openaiKey && openaiKey !== 'your_openai_api_key_here'),
    type: 'cloud',
    ...providerStatus.openai
  };

  // Check Gemini config
  const geminiKey = process.env.GEMINI_API_KEY;
  status.providers.gemini = {
    configured: !!geminiKey,
    type: 'cloud',
    ...providerStatus.gemini
  };

  // Add cache stats
  status.cache = getCacheStats();

  // Determine active provider
  if (status.providers.ollama.available) {
    status.activeProvider = 'Ollama (Local)';
  } else if (status.providers.openai.configured) {
    status.activeProvider = 'OpenAI';
  } else if (status.providers.gemini.configured) {
    status.activeProvider = 'Gemini';
  } else {
    status.activeProvider = 'Demo Mode';
  }

  return status;
}

module.exports = {
  generateRecipeOptions,
  generateFullRecipe,
  getSubstitutions,
  checkProvidersStatus,
  getCacheStats,
  clearCache,
  providerStatus
};
