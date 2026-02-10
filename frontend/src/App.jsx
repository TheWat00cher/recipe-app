import { useState, useEffect } from 'react'
import { ChefHat, Heart, Sparkles, Clock } from 'lucide-react'
import RecipeSearch from './components/RecipeSearch'
import RecipeOptions from './components/RecipeOptions'
import RecipeDetails from './components/RecipeDetails'
import StepByStepMode from './components/StepByStepMode'
import Favorites from './components/Favorites'
import History from './components/History'

// API Base URL - empty for dev (uses proxy), set in .env.production for prod
const API_BASE_URL = import.meta.env.VITE_API_URL || ''

// Helper to load saved state from localStorage
const loadSavedState = () => {
  try {
    const saved = localStorage.getItem('appState')
    if (saved) {
      const state = JSON.parse(saved)
      // Only restore if saved within last 24 hours
      if (state.timestamp && Date.now() - state.timestamp < 24 * 60 * 60 * 1000) {
        return state
      }
    }
  } catch (e) {
    console.error('Error loading saved state:', e)
  }
  return null
}

function App() {
  const savedState = loadSavedState()
  
  const [currentView, setCurrentView] = useState(savedState?.currentView || 'search')
  const [recipeData, setRecipeData] = useState(savedState?.recipeData || null)
  const [selectedOption, setSelectedOption] = useState(savedState?.selectedOption || null)
  const [fullRecipe, setFullRecipe] = useState(savedState?.fullRecipe || null)
  const [searchParams, setSearchParams] = useState(savedState?.searchParams || null)
  const [aiProvider, setAiProvider] = useState(savedState?.aiProvider || 'AI')

  // Save state to localStorage whenever it changes
  useEffect(() => {
    const stateToSave = {
      currentView,
      recipeData,
      selectedOption,
      fullRecipe,
      searchParams,
      aiProvider,
      timestamp: Date.now()
    }
    localStorage.setItem('appState', JSON.stringify(stateToSave))
  }, [currentView, recipeData, selectedOption, fullRecipe, searchParams, aiProvider])

  // Fetch current AI provider status on load
  useEffect(() => {
    fetch(`${API_BASE_URL}/api/recipes/health`)
      .then(res => res.json())
      .then(data => {
        if (data.activeProvider) {
          setAiProvider(data.activeProvider)
        }
      })
      .catch(() => setAiProvider('AI'))
  }, [])

  const handleOptionsGenerated = (data, params) => {
    setRecipeData(data)
    setSearchParams(params)
    setCurrentView('options')
    // Update provider if returned from API
    if (data.provider) {
      setAiProvider(data.provider)
    }
  }

  const handleOptionSelect = async (option) => {
    setSelectedOption(option)
    // Fetch full recipe
    try {
      const response = await fetch(`${API_BASE_URL}/api/recipes/full`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dishName: searchParams.dishName,
          selectedOption: option,
          servings: searchParams.servings,
          dietaryFilters: searchParams.dietaryFilters
        })
      })
      const data = await response.json()
      if (data.success) {
        setFullRecipe(data.recipe)
        setCurrentView('details')
        // Update provider if returned
        if (data.provider) {
          setAiProvider(data.provider)
        }
        // Save to history
        saveToHistory(data.recipe, searchParams, data.provider || aiProvider)
      }
    } catch (error) {
      console.error('Error fetching full recipe:', error)
    }
  }

  const handleStartCooking = () => {
    setCurrentView('stepbystep')
  }

  const handleBackToSearch = () => {
    setCurrentView('search')
    setRecipeData(null)
    setSelectedOption(null)
    setFullRecipe(null)
    setSearchParams(null)
    // Clear saved state when explicitly going home
    localStorage.removeItem('appState')
  }

  const handleViewFavorites = () => {
    setCurrentView('favorites')
  }

  const handleViewHistory = () => {
    setCurrentView('history')
  }

  // Save to history when a full recipe is loaded
  const saveToHistory = (recipe, params, provider) => {
    const historyItem = {
      id: Date.now(),
      dishName: params.dishName,
      servings: params.servings,
      selectedRecipe: { title: recipe.title, id: recipe.id },
      recipe: recipe,
      provider: provider,
      timestamp: new Date().toISOString()
    }
    
    const saved = localStorage.getItem('recipeHistory')
    let history = saved ? JSON.parse(saved) : []
    
    // Add to beginning (most recent first)
    history.unshift(historyItem)
    
    // Keep only last 50 items
    history = history.slice(0, 50)
    
    localStorage.setItem('recipeHistory', JSON.stringify(history))
  }

  const handleSelectFavorite = (recipe) => {
    setFullRecipe(recipe)
    setCurrentView('details')
  }

  return (
    <div className="app">
      <header className="header">
        <div className="header-content">
          <div className="logo" onClick={handleBackToSearch}>
            <ChefHat size={24} strokeWidth={1.5} />
            <h1>Recipe</h1>
          </div>
          <nav className="nav">
            <button 
              className={`nav-btn ${currentView === 'search' ? 'active' : ''}`}
              onClick={handleBackToSearch}
            >
              <Sparkles size={18} />
              Generate
            </button>
            <button 
              className={`nav-btn ${currentView === 'favorites' ? 'active' : ''}`}
              onClick={handleViewFavorites}
            >
              <Heart size={18} />
              Favorites
            </button>
            <button 
              className={`nav-btn ${currentView === 'history' ? 'active' : ''}`}
              onClick={handleViewHistory}
            >
              <Clock size={18} />
              History
            </button>
          </nav>
        </div>
      </header>

      <main className="main">
        {currentView === 'search' && (
          <RecipeSearch onOptionsGenerated={handleOptionsGenerated} />
        )}

        {currentView === 'options' && recipeData && (
          <RecipeOptions 
            data={recipeData}
            onSelect={handleOptionSelect}
            onBack={handleBackToSearch}
          />
        )}

        {currentView === 'details' && fullRecipe && (
          <RecipeDetails 
            recipe={fullRecipe}
            onStartCooking={handleStartCooking}
            onBack={() => setCurrentView('options')}
          />
        )}

        {currentView === 'stepbystep' && fullRecipe && (
          <StepByStepMode 
            recipe={fullRecipe}
            onExit={() => setCurrentView('details')}
          />
        )}

        {currentView === 'favorites' && (
          <Favorites 
            onSelectRecipe={handleSelectFavorite}
            onBack={handleBackToSearch}
          />
        )}

        {currentView === 'history' && (
          <History 
            onSelectRecipe={handleSelectFavorite}
            onBack={handleBackToSearch}
          />
        )}
      </main>

      <footer className="footer">
        <p>© 2026 · Powered by <span className="ai-provider">{aiProvider}</span></p>
      </footer>
    </div>
  )
}

export default App
