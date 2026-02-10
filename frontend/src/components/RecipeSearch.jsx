import { useState, useEffect, useRef } from 'react'
import { Search, Users, Loader2, Leaf, Wheat, Milk, Egg, ChefHat, Utensils, Flame, Clock, Sparkles } from 'lucide-react'

// API Base URL - empty for dev (uses proxy), set in .env.production for prod
const API_BASE_URL = import.meta.env.VITE_API_URL || ''

const DIETARY_OPTIONS = [
  { id: 'vegetarian', label: 'Vegetarian', icon: Leaf },
  { id: 'vegan', label: 'Vegan', icon: Leaf },
  { id: 'gluten-free', label: 'Gluten-Free', icon: Wheat },
  { id: 'dairy-free', label: 'Dairy-Free', icon: Milk },
  { id: 'egg-free', label: 'Egg-Free', icon: Egg },
  { id: 'low-carb', label: 'Low Carb', icon: Leaf },
  { id: 'keto', label: 'Keto', icon: Leaf },
  { id: 'halal', label: 'Halal', icon: Leaf },
]

// Fun loading messages
const LOADING_MESSAGES = [
  { text: "Preheating the AI oven...", icon: Flame },
  { text: "Gathering fresh ingredients...", icon: Leaf },
  { text: "Consulting master chefs...", icon: ChefHat },
  { text: "Mixing flavors together...", icon: Utensils },
  { text: "Adding a pinch of magic...", icon: Sparkles },
  { text: "Taste-testing virtually...", icon: Utensils },
  { text: "Almost ready to serve...", icon: Clock },
]

// Popular dishes for local suggestions
const POPULAR_DISHES = [
  "Butter Chicken", "Chicken Biryani", "Paneer Tikka Masala", "Dal Makhani", "Palak Paneer",
  "Chole Bhature", "Samosa", "Tandoori Chicken", "Aloo Gobi", "Rajma", "Dosa",
  "Pasta Carbonara", "Margherita Pizza", "Lasagna", "Risotto", "Spaghetti Bolognese",
  "Fettuccine Alfredo", "Bruschetta", "Tiramisu", "Gnocchi",
  "Fried Rice", "Kung Pao Chicken", "Sweet and Sour Pork", "Chow Mein",
  "Mapo Tofu", "Spring Rolls", "Dumplings", "Peking Duck",
  "Tacos", "Burrito", "Enchiladas", "Guacamole", "Quesadilla", "Nachos",
  "Pad Thai", "Green Curry", "Tom Yum Soup", "Thai Fried Rice",
  "Burger", "Mac and Cheese", "BBQ Ribs", "Fried Chicken", "Pancakes",
  "Sushi", "Ramen", "Teriyaki Chicken", "Tempura", "Katsu Curry",
  "Hummus", "Falafel", "Shawarma", "Greek Salad", "Kebab",
  "Chocolate Cake", "Apple Pie", "Brownies", "Cheesecake", "Cookies"
]

function RecipeSearch({ onOptionsGenerated }) {
  const [dishName, setDishName] = useState('')
  const [servings, setServings] = useState(4)
  const [dietaryFilters, setDietaryFilters] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [suggestions, setSuggestions] = useState([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [activeSuggestion, setActiveSuggestion] = useState(-1)
  const [loadingProgress, setLoadingProgress] = useState(0)
  const [loadingMessageIndex, setLoadingMessageIndex] = useState(0)
  const inputRef = useRef(null)
  const suggestionsRef = useRef(null)

  // Loading progress simulation
  useEffect(() => {
    let progressInterval
    let messageInterval
    
    if (loading) {
      setLoadingProgress(0)
      setLoadingMessageIndex(0)
      
      progressInterval = setInterval(() => {
        setLoadingProgress(prev => {
          if (prev >= 95) return prev
          const increment = Math.random() * 15 + 5
          return Math.min(prev + increment, 95)
        })
      }, 800)
      
      messageInterval = setInterval(() => {
        setLoadingMessageIndex(prev => (prev + 1) % LOADING_MESSAGES.length)
      }, 2000)
    } else {
      setLoadingProgress(100)
    }
    
    return () => {
      clearInterval(progressInterval)
      clearInterval(messageInterval)
    }
  }, [loading])

  useEffect(() => {
    if (dishName.length >= 2) {
      const query = dishName.toLowerCase()
      const filtered = POPULAR_DISHES.filter(dish => 
        dish.toLowerCase().includes(query)
      ).slice(0, 8)
      setSuggestions(filtered)
      setShowSuggestions(filtered.length > 0)
    } else {
      setSuggestions([])
      setShowSuggestions(false)
    }
    setActiveSuggestion(-1)
  }, [dishName])

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (suggestionsRef.current && !suggestionsRef.current.contains(e.target) &&
          inputRef.current && !inputRef.current.contains(e.target)) {
        setShowSuggestions(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleKeyDown = (e) => {
    if (!showSuggestions) return

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveSuggestion(prev => 
        prev < suggestions.length - 1 ? prev + 1 : prev
      )
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveSuggestion(prev => prev > 0 ? prev - 1 : -1)
    } else if (e.key === 'Enter' && activeSuggestion >= 0) {
      e.preventDefault()
      handleSelectSuggestion(suggestions[activeSuggestion])
    } else if (e.key === 'Escape') {
      setShowSuggestions(false)
    }
  }

  const handleSelectSuggestion = (suggestion) => {
    setDishName(suggestion)
    setShowSuggestions(false)
    setSuggestions([])
  }

  const handleDietaryToggle = (filterId) => {
    setDietaryFilters(prev => 
      prev.includes(filterId)
        ? prev.filter(f => f !== filterId)
        : [...prev, filterId]
    )
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!dishName.trim()) {
      setError('Please enter a dish name')
      return
    }

    setLoading(true)
    setError('')

    try {
      const response = await fetch(`${API_BASE_URL}/api/recipes/options`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dishName: dishName.trim(),
          servings,
          dietaryFilters
        })
      })

      const data = await response.json()

      if (data.success) {
        onOptionsGenerated(data, { dishName, servings, dietaryFilters })
      } else {
        setError(data.error || 'Failed to generate recipes')
      }
    } catch (err) {
      setError('Failed to connect to server. Make sure the backend is running.')
      console.error('Error:', err)
    } finally {
      setLoading(false)
    }
  }

  const CurrentLoadingIcon = LOADING_MESSAGES[loadingMessageIndex].icon

  return (
    <div className="search-container">
      {/* Playful Loading Overlay */}
      {loading && (
        <div className="loading-overlay">
          <div className="loading-card">
            <div className="loading-chef">
              <ChefHat size={48} className="chef-hat-bounce" />
            </div>
            <h3>Cooking Up Your Recipes</h3>
            <div className="loading-progress-container">
              <div className="loading-progress-bar">
                <div 
                  className="loading-progress-fill"
                  style={{ width: `${loadingProgress}%` }}
                />
              </div>
              <span className="loading-percent">{Math.round(loadingProgress)}%</span>
            </div>
            <div className="loading-message">
              <CurrentLoadingIcon size={20} className="message-icon" />
              <span>{LOADING_MESSAGES[loadingMessageIndex].text}</span>
            </div>
            <div className="loading-dots">
              <span></span>
              <span></span>
              <span></span>
            </div>
          </div>
        </div>
      )}

      <div className="search-hero">
        <h2>Discover Your Next Dish</h2>
        <p>Enter a dish name to begin</p>
      </div>

      <form onSubmit={handleSubmit} className="search-form">
        <div className="input-group">
          <label htmlFor="dishName">
            <Search size={20} />
            Dish Name
          </label>
          <div className="autocomplete-wrapper">
            <input
              ref={inputRef}
              type="text"
              id="dishName"
              value={dishName}
              onChange={(e) => setDishName(e.target.value)}
              onKeyDown={handleKeyDown}
              onFocus={() => dishName.length >= 2 && suggestions.length > 0 && setShowSuggestions(true)}
              placeholder="e.g., Chicken Biryani, Pasta Carbonara, Pad Thai..."
              disabled={loading}
              autoComplete="off"
            />
            {showSuggestions && suggestions.length > 0 && (
              <ul className="suggestions-dropdown" ref={suggestionsRef}>
                {suggestions.map((suggestion, index) => (
                  <li
                    key={suggestion}
                    className={`suggestion-item ${index === activeSuggestion ? 'active' : ''}`}
                    onMouseDown={(e) => {
                      e.preventDefault()
                      handleSelectSuggestion(suggestion)
                    }}
                    onMouseEnter={() => setActiveSuggestion(index)}
                  >
                    <Search size={14} />
                    {suggestion}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="input-group">
          <label htmlFor="servings">
            <Users size={20} />
            Number of Servings
          </label>
          <div className="servings-input">
            <button 
              type="button" 
              onClick={() => setServings(Math.max(1, servings - 1))}
              disabled={loading || servings <= 1}
            >
              -
            </button>
            <input
              type="number"
              id="servings"
              value={servings}
              onChange={(e) => setServings(Math.max(1, parseInt(e.target.value) || 1))}
              min="1"
              max="50"
              disabled={loading}
            />
            <button 
              type="button" 
              onClick={() => setServings(servings + 1)}
              disabled={loading}
            >
              +
            </button>
          </div>
        </div>

        <div className="dietary-section">
          <label>Dietary Preferences</label>
          <div className="dietary-grid">
            {DIETARY_OPTIONS.map(option => {
              const Icon = option.icon
              return (
                <button
                  key={option.id}
                  type="button"
                  className={`dietary-btn ${dietaryFilters.includes(option.id) ? 'active' : ''}`}
                  onClick={() => handleDietaryToggle(option.id)}
                  disabled={loading}
                >
                  <Icon size={16} />
                  {option.label}
                </button>
              )
            })}
          </div>
        </div>

        {error && <div className="error-message">{error}</div>}

        <button type="submit" className="submit-btn" disabled={loading}>
          {loading ? (
            <>
              <Loader2 size={20} className="spin" />
              Generating Recipes...
            </>
          ) : (
            <>
              <Search size={20} />
              Generate Recipe Options
            </>
          )}
        </button>
      </form>
    </div>
  )
}

export default RecipeSearch
