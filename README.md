# AI Recipe Generator 🍳

A modern, AI-powered recipe website that generates personalized cooking recipes. Features multiple AI provider support with automatic fallback, beautiful colorful UI, and a complete cooking experience.

![Recipe App](https://img.shields.io/badge/React-18.2-blue) ![Node.js](https://img.shields.io/badge/Node.js-18+-green) ![AI Powered](https://img.shields.io/badge/AI-Multi--Provider-purple)

## ✨ Features

### Core Features
- 🔍 **Smart Recipe Search** - Enter any dish name with autocomplete suggestions
- 👥 **Dynamic Servings** - Adjust portions and ingredients scale automatically
- 🥗 **Dietary Filters** - Vegetarian, Vegan, Gluten-Free, Dairy-Free, Keto, Low-Carb
- 🎯 **3 Recipe Variations** - Get multiple options with different difficulty levels

### AI Integration
- 🤖 **Multi-Provider AI** - Supports Ollama (local), OpenAI, and Google Gemini
- 🔄 **Automatic Fallback** - Seamlessly switches between providers if one fails
- 💡 **Smart Substitutions** - Click any ingredient to get AI-powered alternatives
- 🏠 **Local AI Option** - Run completely offline with Ollama

### User Experience
- 📋 **Step-by-Step Mode** - Interactive cooking guide with progress tracking
- ❤️ **Favorites** - Save and organize your favorite recipes
- 📜 **History** - Track your recipe searches with timestamps
- 🎨 **Modern UI** - Vibrant, colorful design with smooth animations
- 📱 **Fully Responsive** - Works beautifully on desktop, tablet, and mobile
- 🎪 **Playful Loading** - Fun animated loading screen with progress percentage and cooking messages
- 🍕 **Interactive Background** - Floating real food photos that animate and scale on hover

## 🛠️ Tech Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | React 18, Vite 5.1, Lucide Icons |
| **Backend** | Node.js, Express 4.18 |
| **AI Providers** | Ollama (llama3.2), OpenAI (GPT-3.5), Google Gemini |
| **Styling** | Custom CSS with CSS Variables, Gradients, Glass Morphism |
| **State** | React Context API, localStorage |

## 🚀 Getting Started

### Prerequisites

- **Node.js 18+** installed
- **One of the following AI options:**
  - **Ollama** (Recommended - Free & Local): [Download Ollama](https://ollama.ai)
  - **OpenAI API Key**: [Get API Key](https://platform.openai.com/api-keys)
  - **Google Gemini API Key**: [Get API Key](https://makersuite.google.com/app/apikey)

### Quick Start

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd recipe-app
   ```

2. **Setup Backend**
   ```bash
   cd backend
   npm install
   
   # Create environment file
   cp .env.example .env
   ```

3. **Configure AI Provider** (edit `.env`)
   ```env
   # For Ollama (Recommended - runs locally)
   OLLAMA_BASE_URL=http://localhost:11434
   OLLAMA_MODEL=llama3.2
   
   # OR for OpenAI
   OPENAI_API_KEY=your_openai_key
   
   # OR for Google Gemini
   GEMINI_API_KEY=your_gemini_key
   ```

4. **Setup Ollama (if using local AI)**
   ```bash
   # Install Ollama, then pull the model
   ollama pull llama3.2
   ```

5. **Setup Frontend**
   ```bash
   cd ../frontend
   npm install
   ```

### Running the App

**Terminal 1 - Start Backend:**
```bash
cd backend
node server.js
```
Server runs on `http://localhost:5000`

**Terminal 2 - Start Frontend:**
```bash
cd frontend
npm run dev
```
App runs on `http://localhost:3002`

## 📁 Project Structure

```
recipe-app/
├── backend/
│   ├── routes/
│   │   └── recipes.js           # API routes
│   ├── services/
│   │   ├── unifiedAIService.js  # Multi-provider AI handler
│   │   ├── ollamaService.js     # Ollama integration
│   │   ├── openaiService.js     # OpenAI integration
│   │   └── geminiService.js     # Gemini integration
│   ├── server.js                # Express server
│   ├── package.json
│   └── .env.example
│
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── RecipeSearch.jsx     # Search with autocomplete
    │   │   ├── RecipeOptions.jsx    # Recipe variations display
    │   │   ├── RecipeDetails.jsx    # Full recipe view
    │   │   ├── StepByStepMode.jsx   # Interactive cooking mode
    │   │   ├── Favorites.jsx        # Saved recipes
    │   │   └── History.jsx          # Search history
    │   ├── context/
    │   │   └── FavoritesContext.jsx # Favorites state management
    │   ├── App.jsx                  # Main app component
    │   ├── main.jsx                 # Entry point
    │   └── index.css                # Complete styling (2000+ lines)
    ├── index.html
    ├── vite.config.js
    └── package.json
```

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/recipes/options` | Get 3 recipe variations for a dish |
| `POST` | `/api/recipes/full` | Get complete recipe with ingredients & steps |
| `POST` | `/api/recipes/substitutions` | Get AI-powered ingredient alternatives |

### Request Examples

**Get Recipe Options:**
```json
POST /api/recipes/options
{
  "dishName": "Butter Chicken",
  "servings": 4,
  "dietary": ["gluten-free"]
}
```

**Get Full Recipe:**
```json
POST /api/recipes/full
{
  "dishName": "Classic Butter Chicken",
  "servings": 4,
  "dietary": []
}
```

## 🎨 Design Features

- **Glass Morphism** - Frosted glass effect on header and cards
- **Gradient Accents** - Beautiful color gradients throughout
- **Smooth Animations** - Subtle transitions and hover effects
- **Color-Coded Elements** - Difficulty badges, dietary tags, step indicators
- **Dark Scrollbar** - Custom gradient scrollbar styling
- **Responsive Grid** - Adaptive layouts for all screen sizes
- **Floating Food Background** - 24 real food photos from Unsplash with hover interactions
- **Playful Loading Screen** - Progress bar, rotating messages, chef animations

## 📖 How to Use

1. **Search** - Type a dish name (e.g., "Pasta Carbonara", "Pad Thai")
2. **Adjust** - Set number of servings with +/- buttons
3. **Filter** - Select any dietary preferences
4. **Generate** - Click "Generate Recipe" button
5. **Choose** - Pick from 3 AI-generated variations
6. **Cook** - View full recipe or start step-by-step mode
7. **Save** - Add to favorites for quick access later
8. **Substitute** - Click any ingredient for alternatives

## 🔧 AI Provider Priority

The app automatically tries providers in this order:

1. **Ollama** (Local) - Fast, free, works offline
2. **OpenAI** - GPT-3.5-turbo, requires API key
3. **Gemini** - Google's AI, requires API key
4. **Demo Mode** - Fallback with sample recipes

## 📝 Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `PORT` | Backend server port (default: 5000) | No |
| `OLLAMA_BASE_URL` | Ollama API URL | For Ollama |
| `OLLAMA_MODEL` | Ollama model name | For Ollama |
| `OPENAI_API_KEY` | OpenAI API key | For OpenAI |
| `GEMINI_API_KEY` | Google Gemini API key | For Gemini |

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

MIT License - feel free to use this project for personal or commercial purposes.

---

Built with ❤️ using React, Node.js, and AI
