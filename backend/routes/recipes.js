const express = require('express');
const router = express.Router();
const { 
  generateRecipeOptions, 
  generateFullRecipe,
  getSubstitutions,
  checkProvidersStatus,
  getCacheStats,
  clearCache
} = require('../services/unifiedAIService');

// In-memory storage for favorites (in production, use a database)
let favorites = [];

// Popular dish suggestions for autocomplete
const POPULAR_DISHES = [
  // Indian
  "Butter Chicken", "Chicken Biryani", "Paneer Tikka Masala", "Dal Makhani", "Palak Paneer",
  "Chole Bhature", "Samosa", "Tandoori Chicken", "Naan", "Aloo Gobi", "Rajma", "Dosa",
  // Italian
  "Pasta Carbonara", "Margherita Pizza", "Lasagna", "Risotto", "Spaghetti Bolognese",
  "Fettuccine Alfredo", "Bruschetta", "Tiramisu", "Minestrone Soup", "Gnocchi",
  // Chinese
  "Fried Rice", "Kung Pao Chicken", "Sweet and Sour Pork", "Dim Sum", "Chow Mein",
  "Mapo Tofu", "Spring Rolls", "Hot and Sour Soup", "Peking Duck", "Dumplings",
  // Mexican
  "Tacos", "Burrito", "Enchiladas", "Guacamole", "Quesadilla", "Nachos", "Fajitas",
  // Thai
  "Pad Thai", "Green Curry", "Tom Yum Soup", "Thai Fried Rice", "Massaman Curry",
  // American
  "Burger", "Mac and Cheese", "BBQ Ribs", "Fried Chicken", "Pancakes", "Cheesecake",
  // Japanese
  "Sushi", "Ramen", "Teriyaki Chicken", "Tempura", "Miso Soup", "Katsu Curry",
  // Mediterranean
  "Hummus", "Falafel", "Shawarma", "Greek Salad", "Kebab", "Tabbouleh",
  // Desserts
  "Chocolate Cake", "Apple Pie", "Brownies", "Ice Cream", "Cookies", "Pudding"
];

// Demo/Fallback data when API quota is exhausted
const DEMO_OPTIONS = (dishName, servings) => [
  {
    id: 1,
    title: `Classic ${dishName}`,
    description: `A traditional approach to ${dishName} with authentic flavors and techniques.`,
    difficulty: "Easy",
    prepTime: 15,
    cookTime: 30,
    cuisine: "International",
    highlights: ["Fresh ingredients", "Traditional recipe", "Family favorite"]
  },
  {
    id: 2,
    title: `Gourmet ${dishName}`,
    description: `An elevated version with premium ingredients and refined techniques.`,
    difficulty: "Medium",
    prepTime: 25,
    cookTime: 45,
    cuisine: "Fusion",
    highlights: ["Premium quality", "Chef-style", "Impressive presentation"]
  },
  {
    id: 3,
    title: `Quick & Easy ${dishName}`,
    description: `A simplified version perfect for busy weeknights.`,
    difficulty: "Easy",
    prepTime: 10,
    cookTime: 20,
    cuisine: "Home-style",
    highlights: ["Time-saving", "Beginner-friendly", "Minimal cleanup"]
  }
];

const DEMO_RECIPE = (dishName, servings) => ({
  title: `Classic ${dishName}`,
  description: `A delicious homemade ${dishName} that's perfect for ${servings} people.`,
  servings: servings,
  prepTime: 15,
  cookTime: 30,
  totalTime: 45,
  difficulty: "Easy",
  cuisine: "International",
  ingredients: [
    { item: "Main ingredient", amount: "500g", notes: "fresh" },
    { item: "Onion", amount: "1 large", notes: "diced" },
    { item: "Garlic", amount: "3 cloves", notes: "minced" },
    { item: "Olive oil", amount: "2 tbsp", notes: null },
    { item: "Salt", amount: "to taste", notes: null },
    { item: "Black pepper", amount: "to taste", notes: null },
    { item: "Fresh herbs", amount: "2 tbsp", notes: "chopped" }
  ],
  steps: [
    { stepNumber: 1, instruction: "Prepare all ingredients by washing, chopping, and measuring.", duration: 10, tips: "Mise en place makes cooking easier" },
    { stepNumber: 2, instruction: "Heat oil in a large pan over medium heat.", duration: 2, tips: null },
    { stepNumber: 3, instruction: "Add onions and cook until translucent, about 3-4 minutes.", duration: 4, tips: "Don't let them brown" },
    { stepNumber: 4, instruction: "Add garlic and cook for 30 seconds until fragrant.", duration: 1, tips: null },
    { stepNumber: 5, instruction: "Add main ingredients and cook according to preference.", duration: 15, tips: "Adjust cooking time based on ingredient" },
    { stepNumber: 6, instruction: "Season with salt and pepper. Garnish with fresh herbs and serve.", duration: 2, tips: "Taste and adjust seasoning" }
  ],
  substitutions: [
    { original: "Olive oil", substitute: "Butter or vegetable oil", notes: "For different flavor profile" },
    { original: "Fresh herbs", substitute: "Dried herbs (use 1/3 amount)", notes: "When fresh aren't available" }
  ],
  nutritionPerServing: { calories: 350, protein: "25g", carbs: "30g", fat: "15g" },
  chefTips: [
    "Always taste as you cook and adjust seasonings",
    "Let ingredients come to room temperature before cooking",
    "Don't overcrowd the pan for better browning"
  ]
});

/**
 * GET /api/recipes/suggestions
 * Get dish name suggestions for autocomplete
 */
router.get('/suggestions', (req, res) => {
  const { q } = req.query;
  
  if (!q || q.length < 2) {
    return res.json({ success: true, suggestions: [] });
  }

  const query = q.toLowerCase();
  const suggestions = POPULAR_DISHES.filter(dish => 
    dish.toLowerCase().includes(query)
  ).slice(0, 8);

  res.json({ success: true, suggestions });
});

/**
 * POST /api/recipes/options
 * Get recipe options based on dish name and servings
 */
router.post('/options', async (req, res) => {
  try {
    const { dishName, servings, dietaryFilters, demoMode } = req.body;

    if (!dishName || !servings) {
      return res.status(400).json({ 
        error: 'Dish name and servings are required' 
      });
    }

    console.log(`Generating recipes for: ${dishName}, servings: ${servings}`);

    // If demo mode or API fails, use fallback
    let options;
    let isDemo = false;
    let provider = 'Demo';
    let fromCache = false;
    
    try {
      const result = await generateRecipeOptions(
        dishName, 
        parseInt(servings), 
        dietaryFilters || []
      );
      options = result.options;
      provider = result.provider;
      fromCache = result.fromCache || false;
    } catch (apiError) {
      console.log('API failed, using demo data:', apiError.message);
      options = DEMO_OPTIONS(dishName, servings);
      isDemo = true;
    }

    res.json({ 
      success: true, 
      dishName, 
      servings: parseInt(servings),
      options,
      isDemo,
      provider,
      fromCache
    });
  } catch (error) {
    console.error('Error getting recipe options:', error.message);
    console.error('Full error:', error);
    res.status(500).json({ 
      error: 'Failed to generate recipe options',
      message: error.message,
      details: 'Please check if your Gemini API key is valid and has quota remaining.'
    });
  }
});

/**
 * POST /api/recipes/full
 * Get full recipe with steps for selected option
 */
router.post('/full', async (req, res) => {
  try {
    const { dishName, selectedOption, servings, dietaryFilters } = req.body;

    if (!dishName || !selectedOption || !servings) {
      return res.status(400).json({ 
        error: 'Dish name, selected option, and servings are required' 
      });
    }

    let recipe;
    let isDemo = false;
    let provider = 'Demo';
    let fromCache = false;
    
    try {
      const result = await generateFullRecipe(
        dishName,
        parseInt(servings),
        selectedOption,
        dietaryFilters || []
      );
      recipe = result.recipe;
      provider = result.provider;
      fromCache = result.fromCache || false;
    } catch (apiError) {
      console.log('API failed for full recipe, using demo data:', apiError.message);
      recipe = DEMO_RECIPE(selectedOption.title || dishName, parseInt(servings));
      isDemo = true;
    }

    res.json({ 
      success: true, 
      recipe,
      isDemo,
      provider,
      fromCache
    });
  } catch (error) {
    console.error('Error getting full recipe:', error);
    res.status(500).json({ 
      error: 'Failed to generate full recipe',
      message: error.message 
    });
  }
});

/**
 * POST /api/recipes/substitutions
 * Get ingredient substitutions
 */
router.post('/substitutions', async (req, res) => {
  try {
    const { ingredient, dietaryFilters } = req.body;

    if (!ingredient) {
      return res.status(400).json({ 
        error: 'Ingredient is required' 
      });
    }

    const substitutions = await getSubstitutions(
      ingredient,
      dietaryFilters || []
    );

    res.json({ 
      success: true, 
      ingredient,
      substitutions 
    });
  } catch (error) {
    console.error('Error getting substitutions:', error);
    res.status(500).json({ 
      error: 'Failed to generate substitutions',
      message: error.message 
    });
  }
});

/**
 * GET /api/recipes/favorites
 * Get all favorite recipes
 */
router.get('/favorites', (req, res) => {
  res.json({ 
    success: true, 
    favorites 
  });
});

/**
 * POST /api/recipes/favorites
 * Add a recipe to favorites
 */
router.post('/favorites', (req, res) => {
  try {
    const { recipe } = req.body;

    if (!recipe) {
      return res.status(400).json({ 
        error: 'Recipe is required' 
      });
    }

    // Check if already in favorites
    const exists = favorites.some(
      fav => fav.title === recipe.title
    );

    if (exists) {
      return res.status(400).json({ 
        error: 'Recipe already in favorites' 
      });
    }

    const favoriteRecipe = {
      ...recipe,
      savedAt: new Date().toISOString(),
      id: Date.now()
    };

    favorites.push(favoriteRecipe);

    res.json({ 
      success: true, 
      message: 'Recipe added to favorites',
      recipe: favoriteRecipe 
    });
  } catch (error) {
    console.error('Error adding to favorites:', error);
    res.status(500).json({ 
      error: 'Failed to add to favorites',
      message: error.message 
    });
  }
});

/**
 * DELETE /api/recipes/favorites/:id
 * Remove a recipe from favorites
 */
router.delete('/favorites/:id', (req, res) => {
  try {
    const { id } = req.params;
    const index = favorites.findIndex(fav => fav.id === parseInt(id));

    if (index === -1) {
      return res.status(404).json({ 
        error: 'Recipe not found in favorites' 
      });
    }

    favorites.splice(index, 1);

    res.json({ 
      success: true, 
      message: 'Recipe removed from favorites' 
    });
  } catch (error) {
    console.error('Error removing from favorites:', error);
    res.status(500).json({ 
      error: 'Failed to remove from favorites',
      message: error.message 
    });
  }
});

// Health check endpoint for all AI providers
router.get('/health', async (req, res) => {
  try {
    const status = await checkProvidersStatus();
    res.json({
      success: true,
      ...status,
      message: `Active provider: ${status.activeProvider}`
    });
  } catch (error) {
    res.json({
      success: true,
      activeProvider: 'Demo Mode',
      message: 'Provider check failed. Demo mode will be used.'
    });
  }
});

/**
 * GET /api/recipes/cache/stats
 * Get cache statistics
 */
router.get('/cache/stats', (req, res) => {
  const stats = getCacheStats();
  res.json({
    success: true,
    cache: stats,
    message: `Cached: ${stats.options} dish options, ${stats.recipes} full recipes, ${stats.substitutions} substitutions`
  });
});

/**
 * DELETE /api/recipes/cache/clear
 * Clear recipe cache
 */
router.delete('/cache/clear', (req, res) => {
  const { type } = req.query;
  clearCache(type || null);
  res.json({
    success: true,
    message: type ? `Cleared ${type} cache` : 'Cleared all caches'
  });
});

module.exports = router;
