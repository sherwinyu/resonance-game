import { useState, useEffect } from 'react'
import './App.css'
import { SPECTRA } from './spectra'

function App() {
  const [gamePhase, setGamePhase] = useState('setup'); // setup, clue, guess, steal, reveal
  const [teams, setTeams] = useState([
    { name: 'Team 1', score: 0 },
    { name: 'Team 2', score: 0 }
  ]);
  const [currentTeam, setCurrentTeam] = useState(0);
  const [currentSpectrum, setCurrentSpectrum] = useState(null);
  const [targetPosition, setTargetPosition] = useState(50); // 0-100
  const [clue, setClue] = useState('');
  const [guessPosition, setGuessPosition] = useState(50);
  const [round, setRound] = useState(1);
  const [stealPredictions, setStealPredictions] = useState({}); // teamIndex -> 'left' or 'right'
  const [showInstructions, setShowInstructions] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [gameHistory, setGameHistory] = useState([]);
  const [debugMode, setDebugMode] = useState(false);

  // Load history and teams from localStorage on mount
  useEffect(() => {
    const savedHistory = localStorage.getItem('resonance-game-history');
    if (savedHistory) {
      try {
        setGameHistory(JSON.parse(savedHistory));
      } catch (e) {
        console.error('Failed to load history:', e);
      }
    }

    const savedTeams = localStorage.getItem('resonance-game-teams');
    if (savedTeams) {
      try {
        setTeams(JSON.parse(savedTeams));
      } catch (e) {
        console.error('Failed to load teams:', e);
      }
    }
  }, []);

  // Save history to localStorage whenever it changes
  useEffect(() => {
    if (gameHistory.length > 0) {
      localStorage.setItem('resonance-game-history', JSON.stringify(gameHistory));
    }
  }, [gameHistory]);

  // Save teams to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('resonance-game-teams', JSON.stringify(teams));
  }, [teams]);

  // Keyboard shortcut for debug mode
  useEffect(() => {
    const handleKeyPress = (e) => {
      if (e.key === 'd' || e.key === 'D') {
        setDebugMode(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, []);

  const startNewRound = () => {
    const randomSpectrum = SPECTRA[Math.floor(Math.random() * SPECTRA.length)];
    const randomTarget = Math.floor(Math.random() * 100);

    setCurrentSpectrum(randomSpectrum);
    setTargetPosition(randomTarget);
    setClue('');
    setGuessPosition(50);
    setStealPredictions({});
    setGamePhase('clue');
  };

  const submitClue = () => {
    if (clue.trim()) {
      setGamePhase('guess');
    }
  };

  const submitGuess = () => {
    setGamePhase('steal');
  };

  const submitSteal = () => {
    setGamePhase('reveal');

    // Calculate score based on distance for active team
    const distance = Math.abs(guessPosition - targetPosition);
    let points = 0;

    if (distance <= 5) {
      points = 4; // Bullseye
    } else if (distance <= 15) {
      points = 3; // Close
    } else if (distance <= 30) {
      points = 2; // Near
    } else if (distance <= 50) {
      points = 1; // Far
    }

    // Update active team score
    const newTeams = [...teams];
    newTeams[currentTeam].score += points;

    // Calculate steal points for opposing teams
    const stealResults = {};
    if (points < 4) { // Can't steal if active team got bullseye
      teams.forEach((team, index) => {
        if (index !== currentTeam && stealPredictions[index]) {
          const prediction = stealPredictions[index];
          const targetIsLeft = targetPosition < guessPosition;
          const targetIsRight = targetPosition > guessPosition;
          const correct = (prediction === 'left' && targetIsLeft) || (prediction === 'right' && targetIsRight);

          stealResults[index] = {
            prediction,
            correct,
            pointsEarned: correct ? 1 : 0
          };

          if (correct) {
            newTeams[index].score += 1;
          }
        }
      });
    }

    // Save to history
    const historyEntry = {
      round,
      timestamp: new Date().toISOString(),
      spectrum: {
        left: currentSpectrum.left,
        right: currentSpectrum.right,
        left_zh: currentSpectrum.left_zh,
        right_zh: currentSpectrum.right_zh
      },
      clue,
      activeTeam: teams[currentTeam].name,
      guessPosition,
      targetPosition,
      distance: Math.round(distance),
      pointsEarned: points,
      stealResults
    };

    setGameHistory([...gameHistory, historyEntry]);
    setTeams(newTeams);
  };

  const nextRound = () => {
    setRound(round + 1);
    setCurrentTeam((currentTeam + 1) % teams.length);
    startNewRound();
  };

  // Debug overlay component
  const DebugOverlay = ({ showTarget = false, targetPos = null, guessPos = null }) => {
    if (!debugMode) return null;

    // Uniform distribution: every 5%
    const markers = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100];

    return (
      <div className="debug-overlay">
        {markers.map(pos => (
          <div key={pos} className="debug-marker" style={{ left: `${pos}%` }}>
            <div className="debug-line"></div>
            <div className="debug-label">{pos}</div>
          </div>
        ))}
        {showTarget && targetPos !== null && guessPos !== null && (
          <div className="debug-zones" style={{ left: `${guessPos}%` }}>
            <div className="debug-zone bullseye" style={{ left: '-5%', width: '10%' }}>
              <div className="zone-label">4pt<br/>±5%</div>
            </div>
            <div className="debug-zone close-left" style={{ left: '-15%', width: '10%' }}>
              <div className="zone-label">3pt</div>
            </div>
            <div className="debug-zone close-right" style={{ left: '5%', width: '10%' }}>
              <div className="zone-label">3pt</div>
            </div>
            <div className="debug-zone near-left" style={{ left: '-30%', width: '15%' }}>
              <div className="zone-label">2pt</div>
            </div>
            <div className="debug-zone near-right" style={{ left: '15%', width: '15%' }}>
              <div className="zone-label">2pt</div>
            </div>
            <div className="debug-zone far-left" style={{ left: '-50%', width: '20%' }}>
              <div className="zone-label">1pt</div>
            </div>
            <div className="debug-zone far-right" style={{ left: '30%', width: '20%' }}>
              <div className="zone-label">1pt</div>
            </div>
          </div>
        )}
      </div>
    );
  };

  if (gamePhase === 'setup') {
    return (
      <div className="app">
        <h1>🌊 Resonance</h1>
        <p className="subtitle">Find the wavelength between minds</p>

        <div className="button-group">
          <button className="instructions-button" onClick={() => setShowInstructions(true)}>
            📖 Instructions / 游戏说明
          </button>
          <button className="instructions-button" onClick={() => setShowHistory(true)}>
            📜 History / 历史记录 {gameHistory.length > 0 && `(${gameHistory.length})`}
          </button>
        </div>

        <div className="setup-container">
          <h2>Teams</h2>
          {teams.map((team, index) => (
            <div key={index} className="team-setup">
              <input
                type="text"
                value={team.name}
                onChange={(e) => {
                  const newTeams = [...teams];
                  newTeams[index].name = e.target.value;
                  setTeams(newTeams);
                }}
                placeholder={`Team ${index + 1} name`}
              />
            </div>
          ))}

          <button className="start-button" onClick={startNewRound}>
            Start Game
          </button>
        </div>

        <div className="rules">
          <h3>How to Play:</h3>
          <ol>
            <li>One player becomes the "psychic" who sees the spectrum and target</li>
            <li>The psychic gives a one-word or short phrase clue</li>
            <li>The team discusses and guesses where on the spectrum the target is</li>
            <li>Opposing teams predict if the target is LEFT or RIGHT of the guess</li>
            <li>Points are awarded based on accuracy! Opposing teams can steal 1 point if they predict correctly (unless it's a bullseye)</li>
          </ol>
        </div>

        {/* Instructions Modal */}
        {showInstructions && (
          <div className="modal-overlay" onClick={() => setShowInstructions(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <button className="modal-close" onClick={() => setShowInstructions(false)}>×</button>

              <h2>How to Play / 游戏说明</h2>

              <div className="instructions-section">
                <h3>English</h3>
                <ol>
                  <li><strong>Psychic Phase:</strong> One player becomes the "psychic" who sees the spectrum endpoints and a hidden target position. The psychic gives a one-word or short phrase clue to help their team guess.</li>
                  <li><strong>Guessing Phase:</strong> The team discusses the clue and uses the slider to place their guess on the spectrum (without seeing where the target is).</li>
                  <li><strong>Steal Phase:</strong> Opposing teams predict whether the target is to the LEFT or RIGHT of the guess. This is their chance to steal a point!</li>
                  <li><strong>Reveal:</strong> The target is revealed and points are awarded:
                    <ul>
                      <li>Bullseye (≤5% off): 4 points</li>
                      <li>Close (≤15% off): 3 points</li>
                      <li>Near (≤30% off): 2 points</li>
                      <li>Far (≤50% off): 1 point</li>
                    </ul>
                  </li>
                  <li><strong>Stealing Points:</strong> If an opposing team correctly predicted the direction AND the active team didn't get a bullseye, they earn +1 point!</li>
                </ol>
              </div>

              <div className="instructions-section">
                <h3>中文</h3>
                <ol>
                  <li><strong>通灵阶段：</strong>一名玩家成为"通灵者"，可以看到光谱的两端和隐藏的目标位置。通灵者给出一个词或短语作为线索，帮助队友猜测。</li>
                  <li><strong>猜测阶段：</strong>队伍讨论线索，使用滑块在光谱上放置他们的猜测（看不到目标在哪里）。</li>
                  <li><strong>偷分阶段：</strong>对手队伍预测目标是在猜测的左边还是右边。这是他们偷分的机会！</li>
                  <li><strong>揭晓：</strong>目标被揭示，根据准确度给分：
                    <ul>
                      <li>正中靶心（≤5%误差）：4分</li>
                      <li>很接近（≤15%误差）：3分</li>
                      <li>接近（≤30%误差）：2分</li>
                      <li>较远（≤50%误差）：1分</li>
                    </ul>
                  </li>
                  <li><strong>偷分规则：</strong>如果对手队伍正确预测了方向，并且当前队伍没有正中靶心，对手可以获得+1分！</li>
                </ol>
              </div>

              <div className="instructions-section">
                <h3>Tips / 小贴士</h3>
                <p><strong>English:</strong> The best clues are things that sit at a specific point on the spectrum. Think about where your word would naturally fall between the two endpoints!</p>
                <p><strong>中文：</strong>最好的线索是那些在光谱上有特定位置的事物。想想你的词在两个端点之间会自然落在哪里！</p>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="app">
      {debugMode && (
        <div className="debug-banner">
          🐛 Debug Mode Active - Press 'D' to toggle
        </div>
      )}
      <div className="header">
        <h1>🌊 Resonance</h1>
        <div className="game-info">
          <span>Round {round}</span>
          <span className="divider">•</span>
          <span>{teams[currentTeam].name}'s Turn</span>
        </div>
        <div className="header-buttons">
          <button className="instructions-button-small" onClick={() => setShowInstructions(true)} title="Instructions">
            📖
          </button>
          <button className="instructions-button-small" onClick={() => setShowHistory(true)} title="History">
            📜
          </button>
          <button
            className={`instructions-button-small ${debugMode ? 'debug-active' : ''}`}
            onClick={() => setDebugMode(!debugMode)}
            title="Debug Mode (D)"
          >
            🐛
          </button>
        </div>
      </div>

      <div className="scoreboard-container">
        <div className="scoreboard">
          {teams.map((team, index) => (
            <div key={index} className={`team-score ${index === currentTeam ? 'active' : ''}`}>
              <span className="team-name">{team.name}</span>
              <span className="score">{team.score}</span>
            </div>
          ))}
        </div>
        <button
          className="reset-scores-button"
          onClick={() => {
            if (window.confirm('Reset all scores to 0? / 重置所有分数为0？')) {
              const resetTeams = teams.map(team => ({ ...team, score: 0 }));
              setTeams(resetTeams);
            }
          }}
          title="Reset Scores"
        >
          🔄 Reset Scores / 重置分数
        </button>
      </div>

      {gamePhase === 'clue' && (
        <div className="phase-container">
          <div className="psychic-view">
            <h2>🔮 Psychic Phase</h2>
            <p className="instruction">
              Psychic: Look at the spectrum below and give a clue!<br/>
              <strong>Everyone else: Look away!</strong>
            </p>

            <div className="spectrum-reveal">
              <div className="spectrum-container">
                <div className="spectrum-labels">
                  <span className="label-left">
                    {currentSpectrum.left}
                    <span className="label-zh"> {currentSpectrum.left_zh}</span>
                  </span>
                  <span className="label-right">
                    {currentSpectrum.right}
                    <span className="label-zh"> {currentSpectrum.right_zh}</span>
                  </span>
                </div>
                <div className="spectrum-bar">
                  <div
                    className="target-marker psychic"
                    style={{ left: `${targetPosition}%` }}
                  >
                    <div className="target-indicator">🎯</div>
                  </div>
                  <DebugOverlay showTarget={false} />
                </div>
              </div>
            </div>

            <div className="clue-input">
              <label>Your Clue:</label>
              <input
                type="text"
                value={clue}
                onChange={(e) => setClue(e.target.value)}
                placeholder="Enter a word or short phrase..."
                autoFocus
              />
              <button
                onClick={submitClue}
                disabled={!clue.trim()}
                className="submit-button"
              >
                Submit Clue
              </button>
            </div>
          </div>
        </div>
      )}

      {gamePhase === 'guess' && (
        <div className="phase-container">
          <h2>🤔 Guessing Phase</h2>
          <div className="clue-display">
            <span className="clue-label">Clue:</span>
            <span className="clue-text">"{clue}"</span>
          </div>

          <p className="instruction">
            Drag the slider below to move your guess on the spectrum
          </p>

          <div className="spectrum-container">
            <div className="spectrum-labels">
              <span className="label-left">
                {currentSpectrum.left}
                <span className="label-zh"> {currentSpectrum.left_zh}</span>
              </span>
              <span className="label-right">
                {currentSpectrum.right}
                <span className="label-zh"> {currentSpectrum.right_zh}</span>
              </span>
            </div>
            <div className="spectrum-bar">
              <div
                className="guess-marker"
                style={{ left: `${guessPosition}%` }}
              >
                <div className="guess-indicator">📍</div>
              </div>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={guessPosition}
              onChange={(e) => setGuessPosition(parseInt(e.target.value))}
              className="guess-slider"
            />
          </div>

          <button
            onClick={submitGuess}
            className="submit-button"
          >
            Lock In Guess
          </button>
        </div>
      )}

      {gamePhase === 'steal' && (
        <div className="phase-container">
          <h2>🎯 Steal Opportunity</h2>

          <div className="clue-display">
            <span className="clue-label">Clue was:</span>
            <span className="clue-text">"{clue}"</span>
          </div>

          <p className="instruction">
            <strong>Opposing teams:</strong> Is the target to the LEFT or RIGHT of the guess?<br/>
            (You cannot steal if {teams[currentTeam].name} gets a bullseye!)
          </p>

          <div className="spectrum-container">
            <div className="spectrum-labels">
              <span className="label-left">
                {currentSpectrum.left}
                <span className="label-zh"> {currentSpectrum.left_zh}</span>
              </span>
              <span className="label-right">
                {currentSpectrum.right}
                <span className="label-zh"> {currentSpectrum.right_zh}</span>
              </span>
            </div>
            <div className="spectrum-bar">
              <div
                className="guess-marker"
                style={{ left: `${guessPosition}%` }}
              >
                <div className="guess-indicator">📍</div>
                <div className="marker-label">{teams[currentTeam].name}'s Guess</div>
              </div>
            </div>
          </div>

          <div className="steal-predictions">
            {teams.map((team, index) => {
              if (index === currentTeam) return null;

              return (
                <div key={index} className="team-prediction">
                  <h3>{team.name}</h3>
                  <div className="prediction-buttons">
                    <button
                      className={`prediction-button ${stealPredictions[index] === 'left' ? 'selected' : ''}`}
                      onClick={() => setStealPredictions({...stealPredictions, [index]: 'left'})}
                    >
                      ← LEFT
                    </button>
                    <button
                      className={`prediction-button ${stealPredictions[index] === 'right' ? 'selected' : ''}`}
                      onClick={() => setStealPredictions({...stealPredictions, [index]: 'right'})}
                    >
                      RIGHT →
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            onClick={submitSteal}
            className="submit-button"
            disabled={teams.some((_, index) => index !== currentTeam && !stealPredictions[index])}
          >
            Reveal Results
          </button>
        </div>
      )}

      {gamePhase === 'reveal' && (
        <div className="phase-container">
          <h2>✨ Reveal</h2>

          <div className="clue-display">
            <span className="clue-label">Clue was:</span>
            <span className="clue-text">"{clue}"</span>
          </div>

          <div className="spectrum-container">
            <div className="spectrum-labels">
              <span className="label-left">
                {currentSpectrum.left}
                <span className="label-zh"> {currentSpectrum.left_zh}</span>
              </span>
              <span className="label-right">
                {currentSpectrum.right}
                <span className="label-zh"> {currentSpectrum.right_zh}</span>
              </span>
            </div>
            <div className="spectrum-bar">
              <div
                className="target-marker reveal"
                style={{ left: `${targetPosition}%` }}
              >
                <div className="target-indicator">🎯</div>
                <div className="marker-label">Target</div>
              </div>
              <div
                className="guess-marker reveal"
                style={{ left: `${guessPosition}%` }}
              >
                <div className="guess-indicator">📍</div>
                <div className="marker-label">Your Guess</div>
              </div>
              <DebugOverlay showTarget={true} targetPos={targetPosition} guessPos={guessPosition} />
            </div>
          </div>

          <div className="result">
            {(() => {
              const distance = Math.abs(guessPosition - targetPosition);
              let points = 0;
              let message = '';

              if (distance <= 5) {
                points = 4;
                message = '🎯 BULLSEYE!';
              } else if (distance <= 15) {
                points = 3;
                message = '🎊 So Close!';
              } else if (distance <= 30) {
                points = 2;
                message = '👍 Not Bad!';
              } else if (distance <= 50) {
                points = 1;
                message = '😅 Could Be Better';
              } else {
                message = '💭 Way Off';
              }

              return (
                <>
                  <div className="result-message">{message}</div>
                  <div className="points-earned">+{points} points for {teams[currentTeam].name}</div>
                  <div className="distance">Distance: {Math.round(distance)}%</div>
                </>
              );
            })()}
          </div>

          {/* Steal Results */}
          {Object.keys(stealPredictions).length > 0 && (
            <div className="steal-results">
              <h3>🎯 Steal Attempts</h3>
              {teams.map((team, index) => {
                if (index === currentTeam || !stealPredictions[index]) return null;

                const distance = Math.abs(guessPosition - targetPosition);
                const activeTeamPoints = distance <= 5 ? 4 : distance <= 15 ? 3 : distance <= 30 ? 2 : distance <= 50 ? 1 : 0;
                const prediction = stealPredictions[index];
                const targetIsLeft = targetPosition < guessPosition;
                const targetIsRight = targetPosition > guessPosition;
                const wasCorrect = (prediction === 'left' && targetIsLeft) || (prediction === 'right' && targetIsRight);
                const canSteal = activeTeamPoints < 4;
                const earnedPoint = wasCorrect && canSteal;

                return (
                  <div key={index} className={`steal-result-item ${earnedPoint ? 'steal-success' : 'steal-fail'}`}>
                    {team.name} predicted: <strong>{prediction.toUpperCase()}</strong>
                    {!canSteal && ' (Bullseye! No steal possible)'}
                    {canSteal && wasCorrect && ' ✓ +1 point!'}
                    {canSteal && !wasCorrect && ' ✗ Wrong direction'}
                  </div>
                );
              })}
            </div>
          )}

          <button
            onClick={nextRound}
            className="next-button"
          >
            Next Round →
          </button>
        </div>
      )}

      {/* Instructions Modal */}
      {showInstructions && (
        <div className="modal-overlay" onClick={() => setShowInstructions(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowInstructions(false)}>×</button>

            <h2>How to Play / 游戏说明</h2>

            <div className="instructions-section">
              <h3>English</h3>
              <ol>
                <li><strong>Psychic Phase:</strong> One player becomes the "psychic" who sees the spectrum endpoints and a hidden target position. The psychic gives a one-word or short phrase clue to help their team guess.</li>
                <li><strong>Guessing Phase:</strong> The team discusses the clue and uses the slider to place their guess on the spectrum (without seeing where the target is).</li>
                <li><strong>Steal Phase:</strong> Opposing teams predict whether the target is to the LEFT or RIGHT of the guess. This is their chance to steal a point!</li>
                <li><strong>Reveal:</strong> The target is revealed and points are awarded:
                  <ul>
                    <li>Bullseye (≤5% off): 4 points</li>
                    <li>Close (≤15% off): 3 points</li>
                    <li>Near (≤30% off): 2 points</li>
                    <li>Far (≤50% off): 1 point</li>
                  </ul>
                </li>
                <li><strong>Stealing Points:</strong> If an opposing team correctly predicted the direction AND the active team didn't get a bullseye, they earn +1 point!</li>
              </ol>
            </div>

            <div className="instructions-section">
              <h3>中文</h3>
              <ol>
                <li><strong>通灵阶段：</strong>一名玩家成为"通灵者"，可以看到光谱的两端和隐藏的目标位置。通灵者给出一个词或短语作为线索，帮助队友猜测。</li>
                <li><strong>猜测阶段：</strong>队伍讨论线索，使用滑块在光谱上放置他们的猜测（看不到目标在哪里）。</li>
                <li><strong>偷分阶段：</strong>对手队伍预测目标是在猜测的左边还是右边。这是他们偷分的机会！</li>
                <li><strong>揭晓：</strong>目标被揭示，根据准确度给分：
                  <ul>
                    <li>正中靶心（≤5%误差）：4分</li>
                    <li>很接近（≤15%误差）：3分</li>
                    <li>接近（≤30%误差）：2分</li>
                    <li>较远（≤50%误差）：1分</li>
                  </ul>
                </li>
                <li><strong>偷分规则：</strong>如果对手队伍正确预测了方向，并且当前队伍没有正中靶心，对手可以获得+1分！</li>
              </ol>
            </div>

            <div className="instructions-section">
              <h3>Tips / 小贴士</h3>
              <p><strong>English:</strong> The best clues are things that sit at a specific point on the spectrum. Think about where your word would naturally fall between the two endpoints!</p>
              <p><strong>中文：</strong>最好的线索是那些在光谱上有特定位置的事物。想想你的词在两个端点之间会自然落在哪里！</p>
            </div>
          </div>
        </div>
      )}

      {/* History Modal */}
      {showHistory && (
        <div className="modal-overlay" onClick={() => setShowHistory(false)}>
          <div className="modal-content history-modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowHistory(false)}>×</button>

            <h2>Game History / 游戏历史</h2>

            {gameHistory.length === 0 ? (
              <div className="empty-history">
                <p>No games played yet / 还没有玩过游戏</p>
                <p>Start playing to see your history here! / 开始游戏来查看历史记录！</p>
              </div>
            ) : (
              <div className="history-list">
                <div className="history-controls">
                  <button
                    className="clear-history-button"
                    onClick={() => {
                      if (window.confirm('Are you sure you want to clear all history? / 确定要清空所有历史记录吗？')) {
                        setGameHistory([]);
                        localStorage.removeItem('resonance-game-history');
                      }
                    }}
                  >
                    🗑️ Clear History / 清空历史
                  </button>
                </div>

                {[...gameHistory].reverse().map((entry, index) => (
                  <div key={index} className="history-entry">
                    <div className="history-header">
                      <span className="history-round">Round {entry.round}</span>
                      <span className="history-date">
                        {new Date(entry.timestamp).toLocaleString()}
                      </span>
                    </div>

                    <div className="history-spectrum">
                      <span className="spectrum-endpoint left">
                        {entry.spectrum.left} <span className="zh">{entry.spectrum.left_zh}</span>
                      </span>
                      <span className="spectrum-arrow">←→</span>
                      <span className="spectrum-endpoint right">
                        {entry.spectrum.right} <span className="zh">{entry.spectrum.right_zh}</span>
                      </span>
                    </div>

                    <div className="history-details">
                      <div className="history-row">
                        <span className="label">Team / 队伍:</span>
                        <span className="value">{entry.activeTeam}</span>
                      </div>
                      <div className="history-row">
                        <span className="label">Clue / 线索:</span>
                        <span className="value clue">"{entry.clue}"</span>
                      </div>
                      <div className="history-row">
                        <span className="label">Guess / 猜测:</span>
                        <span className="value">{entry.guessPosition}%</span>
                      </div>
                      <div className="history-row">
                        <span className="label">Target / 目标:</span>
                        <span className="value">{entry.targetPosition}%</span>
                      </div>
                      <div className="history-row">
                        <span className="label">Distance / 距离:</span>
                        <span className="value">{entry.distance}%</span>
                      </div>
                      <div className="history-row">
                        <span className="label">Points / 得分:</span>
                        <span className="value points">+{entry.pointsEarned}</span>
                      </div>
                    </div>

                    <div className="history-visual">
                      <div className="mini-spectrum-bar">
                        <div
                          className="mini-guess-marker"
                          style={{ left: `${entry.guessPosition}%` }}
                          title="Guess"
                        >
                          📍
                        </div>
                        <div
                          className="mini-target-marker"
                          style={{ left: `${entry.targetPosition}%` }}
                          title="Target"
                        >
                          🎯
                        </div>
                      </div>
                    </div>

                    {Object.keys(entry.stealResults || {}).length > 0 && (
                      <div className="history-steals">
                        <div className="steal-header">Steal Attempts / 偷分尝试:</div>
                        {Object.entries(entry.stealResults).map(([teamIndex, result]) => (
                          <div key={teamIndex} className={`steal-attempt ${result.correct ? 'success' : 'fail'}`}>
                            {result.prediction.toUpperCase()} - {result.correct ? '✓ +1' : '✗'}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
