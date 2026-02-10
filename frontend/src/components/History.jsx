import { useState, useEffect } from 'react'
import { ArrowLeft, Clock, Trash2, ChefHat, Search, Calendar } from 'lucide-react'

function History({ onSelectRecipe, onBack }) {
  const [history, setHistory] = useState([])
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    // Load history from localStorage
    const saved = localStorage.getItem('recipeHistory')
    if (saved) {
      setHistory(JSON.parse(saved))
    }
  }, [])

  const clearHistory = () => {
    localStorage.removeItem('recipeHistory')
    setHistory([])
  }

  const removeFromHistory = (id) => {
    const updated = history.filter(item => item.id !== id)
    setHistory(updated)
    localStorage.setItem('recipeHistory', JSON.stringify(updated))
  }

  const formatDate = (dateString) => {
    const date = new Date(dateString)
    const now = new Date()
    const diff = now - date
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    
    if (days === 0) {
      const hours = Math.floor(diff / (1000 * 60 * 60))
      if (hours === 0) {
        const minutes = Math.floor(diff / (1000 * 60))
        return minutes <= 1 ? 'Just now' : `${minutes} minutes ago`
      }
      return hours === 1 ? '1 hour ago' : `${hours} hours ago`
    } else if (days === 1) {
      return 'Yesterday'
    } else if (days < 7) {
      return `${days} days ago`
    } else {
      return date.toLocaleDateString()
    }
  }

  const filteredHistory = history.filter(item =>
    item.dishName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.selectedRecipe?.title?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const groupedHistory = filteredHistory.reduce((groups, item) => {
    const date = new Date(item.timestamp)
    const today = new Date()
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)
    
    let groupKey
    if (date.toDateString() === today.toDateString()) {
      groupKey = 'Today'
    } else if (date.toDateString() === yesterday.toDateString()) {
      groupKey = 'Yesterday'
    } else {
      groupKey = 'Earlier'
    }
    
    if (!groups[groupKey]) {
      groups[groupKey] = []
    }
    groups[groupKey].push(item)
    return groups
  }, {})

  return (
    <div className="history-container">
      <button className="back-btn" onClick={onBack}>
        <ArrowLeft size={16} />
        Back
      </button>

      <div className="history-header">
        <div className="history-title-row">
          <div>
            <h2>History</h2>
            <p>{history.length} {history.length === 1 ? 'recipe' : 'recipes'}</p>
          </div>
          {history.length > 0 && (
            <button className="clear-history-btn" onClick={clearHistory}>
              <Trash2 size={18} />
              Clear All
            </button>
          )}
        </div>

        {history.length > 0 && (
          <div className="history-search">
            <Search size={20} />
            <input
              type="text"
              placeholder="Search history..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        )}
      </div>

      {history.length === 0 ? (
        <div className="empty-history">
          <Clock size={64} />
          <h3>No History Yet</h3>
          <p>Your searched recipes will appear here</p>
          <button className="primary-btn" onClick={onBack}>
            Start Cooking
          </button>
        </div>
      ) : filteredHistory.length === 0 ? (
        <div className="empty-history">
          <Search size={64} />
          <h3>No Results</h3>
          <p>No recipes match "{searchTerm}"</p>
        </div>
      ) : (
        <div className="history-groups">
          {Object.entries(groupedHistory).map(([group, items]) => (
            <div key={group} className="history-group">
              <h3 className="group-title">
                <Calendar size={18} />
                {group}
              </h3>
              <div className="history-list">
                {items.map(item => (
                  <div key={item.id} className="history-card">
                    <div className="history-card-content" onClick={() => item.recipe && onSelectRecipe(item.recipe)}>
                      <div className="history-icon">
                        <ChefHat size={24} />
                      </div>
                      <div className="history-info">
                        <h4>{item.selectedRecipe?.title || item.dishName}</h4>
                        <div className="history-meta">
                          <span className="history-dish">{item.dishName}</span>
                          <span className="history-servings">{item.servings} servings</span>
                          <span className="history-time">{formatDate(item.timestamp)}</span>
                        </div>
                        {item.provider && (
                          <span className="history-provider">via {item.provider}</span>
                        )}
                      </div>
                    </div>
                    <button 
                      className="remove-history-btn"
                      onClick={(e) => {
                        e.stopPropagation()
                        removeFromHistory(item.id)
                      }}
                      title="Remove from history"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default History
