import React, { useState, useEffect, useCallback } from 'react';
import { Play, Pause, RotateCcw, ChevronLeft, ChevronRight, Volume2 } from 'lucide-react';

interface Answer {
  number: number;
  option: string;
}

const ExamGrader: React.FC = () => {
  const [inputText, setInputText] = useState('');
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isStarted, setIsStarted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);

  useEffect(() => {
    // Check if speech synthesis is supported
    setSpeechSupported('speechSynthesis' in window);
  }, []);

  const parseAnswers = (text: string): Answer[] => {
    const lines = text.trim().split('\n');
    const parsedAnswers: Answer[] = [];
    
    lines.forEach((line) => {
      const match = line.match(/Respuesta\s*(\d+):\s*([A-D])/i);
      if (match) {
        parsedAnswers.push({
          number: parseInt(match[1]),
          option: match[2].toUpperCase()
        });
      }
    });
    
    return parsedAnswers.sort((a, b) => a.number - b.number);
  };

  const speakAnswer = useCallback((answer: Answer) => {
    if (!speechSupported) return;
    
    // Cancel any ongoing speech
    window.speechSynthesis.cancel();
    
    const utterance = new SpeechSynthesisUtterance(
      `Respuesta ${answer.number}, inciso ${answer.option}`
    );
    
    utterance.rate = 0.8;
    utterance.pitch = 1;
    utterance.volume = 1;
    utterance.lang = 'es-ES';
    
    utterance.onstart = () => setIsPlaying(true);
    utterance.onend = () => setIsPlaying(false);
    utterance.onerror = () => setIsPlaying(false);
    
    window.speechSynthesis.speak(utterance);
  }, [speechSupported]);

  const handleStart = () => {
    const parsedAnswers = parseAnswers(inputText);
    if (parsedAnswers.length === 0) {
      alert('Por favor, ingresa respuestas en el formato correcto.');
      return;
    }
    
    setAnswers(parsedAnswers);
    setCurrentIndex(0);
    setIsStarted(true);
    
    // Speak the first answer
    setTimeout(() => {
      speakAnswer(parsedAnswers[0]);
    }, 500);
  };

  const handleReset = () => {
    window.speechSynthesis.cancel();
    setIsStarted(false);
    setCurrentIndex(0);
    setAnswers([]);
    setIsPlaying(false);
  };

  const navigateAnswer = useCallback((direction: 'next' | 'prev') => {
    if (!isStarted || answers.length === 0) return;
    
    let newIndex = currentIndex;
    if (direction === 'next' && currentIndex < answers.length - 1) {
      newIndex = currentIndex + 1;
    } else if (direction === 'prev' && currentIndex > 0) {
      newIndex = currentIndex - 1;
    }
    
    if (newIndex !== currentIndex) {
      setCurrentIndex(newIndex);
      speakAnswer(answers[newIndex]);
    }
  }, [currentIndex, answers, isStarted, speakAnswer]);

  const repeatAnswer = () => {
    if (answers[currentIndex]) {
      speakAnswer(answers[currentIndex]);
    }
  };

  // Keyboard event handler
  useEffect(() => {
    const handleKeyPress = (event: KeyboardEvent) => {
      if (!isStarted) return;
      
      switch (event.code) {
        case 'Space':
          event.preventDefault();
          navigateAnswer('next');
          break;
        case 'ArrowLeft':
          event.preventDefault();
          navigateAnswer('prev');
          break;
        case 'KeyR':
          event.preventDefault();
          repeatAnswer();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [navigateAnswer, isStarted]);

  const currentAnswer = answers[currentIndex];
  const progress = answers.length > 0 ? ((currentIndex + 1) / answers.length) * 100 : 0;

  if (!isStarted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
        <div className="max-w-4xl mx-auto">
          <div className="bg-white rounded-2xl shadow-xl p-8">
            <div className="text-center mb-8">
              <h1 className="text-4xl font-bold text-gray-800 mb-4">
                Asistente para Calificar Exámenes
              </h1>
              <p className="text-lg text-gray-600">
                Pega las respuestas y navega con Espacio (siguiente) y ← (anterior)
              </p>
            </div>
            
            <div className="space-y-6">
              <div>
                <label className="block text-lg font-semibold text-gray-700 mb-3">
                  Respuestas del Examen:
                </label>
                <textarea
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Pega aquí las respuestas en formato:&#10;Respuesta 1: A&#10;Respuesta 2: D&#10;Respuesta 3: C&#10;..."
                  className="w-full h-64 p-4 border-2 border-gray-300 rounded-xl resize-none focus:border-blue-500 focus:outline-none text-sm font-mono"
                />
              </div>
              
              <div className="text-center">
                <button
                  onClick={handleStart}
                  disabled={!inputText.trim()}
                  className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white px-12 py-4 rounded-xl text-xl font-semibold transition-colors duration-200 flex items-center gap-3 mx-auto"
                >
                  <Play size={24} />
                  Comenzar
                </button>
              </div>
              
              {!speechSupported && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-center">
                  <p className="text-yellow-800">
                    ⚠️ La síntesis de voz no está disponible en tu navegador
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Progress Bar */}
        <div className="bg-white rounded-xl shadow-lg p-4 mb-6">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium text-gray-600">
              Pregunta {currentIndex + 1} de {answers.length}
            </span>
            <span className="text-sm font-medium text-gray-600">
              {Math.round(progress)}%
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3">
            <div
              className="bg-blue-600 h-3 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
        </div>

        {/* Main Display */}
        <div className="bg-white rounded-2xl shadow-xl p-12 text-center mb-6">
          <div className="space-y-6">
            <h2 className="text-6xl font-bold text-gray-800">
              Respuesta {currentAnswer?.number}
            </h2>
            <div className="text-8xl font-black text-blue-600">
              Inciso {currentAnswer?.option}
            </div>
            <div className="flex justify-center">
              {isPlaying ? (
                <div className="flex items-center gap-2 text-green-600">
                  <Volume2 size={24} className="animate-pulse" />
                  <span className="text-lg font-medium">Reproduciendo...</span>
                </div>
              ) : (
                <div className="text-gray-500">
                  <span className="text-lg">Presiona R para repetir</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <div className="flex justify-center items-center gap-4">
            <button
              onClick={() => navigateAnswer('prev')}
              disabled={currentIndex === 0}
              className="bg-gray-600 hover:bg-gray-700 disabled:bg-gray-300 text-white px-6 py-3 rounded-lg font-semibold transition-colors duration-200 flex items-center gap-2"
            >
              <ChevronLeft size={20} />
              Anterior (←)
            </button>
            
            <button
              onClick={repeatAnswer}
              className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg font-semibold transition-colors duration-200 flex items-center gap-2"
            >
              <Volume2 size={20} />
              Repetir (R)
            </button>
            
            <button
              onClick={() => navigateAnswer('next')}
              disabled={currentIndex === answers.length - 1}
              className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white px-6 py-3 rounded-lg font-semibold transition-colors duration-200 flex items-center gap-2"
            >
              Siguiente (Espacio)
              <ChevronRight size={20} />
            </button>
            
            <button
              onClick={handleReset}
              className="bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg font-semibold transition-colors duration-200 flex items-center gap-2"
            >
              <RotateCcw size={20} />
              Reiniciar
            </button>
          </div>
          
          <div className="mt-4 text-center text-gray-600">
            <p className="text-sm">
              <strong>Controles:</strong> Espacio (siguiente) • ← (anterior) • R (repetir)
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExamGrader;