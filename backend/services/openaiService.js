const OpenAI = require('openai');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Helper function to delay
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Wrapper with retry logic for rate limits
async function generateWithRetry(messages, maxRetries = 3) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`Attempt ${attempt} - Calling OpenAI API...`);
      const response = await openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: messages,
        temperature: 0.7,
        max_tokens: 2000,
      });
      return response.choices[0].message.content;
    } catch (error) {
      console.error(`Attempt ${attempt} failed:`, error.message);
      
      // Check if it's a rate limit error
      if (error.status === 429) {
        if (attempt < maxRetries) {
          const waitTime = Math.pow(2, attempt) * 5000; // 10s, 20s, 40s
          console.log(`Rate limited. Waiting ${waitTime/1000}s before retry...`);
          await delay(waitTime);
          continue;
        }
      }
      throw error;
    }
  }
}

/**
 * Generate recipe options based on dish name and preferences
 */
async function generateRecipeOptions(dishName, servings, dietaryFilters = []) {
  const dietaryPrompt = dietaryFilters.length > 0 
    ? `The recipes MUST be suitable for: ${dietaryFilters.join(', ')}.` 
    : '';

  const prompt = `You are a professional chef. Generate 3 different recipe variations for "${dishName}" serving ${servings} people.
${dietaryPrompt}

Return ONLY a valid JSON array with exactly 3 recipe options. Each option should have:
- id: unique number (1, 2, 3)
- title: creative recipe name
- description: brief 1-2 sentence description
- difficulty: "Easy", "Medium", or "Hard"
- prepTime: preparation time in minutes
- cookTime: cooking time in minutes
- cuisine: type of cuisine
- highlights: array of 3 key features/ingredients

Example format:
[
  {
    "id": 1,
    "title": "Classic Italian Pasta",
    "description": "A traditional approach with rich tomato sauce.",
    "difficulty": "Easy",
    "prepTime": 15,
    "cookTime": 25,
    "cuisine": "Italian",
    "highlights": ["Fresh basil", "San Marzano tomatoes", "Parmesan"]
  }
]

Generate creative and diverse options. Return ONLY the JSON array, no other text.`;

  try {
    console.log('Calling OpenAI API for:', dishName);
    console.log('API Key present:', !!process.env.OPENAI_API_KEY);
    
    const messages = [
      { role: 'system', content: 'You are a professional chef who responds only with valid JSON.' },
      { role: 'user', content: prompt }
    ];
    
    let text = await generateWithRetry(messages);
    
    console.log('OpenAI response received, length:', text.length);
    
    // Clean up the response to extract JSON
    text = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    
    return JSON.parse(text);
  } catch (error) {
    console.error('OpenAI API Error:', error.message);
    throw error;
  }
}

/**
 * Generate full recipe with step-by-step instructions
 */
async function generateFullRecipe(dishName, selectedOption, servings, dietaryFilters = []) {
  const dietaryPrompt = dietaryFilters.length > 0 
    ? `The recipe MUST be suitable for: ${dietaryFilters.join(', ')}.` 
    : '';

  const prompt = `You are a professional chef. Generate a complete recipe for "${selectedOption.title}" (a variation of ${dishName}) for ${servings} people.
${dietaryPrompt}

Return ONLY a valid JSON object with this structure:
{
  "title": "Recipe title",
  "description": "Brief description",
  "servings": ${servings},
  "prepTime": minutes,
  "cookTime": minutes,
  "totalTime": minutes,
  "difficulty": "Easy/Medium/Hard",
  "cuisine": "Cuisine type",
  "ingredients": [
    {
      "item": "ingredient name",
      "amount": "quantity with unit",
      "notes": "optional preparation notes or null"
    }
  ],
  "steps": [
    {
      "stepNumber": 1,
      "instruction": "Detailed instruction",
      "duration": minutes or null,
      "tips": "optional chef tips or null"
    }
  ],
  "substitutions": [
    {
      "original": "original ingredient",
      "substitute": "alternative ingredient",
      "notes": "when to use this substitution"
    }
  ],
  "nutritionPerServing": {
    "calories": number,
    "protein": "Xg",
    "carbs": "Xg",
    "fat": "Xg"
  },
  "chefTips": ["array of 2-3 pro tips"]
}

Be detailed in the steps. Include timing where relevant. Return ONLY the JSON, no other text.`;

  try {
    const messages = [
      { role: 'system', content: 'You are a professional chef who responds only with valid JSON.' },
      { role: 'user', content: prompt }
    ];
    
    let text = await generateWithRetry(messages);
    
    // Clean up the response to extract JSON
    text = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    
    return JSON.parse(text);
  } catch (error) {
    console.error('Error generating full recipe:', error);
    throw new Error('Failed to generate full recipe');
  }
}

/**
 * Get ingredient substitutions
 */
async function getSubstitutions(ingredient, dietaryFilters = []) {
  const dietaryPrompt = dietaryFilters.length > 0 
    ? `Consider these dietary requirements: ${dietaryFilters.join(', ')}.` 
    : '';

  const prompt = `Suggest 3 substitutions for "${ingredient}" in cooking.
${dietaryPrompt}

Return ONLY a valid JSON array:
[
  {
    "substitute": "alternative ingredient",
    "ratio": "conversion ratio (e.g., '1:1' or '2 tbsp per 1 cup')",
    "bestFor": "what dishes/situations this works best for",
    "notes": "any important considerations"
  }
]

Return ONLY the JSON array, no other text.`;

  try {
    const messages = [
      { role: 'system', content: 'You are a culinary expert who responds only with valid JSON.' },
      { role: 'user', content: prompt }
    ];
    
    let text = await generateWithRetry(messages);
    
    text = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    
    return JSON.parse(text);
  } catch (error) {
    console.error('Error generating substitutions:', error);
    throw new Error('Failed to generate substitutions');
  }
}

module.exports = {
  generateRecipeOptions,
  generateFullRecipe,
  getSubstitutions
};
