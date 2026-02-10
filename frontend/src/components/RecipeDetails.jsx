import { useState } from 'react'
import { 
  ArrowLeft, Clock, Users, ChefHat, Heart, HeartOff, 
  Play, RefreshCw, Loader2, Lightbulb, ChevronDown, ChevronUp
} from 'lucide-react'
import { useFavorites } from '../context/FavoritesContext'

// API Base URL - empty for dev (uses proxy), set in .env.production for prod
const API_BASE_URL = import.meta.env.VITE_API_URL || ''

function RecipeDetails({ recipe, onStartCooking, onBack }) {
  const { addFavorite, removeFavorite, isFavorite, favorites } = useFavorites()
  const [expandedIngredient, setExpandedIngredient] = useState(null)
  const [substitutions, setSubstitutions] = useState({})
  const [loadingIngredient, setLoadingIngredient] = useState(null)
  const [favoriteLoading, setFavoriteLoading] = useState(false)

  const isRecipeFavorite = isFavorite(recipe.title)
  const favoriteRecipe = favorites.find(f => f.title === recipe.title)

  const handleFavoriteToggle = async () => {
    setFavoriteLoading(true)
    if (isRecipeFavorite && favoriteRecipe) {
      await removeFavorite(favoriteRecipe.id)
    } else {
      await addFavorite(recipe)
    }
    setFavoriteLoading(false)
  }

  const handleGetSubstitutions = async (ingredient, idx) => {
    // Toggle off if already expanded
    if (expandedIngredient === idx) {
      setExpandedIngredient(null)
      return
    }

    setExpandedIngredient(idx)
    
    // If we already have substitutions for this ingredient, don't fetch again
    if (substitutions[ingredient.item]) {
      return
    }

    setLoadingIngredient(idx)

    try {
      const response = await fetch(`${API_BASE_URL}/api/recipes/substitutions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ingredient: ingredient.item })
      })
      const data = await response.json()
      if (data.success) {
        setSubstitutions(prev => ({
          ...prev,
          [ingredient.item]: data.substitutions
        }))
      }
    } catch (error) {
      console.error('Error fetching substitutions:', error)
    } finally {
      setLoadingIngredient(null)
    }
  }

  return (
    <div className="details-container">
      <div className="details-header">
        <button className="back-btn" onClick={onBack}>
          <ArrowLeft size={16} />
          Back
        </button>

        <div className="details-actions">
          <button 
            className={`favorite-btn ${isRecipeFavorite ? 'active' : ''}`}
            onClick={handleFavoriteToggle}
            disabled={favoriteLoading}
          >
            {favoriteLoading ? (
              <Loader2 size={16} className="spin" />
            ) : isRecipeFavorite ? (
              <>
                <HeartOff size={16} />
                Remove
              </>
            ) : (
              <>
                <Heart size={16} />
                Save
              </>
            )}
          </button>
        </div>
      </div>

      <div className="recipe-hero">
        <h1>{recipe.title}</h1>
        <p className="recipe-description">{recipe.description}</p>

        <div className="recipe-stats">
          <div className="stat">
            <Clock size={24} />
            <div>
              <span className="stat-value">{recipe.totalTime}</span>
              <span className="stat-label">Total Minutes</span>
            </div>
          </div>
          <div className="stat">
            <Users size={24} />
            <div>
              <span className="stat-value">{recipe.servings}</span>
              <span className="stat-label">Servings</span>
            </div>
          </div>
          <div className="stat">
            <ChefHat size={24} />
            <div>
              <span className="stat-value">{recipe.difficulty}</span>
              <span className="stat-label">Difficulty</span>
            </div>
          </div>
        </div>

        <button className="start-cooking-btn" onClick={onStartCooking}>
          <Play size={20} />
          Start Cooking (Step-by-Step Mode)
        </button>
      </div>

      <div className="recipe-content">
        <div className="recipe-section ingredients-section">
          <h2>Ingredients</h2>
          <p className="section-hint">
            <RefreshCw size={14} />
            Click any ingredient to see substitutions
          </p>
          <ul className="ingredients-list">
            {recipe.ingredients?.map((ing, idx) => (
              <li key={idx} className={`ingredient-wrapper ${expandedIngredient === idx ? 'expanded' : ''}`}>
                <div 
                  className="ingredient-item"
                  onClick={() => handleGetSubstitutions(ing, idx)}
                >
                  <span className="ingredient-amount">{ing.amount}</span>
                  <span className="ingredient-name">{ing.item}</span>
                  {ing.notes && <span className="ingredient-notes">({ing.notes})</span>}
                  <span className="ingredient-expand-icon">
                    {expandedIngredient === idx ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                  </span>
                </div>
                
                {/* Inline Substitutions */}
                {expandedIngredient === idx && (
                  <div className="inline-substitutions">
                    {loadingIngredient === idx ? (
                      <div className="inline-loading">
                        <Loader2 size={20} className="spin" />
                        <span>Finding substitutions...</span>
                      </div>
                    ) : substitutions[ing.item]?.length > 0 ? (
                      <div className="inline-subs-list">
                        <h4>Substitutes for {ing.item}:</h4>
                        {substitutions[ing.item].map((sub, subIdx) => (
                          <div key={subIdx} className="inline-sub-item">
                            <strong>{sub.substitute}</strong>
                            <span className="sub-ratio">{sub.ratio}</span>
                            {sub.bestFor && <span className="sub-best-for">Best for: {sub.bestFor}</span>}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="no-subs">No substitutions found</p>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>

        <div className="recipe-section steps-section">
          <h2>Instructions</h2>
          <ol className="steps-list">
            {recipe.steps?.map((step, idx) => (
              <li key={idx} className="step-item">
                <div className="step-number">{idx + 1}</div>
                <div className="step-content">
                  <p className="step-instruction">{step.instruction}</p>
                  {step.duration && (
                    <span className="step-duration">
                      <Clock size={14} />
                      {step.duration} min
                    </span>
                  )}
                  {step.tips && (
                    <div className="step-tip">
                      <Lightbulb size={14} />
                      {step.tips}
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </div>

        {recipe.chefTips && recipe.chefTips.length > 0 && (
          <div className="recipe-section tips-section">
            <h2>
              <Lightbulb size={20} />
              Chef Tips
            </h2>
            <ul className="tips-list">
              {recipe.chefTips.map((tip, idx) => (
                <li key={idx}>{tip}</li>
              ))}
            </ul>
          </div>
        )}

        {recipe.nutritionPerServing && (
          <div className="recipe-section nutrition-section">
            <h2>Nutrition (per serving)</h2>
            <div className="nutrition-grid">
              <div className="nutrition-item">
                <span className="nutrition-value">{recipe.nutritionPerServing.calories}</span>
                <span className="nutrition-label">Calories</span>
              </div>
              <div className="nutrition-item">
                <span className="nutrition-value">{recipe.nutritionPerServing.protein}</span>
                <span className="nutrition-label">Protein</span>
              </div>
              <div className="nutrition-item">
                <span className="nutrition-value">{recipe.nutritionPerServing.carbs}</span>
                <span className="nutrition-label">Carbs</span>
              </div>
              <div className="nutrition-item">
                <span className="nutrition-value">{recipe.nutritionPerServing.fat}</span>
                <span className="nutrition-label">Fat</span>
              </div>
            </div>
          </div>
        )}

        {recipe.substitutions && recipe.substitutions.length > 0 && (
          <div className="recipe-section substitutions-section">
            <h2>
              <RefreshCw size={20} />
              Common Substitutions
            </h2>
            <div className="substitutions-list">
              {recipe.substitutions.map((sub, idx) => (
                <div key={idx} className="substitution-item">
                  <strong>{sub.original}</strong> → {sub.substitute}
                  {sub.notes && <span className="sub-notes">({sub.notes})</span>}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default RecipeDetails
