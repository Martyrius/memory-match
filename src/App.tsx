import { useState, useEffect, useCallback } from 'react'

// Card emojis for matching
const CARD_EMOJIS = ['🎮', '🎲', '🎯', '🎪', '🎭', '🎨', '🎬', '🎤', '🎧', '🎹', '🎸', '🎺']

type Card = {
  id: number
  emoji: string
  isFlipped: boolean
  isMatched: boolean
}

type Difficulty = {
  name: string
  pairs: number
  cols: number
}

const DIFFICULTIES: Difficulty[] = [
  { name: 'Easy', pairs: 6, cols: 4 },
  { name: 'Medium', pairs: 8, cols: 4 },
  { name: 'Hard', pairs: 12, cols: 6 },
]

function shuffleArray<T>(array: T[]): T[] {
  const newArray = [...array]
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[newArray[i], newArray[j]] = [newArray[j], newArray[i]]
  }
  return newArray
}

function createCards(pairs: number): Card[] {
  const emojis = CARD_EMOJIS.slice(0, pairs)
  const cards: Card[] = []
  
  emojis.forEach((emoji, index) => {
    cards.push(
      { id: index * 2, emoji, isFlipped: false, isMatched: false },
      { id: index * 2 + 1, emoji, isFlipped: false, isMatched: false }
    )
  })
  
  return shuffleArray(cards)
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

function Card({ card, onClick, disabled }: { card: Card; onClick: () => void; disabled: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled || card.isMatched}
      className={`
        aspect-square w-full rounded-xl text-4xl md:text-5xl font-bold
        transition-all duration-300 transform
        ${card.isFlipped || card.isMatched
          ? 'bg-white rotate-y-0 shadow-lg'
          : 'bg-gradient-to-br from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 hover:scale-105 shadow-md'
        }
        ${card.isMatched ? 'opacity-60 scale-95' : ''}
        ${!card.isFlipped && !card.isMatched && !disabled ? 'cursor-pointer' : ''}
        flex items-center justify-center
        border-2 ${card.isFlipped || card.isMatched ? 'border-gray-200' : 'border-indigo-400'}
      `}
      style={{
        perspective: '1000px',
        transformStyle: 'preserve-3d',
      }}
    >
      {(card.isFlipped || card.isMatched) ? card.emoji : '?'}
    </button>
  )
}

function App() {
  const [difficulty, setDifficulty] = useState<Difficulty>(DIFFICULTIES[0])
  const [cards, setCards] = useState<Card[]>([])
  const [flippedCards, setFlippedCards] = useState<number[]>([])
  const [moves, setMoves] = useState(0)
  const [time, setTime] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isWon, setIsWon] = useState(false)
  const [bestScores, setBestScores] = useState<Record<string, { moves: number; time: number }>>({})

  // Load best scores from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('memoryMatchBestScores')
    if (saved) {
      setBestScores(JSON.parse(saved))
    }
  }, [])

  // Timer
  useEffect(() => {
    let interval: number | undefined
    if (isPlaying && !isWon) {
      interval = setInterval(() => {
        setTime((t) => t + 1)
      }, 1000)
    }
    return () => clearInterval(interval)
  }, [isPlaying, isWon])

  // Check for matches
  useEffect(() => {
    if (flippedCards.length === 2) {
      const [first, second] = flippedCards
      const firstCard = cards.find((c) => c.id === first)
      const secondCard = cards.find((c) => c.id === second)

      if (firstCard && secondCard && firstCard.emoji === secondCard.emoji) {
        // Match found
        setTimeout(() => {
          setCards((prev) =>
            prev.map((c) =>
              c.id === first || c.id === second ? { ...c, isMatched: true, isFlipped: false } : c
            )
          )
          setFlippedCards([])
        }, 500)
      } else {
        // No match
        setTimeout(() => {
          setCards((prev) =>
            prev.map((c) =>
              c.id === first || c.id === second ? { ...c, isFlipped: false } : c
            )
          )
          setFlippedCards([])
        }, 1000)
      }
    }
  }, [flippedCards, cards])

  // Check for win
  useEffect(() => {
    if (cards.length > 0 && cards.every((c) => c.isMatched)) {
      setIsWon(true)
      setIsPlaying(false)
      
      // Save best score
      const currentBest = bestScores[difficulty.name]
      if (!currentBest || moves < currentBest.moves || (moves === currentBest.moves && time < currentBest.time)) {
        const newScores = { ...bestScores, [difficulty.name]: { moves, time } }
        setBestScores(newScores)
        localStorage.setItem('memoryMatchBestScores', JSON.stringify(newScores))
      }
    }
  }, [cards, moves, time, difficulty.name, bestScores])

  const startGame = useCallback((diff: Difficulty) => {
    setDifficulty(diff)
    setCards(createCards(diff.pairs))
    setFlippedCards([])
    setMoves(0)
    setTime(0)
    setIsPlaying(true)
    setIsWon(false)
  }, [])

  const handleCardClick = (cardId: number) => {
    if (flippedCards.length >= 2) return
    if (flippedCards.includes(cardId)) return
    
    const card = cards.find((c) => c.id === cardId)
    if (!card || card.isMatched || card.isFlipped) return

    setCards((prev) =>
      prev.map((c) => (c.id === cardId ? { ...c, isFlipped: true } : c))
    )
    setFlippedCards((prev) => [...prev, cardId])
    
    if (flippedCards.length === 1) {
      setMoves((m) => m + 1)
    }
  }

  const bestScore = bestScores[difficulty.name]

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-gray-900 text-white p-4 md:p-8">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl md:text-5xl font-bold mb-2 bg-gradient-to-r from-pink-400 to-purple-400 bg-clip-text text-transparent">
            Memory Match
          </h1>
          <p className="text-gray-400">Find all the matching pairs!</p>
        </div>

        {/* Stats Bar */}
        {isPlaying && (
          <div className="flex justify-center gap-8 mb-6 text-lg">
            <div className="bg-white/10 px-4 py-2 rounded-lg">
              <span className="text-gray-400">Moves:</span>{' '}
              <span className="font-bold">{moves}</span>
            </div>
            <div className="bg-white/10 px-4 py-2 rounded-lg">
              <span className="text-gray-400">Time:</span>{' '}
              <span className="font-bold">{formatTime(time)}</span>
            </div>
          </div>
        )}

        {/* Game Board or Menu */}
        {!isPlaying && !isWon ? (
          <div className="text-center space-y-6">
            <h2 className="text-2xl font-semibold mb-4">Select Difficulty</h2>
            <div className="flex flex-col gap-4 max-w-xs mx-auto">
              {DIFFICULTIES.map((diff) => (
                <button
                  key={diff.name}
                  onClick={() => startGame(diff)}
                  className="px-6 py-4 bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-400 hover:to-purple-400 rounded-xl font-semibold text-lg transition-all hover:scale-105 shadow-lg"
                >
                  {diff.name} ({diff.pairs} pairs)
                  {bestScores[diff.name] && (
                    <div className="text-sm text-white/70 mt-1">
                      Best: {bestScores[diff.name].moves} moves in {formatTime(bestScores[diff.name].time)}
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>
        ) : isWon ? (
          <div className="text-center space-y-6">
            <div className="text-6xl mb-4">🎉</div>
            <h2 className="text-3xl font-bold text-green-400">You Won!</h2>
            <div className="text-xl space-y-2">
              <p>Moves: <span className="font-bold">{moves}</span></p>
              <p>Time: <span className="font-bold">{formatTime(time)}</span></p>
              {bestScore && bestScore.moves === moves && bestScore.time === time && (
                <p className="text-yellow-400 font-bold">🏆 New Best Score!</p>
              )}
            </div>
            <div className="flex flex-col gap-3 max-w-xs mx-auto mt-6">
              <button
                onClick={() => startGame(difficulty)}
                className="px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-400 hover:to-emerald-400 rounded-xl font-semibold transition-all hover:scale-105"
              >
                Play Again
              </button>
              <button
                onClick={() => { setIsPlaying(false); setIsWon(false) }}
                className="px-6 py-3 bg-white/10 hover:bg-white/20 rounded-xl font-semibold transition-all"
              >
                Change Difficulty
              </button>
            </div>
          </div>
        ) : (
          <>
            <div
              className="grid gap-3 md:gap-4 mb-6"
              style={{ gridTemplateColumns: `repeat(${difficulty.cols}, minmax(0, 1fr))` }}
            >
              {cards.map((card) => (
                <Card
                  key={card.id}
                  card={card}
                  onClick={() => handleCardClick(card.id)}
                  disabled={flippedCards.length >= 2}
                />
              ))}
            </div>
            <div className="text-center">
              <button
                onClick={() => { setIsPlaying(false); setIsWon(false) }}
                className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-sm transition-all"
              >
                ← Back to Menu
              </button>
            </div>
          </>
        )}

        {/* Best Score Display */}
        {isPlaying && bestScore && (
          <div className="text-center mt-4 text-gray-400 text-sm">
            Best: {bestScore.moves} moves in {formatTime(bestScore.time)}
          </div>
        )}

        {/* Footer */}
        <div className="text-center mt-12 text-gray-500 text-sm">
          Built with ⚔️ by Martyrius | App Forge
        </div>
      </div>
    </div>
  )
}

export default App
