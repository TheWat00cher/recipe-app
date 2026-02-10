import { useState, useEffect } from 'react'
import { ArrowLeft, Clock, ChefHat, Loader2, Star, Flame, Leaf, Utensils, Sparkles } from 'lucide-react'

// Fun loading messages
const LOADING_MESSAGES = [
  { text: "Gathering your ingredients...", icon: Leaf },
  { text: "Consulting the master chef...", icon: ChefHat },
  { text: "Preparing your kitchen...", icon: Utensils },
  { text: "Adding secret spices...", icon: Sparkles },
  { text: "Heating up the stove...", icon: Flame },
  { text: "Almost ready to cook...", icon: Clock },
]

function RecipeOptions({ data, onSelect, onBack }) {
  const [loading, setLoading] = useState(null)
  const [loadingProgress, setLoadingProgress] = useState(0)
  const [loadingMessageIndex, setLoadingMessageIndex] = useState(0)

  // Loading progress simulation
  useEffect(() => {
    let progressInterval
    let messageInterval
    
    if (loading !== null) {
      setLoadingProgress(0)
      setLoadingMessageIndex(0)
      
      progressInterval = setInterval(() => {
        setLoadingProgress(prev => {
          if (prev >= 95) return prev
          const increment = Math.random() * 15 + 5
          return Math.min(prev + increment, 95)
        })
      }, 600)
      
      messageInterval = setInterval(() => {
        setLoadingMessageIndex(prev => (prev + 1) % LOADING_MESSAGES.length)
      }, 1500)
    } else {
      setLoadingProgress(100)
    }
    
    return () => {
      clearInterval(progressInterval)
      clearInterval(messageInterval)
    }
  }, [loading])

  const handleSelect = async (option) => {
    setLoading(option.id)
    await onSelect(option)
    setLoading(null)
  }

  const getDifficultyColor = (difficulty) => {
    switch (difficulty?.toLowerCase()) {
      case 'easy': return 'difficulty-easy'
      case 'medium': return 'difficulty-medium'
      case 'hard': return 'difficulty-hard'
      default: return ''
    }
  }

  const CurrentLoadingIcon = LOADING_MESSAGES[loadingMessageIndex].icon

  return (
    <div className="options-container">
      {/* Playful Loading Overlay */}
      {loading !== null && (
        <div className="loading-overlay">
          <div className="loading-card">
            <div className="loading-chef">
              <ChefHat size={48} className="chef-hat-bounce" />
            </div>
            <h3>Preparing Your Recipe</h3>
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

      <button className="back-btn" onClick={onBack}>
        <ArrowLeft size={16} />
        Back
      </button>

      <div className="options-header">
        <h2>Select a Recipe</h2>
        <p>
          {data.options.length} variations of <strong>{data.dishName}</strong> for {data.servings}
        </p>
      </div>

      <div className="options-grid">
        {data.options.map(option => (
          <div key={option.id} className="option-card">
            <div className="option-header">
              <h3>{option.title}</h3>
              <span className={`difficulty-badge ${getDifficultyColor(option.difficulty)}`}>
                {option.difficulty}
              </span>
            </div>

            <p className="option-description">{option.description}</p>

            <div className="option-meta">
              <div className="meta-item">
                <Clock size={16} />
                <span>Prep: {option.prepTime} min</span>
              </div>
              <div className="meta-item">
                <Clock size={16} />
                <span>Cook: {option.cookTime} min</span>
              </div>
              <div className="meta-item">
                <ChefHat size={16} />
                <span>{option.cuisine}</span>
              </div>
            </div>

            <div className="option-highlights">
              <h4>Highlights</h4>
              <ul>
                {option.highlights?.map((highlight, idx) => (
                  <li key={idx}>
                    <Star size={14} />
                    {highlight}
                  </li>
                ))}
              </ul>
            </div>

            <button 
              className="select-btn"
              onClick={() => handleSelect(option)}
              disabled={loading !== null}
            >
              {loading === option.id ? (
                <>
                  <Loader2 size={18} className="spin" />
                  Loading Recipe...
                </>
              ) : (
                'Select This Recipe'
              )}
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

export default RecipeOptions
