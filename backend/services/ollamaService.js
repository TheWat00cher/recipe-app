// Ollama Local AI Service - runs completely free on your machine
const OLLAMA_BASE_URL = process.env.OLLAMA_URL || 'http://localhost:11434';

async function callOllama(prompt, model = 'llama3.2') {
  const maxRetries = 3;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`Attempt ${attempt} - Calling Ollama with model: ${model}...`);
      
      const response = await fetch(`${OLLAMA_BASE_URL}/api/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: model,
          prompt: prompt,
          stream: false,
          options: {
            temperature: 0.7,
          }
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Ollama error ${response.status}: ${errorText}`);
      }

      const data = await response.json();
      return data.response;
    } catch (error) {
      console.log(`Attempt ${attempt} failed: ${error.message}`);
      
      if (attempt === maxRetries) {
        throw error;
      }
      
      // Wait before retry
      await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
    }
  }
}

function extractJSON(text) {
  // Try to extract JSON from the response
  try {
    // First try direct parse
    return JSON.parse(text);
  } catch (e) {
    // Try to find JSON in the text
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        return JSON.parse(jsonMatch[0]);
      } catch (e2) {
        // Try to find JSON array
        const arrayMatch = text.match(/\[[\s\S]*\]/);
        if (arrayMatch) {
          return JSON.parse(arrayMatch[0]);
        }
      }
    }
    throw new Error('Could not parse JSON from response');
  }
}

async function generateRecipeOptions(dishName, servings, dietaryPreferences = []) {
  console.log(`Generating recipes for: ${dishName}, servings: ${servings}`);
  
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
    const response = await callOllama(prompt);
    console.log('Ollama response received');
    const parsed = extractJSON(response);
    return parsed.options || parsed;
  } catch (error) {
    console.error('Ollama Error:', error.message);
    throw error;
  }
}

async function generateFullRecipe(dishName, servings, recipeOption, dietaryPreferences = []) {
  console.log(`Generating full recipe for: ${recipeOption.title}`);
  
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
    const response = await callOllama(prompt);
    console.log('Full recipe response received');
    return extractJSON(response);
  } catch (error) {
    console.error('Ollama Error:', error.message);
    throw error;
  }
}

async function getSubstitutions(ingredient, dietaryPreferences = []) {
  console.log(`Getting substitutions for: ${ingredient}`);
  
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
    const response = await callOllama(prompt);
    return extractJSON(response);
  } catch (error) {
    console.error('Ollama Error:', error.message);
    throw error;
  }
}

async function checkOllamaAvailable() {
  try {
    const response = await fetch(`${OLLAMA_BASE_URL}/api/tags`, {
      method: 'GET',
      signal: AbortSignal.timeout(3000)
    });
    if (response.ok) {
      const data = await response.json();
      return { 
        available: true, 
        models: data.models?.map(m => m.name) || [] 
      };
    }
    return { available: false, models: [] };
  } catch (error) {
    return { available: false, error: error.message, models: [] };
  }
}

module.exports = {
  generateRecipeOptions,
  generateFullRecipe,
  getSubstitutions,
  checkOllamaAvailable
};
