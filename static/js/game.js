class MathMazeGame {
    constructor() {
        this.gameId = null;
        this.currentPosition = [0, 0];
        this.maze = [];
        this.steps = 0;
        this.optimalSteps = 0;
        this.currentQuestion = null;
        this.targetPosition = null;
        this.pendingMove = null;
        this.gameStartTime = null;
        this.timerInterval = null;
        this.isGameActive = false;
        this.selectedDifficulty = 'medium';
        this.soundEnabled = true;
        this.usedHint = false;
        this.hintUsedThisQuestion = false;
        this.audioContext = null;
        this.pathHistory = [[0, 0]];
        this.isAnimating = false;
        this.cellSize = 56;
        this.offset = 10;
        
        this.initElements();
        this.initEventListeners();
        this.initAudio();
        this.loadAchievementsAndRecords();
    }
    
    initElements() {
        this.startScreen = document.getElementById('start-screen');
        this.gameContainer = document.getElementById('game-container');
        this.resultPanel = document.getElementById('result-panel');
        this.mazeSvg = document.getElementById('maze-svg');
        this.questionModal = document.getElementById('question-modal');
        this.modalOverlay = document.getElementById('modal-overlay');
        this.questionType = document.getElementById('question-type');
        this.questionText = document.getElementById('question-text');
        this.answerInput = document.getElementById('answer-input');
        this.submitBtn = document.getElementById('submit-btn');
        this.hintBtn = document.getElementById('hint-btn');
        this.hintDisplay = document.getElementById('hint-display');
        this.hintText = document.getElementById('hint-text');
        this.stepsDisplay = document.getElementById('steps');
        this.optimalStepsDisplay = document.getElementById('optimal-steps');
        this.timerDisplay = document.getElementById('timer');
        this.restartBtn = document.getElementById('restart-btn');
        this.startBtn = document.getElementById('start-btn');
        this.playAgainBtn = document.getElementById('play-again-btn');
        this.historyHeader = document.getElementById('history-header');
        this.historyContent = document.getElementById('history-content');
        this.historyToggle = document.getElementById('history-toggle');
        this.historyList = document.getElementById('history-list');
        this.clearHistoryBtn = document.getElementById('clear-history-btn');
        this.difficultyBadge = document.getElementById('difficulty-badge');
        this.difficultyText = document.getElementById('difficulty-text');
        this.soundToggle = document.getElementById('sound-toggle');
        this.soundIcon = document.getElementById('sound-icon');
        
        this.difficultyOptions = document.querySelectorAll('.difficulty-option');
        
        this.finalScore = document.getElementById('final-score');
        this.finalTime = document.getElementById('final-time');
        this.finalSteps = document.getElementById('final-steps');
        this.efficiencyFill = document.getElementById('efficiency-fill');
        this.efficiencyValue = document.getElementById('efficiency-value');
        this.newAchievementsSection = document.getElementById('new-achievements');
        this.newAchievementsGrid = document.getElementById('new-achievements-grid');
        this.achievementsGrid = document.getElementById('achievements-grid');
        
        this.recordFastest = document.getElementById('record-fastest');
        this.recordMinSteps = document.getElementById('record-min-steps');
        this.recordTotal = document.getElementById('record-total');
    }
    
    initEventListeners() {
        this.difficultyOptions.forEach(option => {
            option.addEventListener('click', () => {
                this.difficultyOptions.forEach(o => o.classList.remove('active'));
                option.classList.add('active');
                this.selectedDifficulty = option.dataset.difficulty;
            });
        });
        
        this.startBtn.addEventListener('click', () => this.startGame());
        this.submitBtn.addEventListener('click', () => this.submitAnswer());
        this.answerInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.submitAnswer();
            }
        });
        
        this.hintBtn.addEventListener('click', () => this.showHint());
        this.soundToggle.addEventListener('click', () => this.toggleSound());
        
        this.restartBtn.addEventListener('click', () => this.restartGame());
        this.playAgainBtn.addEventListener('click', () => this.restartGame());
        this.historyHeader.addEventListener('click', () => this.toggleHistory());
        this.clearHistoryBtn.addEventListener('click', () => this.clearHistory());
        
        this.modalOverlay.addEventListener('click', (e) => {
            e.stopPropagation();
        });
    }
    
    initAudio() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.log('Web Audio API not supported');
        }
    }
    
    playSound(type) {
        if (!this.soundEnabled || !this.audioContext) return;
        
        try {
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);
            
            switch (type) {
                case 'correct':
                    oscillator.frequency.setValueAtTime(523.25, this.audioContext.currentTime);
                    oscillator.frequency.setValueAtTime(659.25, this.audioContext.currentTime + 0.1);
                    oscillator.frequency.setValueAtTime(783.99, this.audioContext.currentTime + 0.2);
                    gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
                    oscillator.start(this.audioContext.currentTime);
                    oscillator.stop(this.audioContext.currentTime + 0.3);
                    break;
                    
                case 'wrong':
                    oscillator.frequency.setValueAtTime(200, this.audioContext.currentTime);
                    oscillator.frequency.setValueAtTime(150, this.audioContext.currentTime + 0.1);
                    gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
                    oscillator.type = 'sawtooth';
                    oscillator.start(this.audioContext.currentTime);
                    oscillator.stop(this.audioContext.currentTime + 0.2);
                    break;
                    
                case 'success':
                    const notes = [523.25, 659.25, 783.99, 1046.50];
                    notes.forEach((freq, i) => {
                        const osc = this.audioContext.createOscillator();
                        const gain = this.audioContext.createGain();
                        osc.connect(gain);
                        gain.connect(this.audioContext.destination);
                        osc.frequency.setValueAtTime(freq, this.audioContext.currentTime + i * 0.15);
                        gain.gain.setValueAtTime(0.2, this.audioContext.currentTime + i * 0.15);
                        osc.start(this.audioContext.currentTime + i * 0.15);
                        osc.stop(this.audioContext.currentTime + i * 0.15 + 0.2);
                    });
                    break;
                    
                case 'click':
                    oscillator.frequency.setValueAtTime(800, this.audioContext.currentTime);
                    gainNode.gain.setValueAtTime(0.1, this.audioContext.currentTime);
                    oscillator.start(this.audioContext.currentTime);
                    oscillator.stop(this.audioContext.currentTime + 0.05);
                    break;
            }
        } catch (e) {
            console.log('Sound playback failed:', e);
        }
    }
    
    toggleSound() {
        this.soundEnabled = !this.soundEnabled;
        if (this.soundEnabled) {
            this.soundToggle.classList.remove('off');
            this.soundIcon.textContent = '🔊';
        } else {
            this.soundToggle.classList.add('off');
            this.soundIcon.textContent = '🔇';
        }
    }
    
    async loadAchievementsAndRecords() {
        try {
            const response = await fetch('/api/achievements');
            const data = await response.json();
            this.renderAchievements(data.achievements);
            this.renderRecords(data.records);
        } catch (error) {
            console.error('Failed to load achievements:', error);
        }
        
        await this.loadHistory();
    }
    
    renderAchievements(achievements) {
        this.achievementsGrid.innerHTML = '';
        
        achievements.forEach(ach => {
            const badge = document.createElement('div');
            badge.className = `achievement-badge ${ach.unlocked ? '' : 'locked'}`;
            badge.innerHTML = `
                <div class="achievement-icon">${ach.icon}</div>
                <div class="achievement-name">${ach.name}</div>
                <div class="achievement-desc">${ach.description}</div>
            `;
            this.achievementsGrid.appendChild(badge);
        });
    }
    
    renderRecords(records) {
        if (records.fastest_time && records.fastest_time < 999999) {
            this.recordFastest.textContent = this.formatTime(records.fastest_time);
        } else {
            this.recordFastest.textContent = '--:--';
        }
        
        if (records.min_steps && records.min_steps < 999999) {
            this.recordMinSteps.textContent = records.min_steps;
        } else {
            this.recordMinSteps.textContent = '--';
        }
        
        this.recordTotal.textContent = records.total_games;
    }
    
    async startGame() {
        try {
            this.playSound('click');
            
            const response = await fetch('/api/game/start', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    difficulty: this.selectedDifficulty
                })
            });
            
            const data = await response.json();
            
            this.gameId = data.game_id;
            this.maze = data.maze;
            this.currentPosition = data.current_position;
            this.optimalSteps = data.optimal_steps;
            this.steps = data.steps;
            this.gameStartTime = Date.now();
            this.isGameActive = true;
            this.usedHint = false;
            this.pathHistory = [[0, 0]];
            
            this.updateDisplay();
            this.updateDifficultyBadge();
            this.renderMaze();
            this.startTimer();
            
            this.startScreen.style.display = 'none';
            this.gameContainer.style.display = 'block';
            this.resultPanel.style.display = 'none';
            
            this.gameContainer.classList.add('fade-in');
        } catch (error) {
            console.error('Failed to start game:', error);
            alert('游戏启动失败，请刷新页面重试。');
        }
    }
    
    updateDifficultyBadge() {
        const difficultyNames = {
            'easy': '简单',
            'medium': '中等',
            'hard': '困难'
        };
        
        this.difficultyBadge.dataset.difficulty = this.selectedDifficulty;
        this.difficultyText.textContent = difficultyNames[this.selectedDifficulty];
    }
    
    renderMaze() {
        const size = 5;
        const cellSize = 56;
        const offset = 10;
        
        let svgContent = '';
        
        for (let row = 0; row < size; row++) {
            for (let col = 0; col < size; col++) {
                const x = offset + col * cellSize;
                const y = offset + row * cellSize;
                const cellType = this.maze[row][col];
                const isCurrentPos = row === this.currentPosition[0] && col === this.currentPosition[1];
                const isAdjacent = this.isAdjacent(row, col);
                
                let cellClass = 'maze-cell';
                if (cellType === '#') {
                    cellClass += ' wall';
                } else if (isAdjacent && !isCurrentPos) {
                    cellClass += ' adjacent';
                }
                
                let fillColor = '#f8f9fa';
                let strokeColor = '#dee2e6';
                let opacity = '1';
                
                if (cellType === '#') {
                    fillColor = '#667eea';
                    opacity = '0.8';
                } else if (cellType === 'S') {
                    fillColor = '#28a745';
                } else if (cellType === 'E') {
                    fillColor = '#ff6b6b';
                }
                
                svgContent += `
                    <g class="${cellClass}" data-row="${row}" data-col="${col}">
                        <rect class="cell-bg" x="${x}" y="${y}" width="${cellSize}" height="${cellSize}"
                              fill="${fillColor}" stroke="${strokeColor}" stroke-width="2" rx="8" ry="8" opacity="${opacity}"/>
                `;
                
                if (cellType === 'S') {
                    svgContent += `
                        <text x="${x + cellSize/2}" y="${y + cellSize/2 + 5}"
                              text-anchor="middle" fill="white" font-weight="bold" font-size="14">起</text>
                    `;
                } else if (cellType === 'E') {
                    svgContent += `
                        <text x="${x + cellSize/2}" y="${y + cellSize/2 + 5}"
                              text-anchor="middle" fill="white" font-weight="bold" font-size="14">终</text>
                    `;
                }
                
                svgContent += `</g>`;
            }
        }
        
        svgContent += `<g class="path-lines">`;
        if (this.pathHistory.length > 1) {
            for (let i = 1; i < this.pathHistory.length; i++) {
                const fromRow = this.pathHistory[i-1][0];
                const fromCol = this.pathHistory[i-1][1];
                const toRow = this.pathHistory[i][0];
                const toCol = this.pathHistory[i][1];
                
                const fromX = offset + fromCol * cellSize + cellSize / 2;
                const fromY = offset + fromRow * cellSize + cellSize / 2;
                const toX = offset + toCol * cellSize + cellSize / 2;
                const toY = offset + toRow * cellSize + cellSize / 2;
                
                svgContent += `
                    <line x1="${fromX}" y1="${fromY}" x2="${toX}" y2="${toY}"
                          stroke="rgba(102, 126, 234, 0.4)" stroke-width="4" stroke-linecap="round"
                          class="path-line"/>
                `;
            }
        }
        svgContent += `</g>`;
        
        const playerX = offset + this.currentPosition[1] * cellSize + cellSize / 2;
        const playerY = offset + this.currentPosition[0] * cellSize + cellSize / 2;
        
        svgContent += `
            <g class="player-group">
                <circle class="player-pulse" cx="${playerX}" cy="${playerY}" r="18" 
                        fill="rgba(118, 75, 162, 0.3)" stroke="none"/>
                <circle class="player" cx="${playerX}" cy="${playerY}" r="16" 
                        fill="#764ba2" stroke="white" stroke-width="3"/>
                <text x="${playerX}" y="${playerY + 5}" text-anchor="middle" fill="white" 
                      font-weight="bold" font-size="12">你</text>
            </g>
        `;
        
        this.mazeSvg.innerHTML = svgContent;
        
        this.bindCellEvents();
    }
    
    isAdjacent(row, col) {
        const currentRow = this.currentPosition[0];
        const currentCol = this.currentPosition[1];
        
        const rowDiff = Math.abs(row - currentRow);
        const colDiff = Math.abs(col - currentCol);
        
        return (rowDiff === 1 && colDiff === 0) || (rowDiff === 0 && colDiff === 1);
    }
    
    bindCellEvents() {
        const cells = this.mazeSvg.querySelectorAll('.maze-cell.adjacent');
        
        cells.forEach(cell => {
            cell.style.cursor = 'pointer';
            cell.addEventListener('click', (e) => {
                e.stopPropagation();
                const row = parseInt(cell.dataset.row);
                const col = parseInt(cell.dataset.col);
                this.onCellClick(row, col);
            });
            
            cell.addEventListener('touchstart', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const row = parseInt(cell.dataset.row);
                const col = parseInt(cell.dataset.col);
                this.onCellClick(row, col);
            }, { passive: false });
        });
    }
    
    async onCellClick(row, col) {
        if (!this.isGameActive) return;
        if (this.maze[row][col] === '#') return;
        
        this.playSound('click');
        this.targetPosition = [row, col];
        
        try {
            const response = await fetch(`/api/game/${this.gameId}/question`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    target_position: this.targetPosition
                })
            });
            
            const data = await response.json();
            
            if (data.question) {
                this.currentQuestion = data.question;
                this.hintUsedThisQuestion = false;
                this.showQuestionModal();
            }
        } catch (error) {
            console.error('Failed to get question:', error);
            alert('获取题目失败，请重试。');
        }
    }
    
    showQuestionModal() {
        if (!this.currentQuestion) return;
        
        this.questionType.textContent = this.currentQuestion.type;
        this.questionText.textContent = this.currentQuestion.question;
        this.answerInput.value = '';
        this.hintDisplay.style.display = 'none';
        this.hintBtn.classList.remove('used');
        
        this.questionModal.style.display = 'flex';
        
        setTimeout(() => {
            this.answerInput.focus();
        }, 100);
    }
    
    hideQuestionModal() {
        this.questionModal.style.display = 'none';
    }
    
    showHint() {
        if (this.hintUsedThisQuestion || !this.currentQuestion) return;
        
        this.hintUsedThisQuestion = true;
        this.usedHint = true;
        this.hintBtn.classList.add('used');
        
        this.hintText.textContent = this.currentQuestion.hint || '仔细思考一下！';
        this.hintDisplay.style.display = 'flex';
    }
    
    async submitAnswer() {
        if (!this.isGameActive || !this.currentQuestion) return;
        
        const userAnswer = this.answerInput.value.trim();
        
        if (!userAnswer) {
            this.answerInput.focus();
            return;
        }
        
        try {
            const response = await fetch(`/api/game/${this.gameId}/answer`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    answer: userAnswer,
                    correct_answer: this.currentQuestion.correct_answer,
                    question: this.currentQuestion.question,
                    target_position: this.targetPosition
                })
            });
            
            const data = await response.json();
            
            if (data.correct) {
                this.playSound('correct');
                this.hideQuestionModal();
                
                const newPosition = data.current_position;
                this.steps = data.steps;
                this.pathHistory.push([...newPosition]);
                
                this.updateDisplay();
                
                const fromPosition = [...this.currentPosition];
                this.currentPosition = newPosition;
                
                await this.animatePlayerMove(fromPosition, newPosition);
                
                if (data.finished) {
                    await this.finishGame();
                }
            } else {
                this.playSound('wrong');
                this.showWrongAnswer();
                
                const newQuestionResponse = await fetch(`/api/game/${this.gameId}/question`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        target_position: this.targetPosition
                    })
                });
                
                const newQuestionData = await newQuestionResponse.json();
                if (newQuestionData.question) {
                    this.currentQuestion = newQuestionData.question;
                    this.hintUsedThisQuestion = false;
                    this.questionType.textContent = this.currentQuestion.type;
                    this.questionText.textContent = this.currentQuestion.question;
                    this.answerInput.value = '';
                    this.hintDisplay.style.display = 'none';
                    this.hintBtn.classList.remove('used');
                }
            }
        } catch (error) {
            console.error('Failed to submit answer:', error);
            alert('提交答案失败，请重试。');
        }
    }
    
    showWrongAnswer() {
        this.answerInput.classList.add('shake');
        this.modalOverlay.style.backgroundColor = 'rgba(255, 0, 0, 0.2)';
        
        setTimeout(() => {
            this.answerInput.classList.remove('shake');
            this.modalOverlay.style.backgroundColor = 'rgba(0, 0, 0, 0.5)';
        }, 500);
        
        const currentCell = this.mazeSvg.querySelector(
            `.maze-cell[data-row="${this.currentPosition[0]}"][data-col="${this.currentPosition[1]}"]`
        );
        if (currentCell) {
            currentCell.classList.add('cell-shake');
            setTimeout(() => {
                currentCell.classList.remove('cell-shake');
            }, 400);
        }
    }
    
    getCellCenter(row, col) {
        return {
            x: this.offset + col * this.cellSize + this.cellSize / 2,
            y: this.offset + row * this.cellSize + this.cellSize / 2
        };
    }
    
    animatePlayerMove(fromPosition, toPosition) {
        return new Promise((resolve) => {
            if (!fromPosition || !toPosition) {
                this.renderMaze();
                resolve();
                return;
            }
            
            const from = this.getCellCenter(fromPosition[0], fromPosition[1]);
            const to = this.getCellCenter(toPosition[0], toPosition[1]);
            
            const pathLinesGroup = this.mazeSvg.querySelector('.path-lines');
            const player = this.mazeSvg.querySelector('.player');
            const playerPulse = this.mazeSvg.querySelector('.player-pulse');
            const playerText = this.mazeSvg.querySelector('.player-group text');
            
            if (this.pathHistory.length > 1 && pathLinesGroup) {
                const pathIndex = this.pathHistory.length - 2;
                const pathFrom = this.pathHistory[pathIndex];
                const pathTo = this.pathHistory[pathIndex + 1];
                const pathFromCenter = this.getCellCenter(pathFrom[0], pathFrom[1]);
                const pathToCenter = this.getCellCenter(pathTo[0], pathTo[1]);
                
                const newPathLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
                newPathLine.setAttribute('x1', pathFromCenter.x);
                newPathLine.setAttribute('y1', pathFromCenter.y);
                newPathLine.setAttribute('x2', pathToCenter.x);
                newPathLine.setAttribute('y2', pathToCenter.y);
                newPathLine.setAttribute('stroke', 'rgba(102, 126, 234, 0.5)');
                newPathLine.setAttribute('stroke-width', '5');
                newPathLine.setAttribute('stroke-linecap', 'round');
                
                const pathLength = Math.sqrt(
                    Math.pow(pathToCenter.x - pathFromCenter.x, 2) + 
                    Math.pow(pathToCenter.y - pathFromCenter.y, 2)
                );
                
                newPathLine.style.strokeDasharray = pathLength;
                newPathLine.style.strokeDashoffset = pathLength;
                
                pathLinesGroup.appendChild(newPathLine);
                
                requestAnimationFrame(() => {
                    newPathLine.style.transition = 'stroke-dashoffset 0.35s ease-out';
                    requestAnimationFrame(() => {
                        newPathLine.style.strokeDashoffset = '0';
                    });
                });
            }
            
            if (player && playerPulse && playerText) {
                const startX = parseFloat(player.getAttribute('cx')) || from.x;
                const startY = parseFloat(player.getAttribute('cy')) || from.y;
                
                player.style.transition = 'none';
                playerPulse.style.transition = 'none';
                playerText.style.transition = 'none';
                
                player.setAttribute('cx', startX);
                player.setAttribute('cy', startY);
                playerPulse.setAttribute('cx', startX);
                playerPulse.setAttribute('cy', startY);
                playerText.setAttribute('x', startX);
                playerText.setAttribute('y', startY + 5);
                
                requestAnimationFrame(() => {
                    requestAnimationFrame(() => {
                        player.style.transition = 'cx 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94), cy 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94)';
                        playerPulse.style.transition = 'cx 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94), cy 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94)';
                        playerText.style.transition = 'x 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94), y 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94)';
                        
                        player.setAttribute('cx', to.x);
                        player.setAttribute('cy', to.y);
                        playerPulse.setAttribute('cx', to.x);
                        playerPulse.setAttribute('cy', to.y);
                        playerText.setAttribute('x', to.x);
                        playerText.setAttribute('y', to.y + 5);
                    });
                });
                
                setTimeout(() => {
                    player.style.transition = '';
                    playerPulse.style.transition = '';
                    playerText.style.transition = '';
                    this.renderMaze();
                    resolve();
                }, 500);
            } else {
                this.renderMaze();
                resolve();
            }
        });
    }
    
    async finishGame() {
        this.isGameActive = false;
        this.stopTimer();
        this.playSound('success');
        
        const elapsedSeconds = Math.floor((Date.now() - this.gameStartTime) / 1000);
        
        const completeResponse = await fetch(`/api/game/${this.gameId}/complete`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                time_seconds: elapsedSeconds,
                used_hint: this.usedHint
            })
        });
        
        const completeData = await completeResponse.json();
        
        this.showCelebration();
        
        setTimeout(() => {
            this.showResults(completeData.score, elapsedSeconds, completeData.new_achievements || []);
            this.loadAchievementsAndRecords();
        }, 1000);
    }
    
    showResults(score, elapsedSeconds, newAchievements) {
        this.gameContainer.style.display = 'none';
        this.resultPanel.style.display = 'block';
        this.resultPanel.classList.add('fade-in');
        
        this.finalScore.textContent = `${score}分`;
        this.finalTime.textContent = this.formatTime(elapsedSeconds);
        this.finalSteps.textContent = this.steps;
        
        const efficiency = this.optimalSteps > 0 
            ? Math.round((this.optimalSteps / this.steps) * 100) 
            : 100;
        
        this.efficiencyValue.textContent = `${efficiency}%`;
        
        setTimeout(() => {
            this.efficiencyFill.style.width = `${Math.min(efficiency, 100)}%`;
        }, 100);
        
        if (newAchievements && newAchievements.length > 0) {
            this.newAchievementsSection.style.display = 'block';
            this.newAchievementsGrid.innerHTML = '';
            
            newAchievements.forEach((ach, index) => {
                const badge = document.createElement('div');
                badge.className = 'achievement-badge achievement-unlock';
                badge.style.animationDelay = `${index * 0.2}s`;
                badge.innerHTML = `
                    <div class="achievement-icon">${ach.icon}</div>
                    <div class="achievement-name">${ach.name}</div>
                    <div class="achievement-desc">${ach.description}</div>
                `;
                this.newAchievementsGrid.appendChild(badge);
            });
        } else {
            this.newAchievementsSection.style.display = 'none';
        }
    }
    
    showCelebration() {
        const container = document.getElementById('particles-container');
        container.innerHTML = '';
        
        const colors = ['#667eea', '#764ba2', '#f093fb', '#f5576c', '#ff9a56', '#28a745', '#ffd93d'];
        
        const mazeRect = this.mazeSvg.getBoundingClientRect();
        const centerX = mazeRect.left + mazeRect.width / 2;
        const centerY = mazeRect.top + mazeRect.height / 2;
        
        for (let i = 0; i < 80; i++) {
            const particle = document.createElement('div');
            particle.className = 'particle';
            
            const angle = (Math.PI * 2 * i) / 80;
            const distance = 80 + Math.random() * 250;
            const tx = Math.cos(angle) * distance;
            const ty = Math.sin(angle) * distance;
            
            const size = 5 + Math.random() * 12;
            
            particle.style.cssText = `
                left: ${centerX}px;
                top: ${centerY}px;
                width: ${size}px;
                height: ${size}px;
                background-color: ${colors[Math.floor(Math.random() * colors.length)]};
                --tx: ${tx}px;
                --ty: ${ty}px;
                animation-duration: ${0.8 + Math.random() * 0.5}s;
            `;
            
            container.appendChild(particle);
        }
        
        setTimeout(() => {
            container.innerHTML = '';
        }, 2000);
    }
    
    async restartGame() {
        if (!this.gameId) {
            this.startScreen.style.display = 'flex';
            this.gameContainer.style.display = 'none';
            this.resultPanel.style.display = 'none';
            return;
        }
        
        try {
            this.efficiencyFill.style.width = '0%';
            
            this.startScreen.style.display = 'flex';
            this.gameContainer.style.display = 'none';
            this.resultPanel.style.display = 'none';
            
        } catch (error) {
            console.error('Failed to restart game:', error);
            alert('重新开始游戏失败，请刷新页面重试。');
        }
    }
    
    updateDisplay() {
        this.stepsDisplay.textContent = this.steps;
        this.optimalStepsDisplay.textContent = this.optimalSteps;
    }
    
    startTimer() {
        this.stopTimer();
        this.timerInterval = setInterval(() => {
            const elapsedSeconds = Math.floor((Date.now() - this.gameStartTime) / 1000);
            this.timerDisplay.textContent = this.formatTime(elapsedSeconds);
        }, 1000);
    }
    
    stopTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    }
    
    formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    
    toggleHistory() {
        const isExpanded = this.historyContent.style.display !== 'none';
        
        if (isExpanded) {
            this.historyContent.style.display = 'none';
            this.historyToggle.classList.remove('expanded');
        } else {
            this.historyContent.style.display = 'block';
            this.historyToggle.classList.add('expanded');
        }
    }
    
    async loadHistory() {
        try {
            const response = await fetch('/api/history');
            const history = await response.json();
            
            this.renderHistory(history);
        } catch (error) {
            console.error('Failed to load history:', error);
        }
    }
    
    renderHistory(history) {
        if (history.length === 0) {
            this.historyList.innerHTML = '<p class="empty-history">暂无游戏记录</p>';
            return;
        }
        
        this.historyList.innerHTML = '';
        
        const difficultyNames = {
            'easy': '简单',
            'medium': '中等',
            'hard': '困难'
        };
        
        history.forEach(item => {
            const historyItem = document.createElement('div');
            historyItem.className = 'history-item';
            
            const efficiency = item.optimal_steps > 0 
                ? Math.round((item.optimal_steps / item.steps) * 100) 
                : 100;
            
            historyItem.innerHTML = `
                <div class="history-item-info">
                    <div class="history-item-score">${item.score}分 (${difficultyNames[item.difficulty] || '中等'})</div>
                    <div class="history-item-details">
                        步数：${item.steps} / 最优：${item.optimal_steps} (${efficiency}%) | 
                        用时：${this.formatTime(item.time_seconds)}
                        ${item.wrong_answers > 0 ? ` | 错误：${item.wrong_answers}次` : ''}
                    </div>
                </div>
                <div class="history-item-date">
                    ${this.formatDate(item.completed_at)}
                </div>
            `;
            
            this.historyList.appendChild(historyItem);
        });
    }
    
    formatDate(dateString) {
        if (!dateString) return '';
        
        let date;
        if (typeof dateString === 'string') {
            let parseString = dateString;
            if (parseString.indexOf('T') === -1 && parseString.indexOf('Z') === -1) {
                parseString = parseString.replace(' ', 'T') + 'Z';
            }
            
            date = new Date(parseString);
            
            if (isNaN(date.getTime())) {
                date = new Date(dateString);
            }
        } else {
            date = new Date(dateString);
        }
        
        return date.toLocaleString('zh-CN', {
            timeZone: 'Asia/Shanghai',
            month: 'numeric',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: false
        });
    }
    
    async clearHistory() {
        if (!confirm('确定要清空所有游戏记录吗？此操作不可撤销。')) {
            return;
        }
        
        try {
            await fetch('/api/history', {
                method: 'DELETE'
            });
            
            await this.loadAchievementsAndRecords();
        } catch (error) {
            console.error('Failed to clear history:', error);
            alert('清空记录失败，请重试。');
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.game = new MathMazeGame();
});
