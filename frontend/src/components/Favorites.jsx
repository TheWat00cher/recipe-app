import { Heart, Trash2, Clock, Users, ChefHat, ArrowLeft } from 'lucide-react'
import { useFavorites } from '../context/FavoritesContext'

function Favorites({ onSelectRecipe, onBack }) {
  const { favorites, loading, removeFavorite } = useFavorites()

  const handleRemove = async (e, id) => {
    e.stopPropagation()
    await removeFavorite(id)
  }

  if (loading) {
    return (
      <div className="favorites-container">
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading favorites...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="favorites-container">
      <button className="back-btn" onClick={onBack}>
        <ArrowLeft size={16} />
        Back
      </button>

      <div className="favorites-header">
        <h2>Favorites</h2>
        <p>{favorites.length} saved recipe{favorites.length !== 1 ? 's' : ''}</p>
      </div>

      {favorites.length === 0 ? (
        <div className="empty-favorites">
          <Heart size={64} />
          <h3>No favorites yet</h3>
          <p>Start exploring recipes and save your favorites here!</p>
          <button onClick={onBack}>Generate Recipes</button>
        </div>
      ) : (
        <div className="favorites-grid">
          {favorites.map(recipe => (
            <div 
              key={recipe.id} 
              className="favorite-card"
              onClick={() => onSelectRecipe(recipe)}
            >
              <div className="favorite-header">
                <h3>{recipe.title}</h3>
                <button 
                  className="remove-btn"
                  onClick={(e) => handleRemove(e, recipe.id)}
                  title="Remove from favorites"
                >
                  <Trash2 size={18} />
                </button>
              </div>

              <p className="favorite-description">{recipe.description}</p>

              <div className="favorite-meta">
                <div className="meta-item">
                  <Clock size={16} />
                  <span>{recipe.totalTime} min</span>
                </div>
                <div className="meta-item">
                  <Users size={16} />
                  <span>{recipe.servings} servings</span>
                </div>
                <div className="meta-item">
                  <ChefHat size={16} />
                  <span>{recipe.difficulty}</span>
                </div>
              </div>

              <div className="favorite-footer">
                <span className="saved-date">
                  Saved {new Date(recipe.savedAt).toLocaleDateString()}
                </span>
                <span className="view-recipe">View Recipe →</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default Favorites
