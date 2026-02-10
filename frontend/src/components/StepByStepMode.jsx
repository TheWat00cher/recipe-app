import { useState, useEffect, useRef } from 'react'
import { 
  ArrowLeft, ArrowRight, X, Clock, Play, Pause, 
  RotateCcw, CheckCircle, Lightbulb, Volume2
} from 'lucide-react'

function StepByStepMode({ recipe, onExit }) {
  const [currentStep, setCurrentStep] = useState(0)
  const [completedSteps, setCompletedSteps] = useState(new Set())
  const [timer, setTimer] = useState(null)
  const [timeRemaining, setTimeRemaining] = useState(0)
  const [isTimerRunning, setIsTimerRunning] = useState(false)
  const intervalRef = useRef(null)

  const steps = recipe.steps || []
  const step = steps[currentStep]

  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [])

  useEffect(() => {
    if (isTimerRunning && timeRemaining > 0) {
      intervalRef.current = setInterval(() => {
        setTimeRemaining(prev => {
          if (prev <= 1) {
            setIsTimerRunning(false)
            playAlarm()
            return 0
          }
          return prev - 1
        })
      }, 1000)
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [isTimerRunning, timeRemaining])

  const playAlarm = () => {
    // Play a beep sound using Web Audio API
    try {
      const audioContext = new (window.AudioContext || window.webkitAudioContext)()
      const oscillator = audioContext.createOscillator()
      const gainNode = audioContext.createGain()

      oscillator.connect(gainNode)
      gainNode.connect(audioContext.destination)

      oscillator.frequency.value = 800
      oscillator.type = 'sine'
      gainNode.gain.value = 0.3

      oscillator.start()
      
      // Beep pattern
      setTimeout(() => oscillator.stop(), 200)
    } catch (e) {
      console.log('Audio not supported')
    }
    
    alert('⏰ Timer finished!')
  }

  const startTimer = (minutes) => {
    setTimer(minutes)
    setTimeRemaining(minutes * 60)
    setIsTimerRunning(true)
  }

  const toggleTimer = () => {
    setIsTimerRunning(!isTimerRunning)
  }

  const resetTimer = () => {
    setIsTimerRunning(false)
    setTimeRemaining(timer * 60)
  }

  const stopTimer = () => {
    setIsTimerRunning(false)
    setTimer(null)
    setTimeRemaining(0)
  }

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const goToNext = () => {
    if (currentStep < steps.length - 1) {
      setCompletedSteps(prev => new Set([...prev, currentStep]))
      setCurrentStep(currentStep + 1)
    }
  }

  const goToPrev = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1)
    }
  }

  const markComplete = () => {
    setCompletedSteps(prev => new Set([...prev, currentStep]))
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1)
    }
  }

  const progress = ((completedSteps.size) / steps.length) * 100

  return (
    <div className="stepbystep-container">
      <div className="stepbystep-header">
        <button className="exit-btn" onClick={onExit}>
          <X size={20} />
          Exit Cooking Mode
        </button>
        <h2>{recipe.title}</h2>
        <div className="progress-info">
          Step {currentStep + 1} of {steps.length}
        </div>
      </div>

      <div className="progress-bar">
        <div className="progress-fill" style={{ width: `${progress}%` }} />
      </div>

      <div className="step-navigation">
        <div className="step-dots">
          {steps.map((_, idx) => (
            <button
              key={idx}
              className={`step-dot ${idx === currentStep ? 'active' : ''} ${completedSteps.has(idx) ? 'completed' : ''}`}
              onClick={() => setCurrentStep(idx)}
            >
              {completedSteps.has(idx) ? <CheckCircle size={16} /> : idx + 1}
            </button>
          ))}
        </div>
      </div>

      <div className="current-step">
        <div className="step-number-large">{currentStep + 1}</div>
        
        <div className="step-instruction-large">
          {step.instruction}
        </div>

        {step.duration && (
          <div className="step-timer-section">
            <div className="timer-info">
              <Clock size={20} />
              <span>This step takes about {step.duration} minutes</span>
            </div>
            
            {timer === null ? (
              <button 
                className="start-timer-btn"
                onClick={() => startTimer(step.duration)}
              >
                <Play size={18} />
                Start {step.duration} min Timer
              </button>
            ) : (
              <div className="active-timer">
                <div className={`timer-display ${timeRemaining <= 10 ? 'warning' : ''}`}>
                  {formatTime(timeRemaining)}
                </div>
                <div className="timer-controls">
                  <button onClick={toggleTimer}>
                    {isTimerRunning ? <Pause size={20} /> : <Play size={20} />}
                  </button>
                  <button onClick={resetTimer}>
                    <RotateCcw size={20} />
                  </button>
                  <button onClick={stopTimer}>
                    <X size={20} />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {step.tips && (
          <div className="step-tip-large">
            <Lightbulb size={20} />
            <p>{step.tips}</p>
          </div>
        )}
      </div>

      <div className="step-controls">
        <button 
          className="nav-btn prev"
          onClick={goToPrev}
          disabled={currentStep === 0}
        >
          <ArrowLeft size={20} />
          Previous
        </button>

        <button 
          className="complete-btn"
          onClick={markComplete}
        >
          <CheckCircle size={20} />
          {currentStep === steps.length - 1 ? 'Finish Cooking!' : 'Mark Complete'}
        </button>

        <button 
          className="nav-btn next"
          onClick={goToNext}
          disabled={currentStep === steps.length - 1}
        >
          Next
          <ArrowRight size={20} />
        </button>
      </div>

      {completedSteps.size === steps.length && (
        <div className="completion-message">
          <h3>🎉 Congratulations!</h3>
          <p>You've completed all the steps. Enjoy your {recipe.title}!</p>
          <button onClick={onExit}>Back to Recipe</button>
        </div>
      )}
    </div>
  )
}

export default StepByStepMode
