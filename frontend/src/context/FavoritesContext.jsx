import { createContext, useContext, useState, useEffect } from 'react'

// API Base URL - empty for dev (uses proxy), set in .env.production for prod
const API_BASE_URL = import.meta.env.VITE_API_URL || ''

const FavoritesContext = createContext()

export function FavoritesProvider({ children }) {
  const [favorites, setFavorites] = useState([])
  const [loading, setLoading] = useState(true)

  // Load favorites from backend on mount
  useEffect(() => {
    fetchFavorites()
  }, [])

  const fetchFavorites = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/recipes/favorites`)
      const data = await response.json()
      if (data.success) {
        setFavorites(data.favorites)
      }
    } catch (error) {
      console.error('Error fetching favorites:', error)
    } finally {
      setLoading(false)
    }
  }

  const addFavorite = async (recipe) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/recipes/favorites`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recipe })
      })
      const data = await response.json()
      if (data.success) {
        setFavorites(prev => [...prev, data.recipe])
        return { success: true }
      }
      return { success: false, error: data.error }
    } catch (error) {
      console.error('Error adding favorite:', error)
      return { success: false, error: error.message }
    }
  }

  const removeFavorite = async (id) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/recipes/favorites/${id}`, {
        method: 'DELETE'
      })
      const data = await response.json()
      if (data.success) {
        setFavorites(prev => prev.filter(fav => fav.id !== id))
        return { success: true }
      }
      return { success: false, error: data.error }
    } catch (error) {
      console.error('Error removing favorite:', error)
      return { success: false, error: error.message }
    }
  }

  const isFavorite = (title) => {
    return favorites.some(fav => fav.title === title)
  }

  return (
    <FavoritesContext.Provider value={{ 
      favorites, 
      loading, 
      addFavorite, 
      removeFavorite, 
      isFavorite,
      fetchFavorites 
    }}>
      {children}
    </FavoritesContext.Provider>
  )
}

export function useFavorites() {
  const context = useContext(FavoritesContext)
  if (!context) {
    throw new Error('useFavorites must be used within a FavoritesProvider')
  }
  return context
}
