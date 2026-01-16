// 游戏状态
const gameState = {
    mode: null, // 'add-sub', 'mul-div', 'mixed'
    numberRange: 20,
    timeLimit: 2, // 分钟
    questionCount: 10, // 题目数量
    currentAnswer: '',
    hitCount: 0,
    missCount: 0,
    timeLeft: 120, // 秒
    timer: null,
    questionInterval: null,
    fallingQuestions: [],
    gameActive: false,
    totalQuestions: 0, // 已生成的题目总数
    wrongQuestions: [], // 错题列表
    unansweredQuestions: [] // 未答题列表
};

// DOM 元素
const gameModeScreen = document.getElementById('gameModeScreen');
const settingsScreen = document.getElementById('settingsScreen');
const gameScreen = document.getElementById('gameScreen');
const gameOverScreen = document.getElementById('gameOverScreen');

// 音效（使用 Web Audio API 生成简单音效）
let audioContext = null;

function initAudio() {
    if (!audioContext) {
        try {
            audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.log('音频初始化失败:', e);
        }
    }
    // 如果音频上下文被暂停，恢复它
    if (audioContext && audioContext.state === 'suspended') {
        audioContext.resume();
    }
}

function playSound(frequency, duration, type = 'sine') {
    if (!audioContext) {
        initAudio();
    }
    
    try {
        if (!audioContext) return;
        
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = frequency;
        oscillator.type = type;
        
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + duration);
    } catch (e) {
        console.log('音效播放失败:', e);
    }
}

// 播放射击音效
function playShootSound() {
    playSound(800, 0.1, 'square');
}

// 播放击中音效
function playHitSound() {
    playSound(600, 0.2, 'sine');
    setTimeout(() => playSound(800, 0.2, 'sine'), 50);
}

// 播放错误音效
function playMissSound() {
    playSound(200, 0.3, 'sawtooth');
}

// 播放背景音乐（可选）
function playBackgroundMusic() {
    // 简单的背景音效循环
    setInterval(() => {
        if (gameState.gameActive) {
            playSound(440, 0.05, 'sine');
        }
    }, 2000);
}

// 初始化
function init() {
    // 初始化音频（在用户第一次交互时）
    initAudio();
    
    // 游戏模式选择
    document.querySelectorAll('.mode-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            initAudio(); // 确保音频已初始化
            gameState.mode = e.target.dataset.mode;
            switchScreen(gameModeScreen, settingsScreen);
        });
    });

    // 开始游戏按钮
    document.getElementById('startGameBtn').addEventListener('click', () => {
        initAudio(); // 确保音频已初始化
        startGame();
    });

    // 返回菜单按钮
    document.getElementById('backToMenuBtn').addEventListener('click', () => {
        stopGame();
        switchScreen(gameScreen, gameModeScreen);
    });

    document.getElementById('backToMenuBtn2').addEventListener('click', () => {
        switchScreen(gameOverScreen, gameModeScreen);
    });

    // 再玩一次按钮
    document.getElementById('playAgainBtn').addEventListener('click', () => {
        switchScreen(gameOverScreen, settingsScreen);
    });
}

// 切换屏幕
function switchScreen(from, to) {
    from.classList.remove('active');
    to.classList.add('active');
}

// 生成算术题
function generateQuestion() {
    let question, answer, num1, num2, operator;
    
    const range = gameState.numberRange;
    
    if (gameState.mode === 'add-sub') {
        // 加减法
        if (Math.random() > 0.5) {
            // 加法
            num1 = Math.floor(Math.random() * range) + 1;
            num2 = Math.floor(Math.random() * (range - num1)) + 1;
            answer = num1 + num2;
            operator = '+';
        } else {
            // 减法
            num1 = Math.floor(Math.random() * range) + 1;
            num2 = Math.floor(Math.random() * num1) + 1;
            answer = num1 - num2;
            operator = '-';
        }
    } else if (gameState.mode === 'mul-div') {
        // 乘除法
        if (Math.random() > 0.5) {
            // 乘法
            num1 = Math.floor(Math.random() * Math.min(10, range / 2)) + 1;
            num2 = Math.floor(Math.random() * Math.min(10, range / num1)) + 1;
            answer = num1 * num2;
            operator = '×';
        } else {
            // 除法
            num2 = Math.floor(Math.random() * Math.min(10, range / 2)) + 1;
            answer = Math.floor(Math.random() * Math.min(10, range / num2)) + 1;
            num1 = num2 * answer;
            operator = '÷';
        }
    } else {
        // 混合模式
        const ops = ['+', '-', '×', '÷'];
        operator = ops[Math.floor(Math.random() * ops.length)];
        
        if (operator === '+') {
            num1 = Math.floor(Math.random() * range) + 1;
            num2 = Math.floor(Math.random() * (range - num1)) + 1;
            answer = num1 + num2;
        } else if (operator === '-') {
            num1 = Math.floor(Math.random() * range) + 1;
            num2 = Math.floor(Math.random() * num1) + 1;
            answer = num1 - num2;
        } else if (operator === '×') {
            num1 = Math.floor(Math.random() * Math.min(10, range / 2)) + 1;
            num2 = Math.floor(Math.random() * Math.min(10, range / num1)) + 1;
            answer = num1 * num2;
        } else {
            num2 = Math.floor(Math.random() * Math.min(10, range / 2)) + 1;
            answer = Math.floor(Math.random() * Math.min(10, range / num2)) + 1;
            num1 = num2 * answer;
        }
    }
    
    question = `${num1} ${operator} ${num2} = ?`;
    gameState.currentQuestion = question;
    gameState.correctAnswer = answer;
    
    return { question, answer };
}

// 创建飘落的计算题
function createFallingQuestion() {
    // 检查是否已达到题目数量限制
    if (gameState.totalQuestions >= gameState.questionCount) {
        return null;
    }
    
    const { question, answer } = generateQuestion();
    gameState.totalQuestions++;
    
    const fallingQuestion = document.createElement('div');
    fallingQuestion.className = 'falling-question';
    fallingQuestion.textContent = question;
    fallingQuestion.dataset.answer = answer;
    fallingQuestion.dataset.question = question;
    
    const container = document.getElementById('fallingQuestions');
    const gameArea = document.querySelector('.game-area');
    const questionPanel = document.querySelector('.question-panel');
    
    // 确保计算题不超出游戏框边界
    const questionWidth = 250; // 估算题目宽度
    const padding = 20;
    const maxLeft = Math.max(0, gameArea.offsetWidth - questionWidth - padding);
    const minLeft = padding;
    const left = Math.max(minLeft, Math.min(maxLeft, Math.random() * Math.max(0, gameArea.offsetWidth - questionWidth - padding * 2) + padding));
    
    fallingQuestion.style.left = left + 'px';
    fallingQuestion.style.top = '-80px';
    
    container.appendChild(fallingQuestion);
    
    // 计算题飘落动画（速度较慢）
    const speed = 0.5 + Math.random() * 0.5; // 较慢的速度
    const moveInterval = setInterval(() => {
        if (!gameState.gameActive) {
            clearInterval(moveInterval);
            return;
        }
        
        const currentTop = parseFloat(fallingQuestion.style.top) || -80;
        fallingQuestion.style.top = (currentTop + speed) + 'px';
        
        // 如果计算题落到底部（未答对），算作未打中
        if (currentTop > questionPanel.offsetTop - 50) {
            clearInterval(moveInterval);
            
            // 如果还没有被击中，算作未打中
            if (!fallingQuestion.classList.contains('hit')) {
                gameState.missCount++;
                document.getElementById('missCount').textContent = gameState.missCount;
                // 记录未答题
                gameState.unansweredQuestions.push({
                    question: fallingQuestion.dataset.question,
                    answer: fallingQuestion.dataset.answer
                });
                playMissSound();
            }
            
            fallingQuestion.remove();
            const index = gameState.fallingQuestions.indexOf(fallingQuestion);
            if (index > -1) {
                gameState.fallingQuestions.splice(index, 1);
            }
            
            // 检查是否所有题目都已完成
            checkGameComplete();
        }
    }, 16);
    
    gameState.fallingQuestions.push(fallingQuestion);
    
    return fallingQuestion;
}


// 处理答案提交
function handleAnswerSubmit() {
    if (!gameState.gameActive || !gameState.currentAnswer) return;
    
    const userAnswer = parseInt(gameState.currentAnswer);
    
    // 查找匹配的计算题
    const fallingQuestions = document.querySelectorAll('.falling-question:not(.hit)');
    let found = false;
    
    for (let question of fallingQuestions) {
        const correctAnswer = parseInt(question.dataset.answer);
        
        if (userAnswer === correctAnswer) {
            // 答对了，击中计算题
            found = true;
            question.classList.add('hit');
            gameState.hitCount++;
            document.getElementById('hitCount').textContent = gameState.hitCount;
            playHitSound();
            
            // 创建子弹效果
            const rect = question.getBoundingClientRect();
            const gameAreaRect = document.querySelector('.game-area').getBoundingClientRect();
            const questionPanel = document.querySelector('.question-panel');
            
            const targetX = rect.left - gameAreaRect.left + rect.width / 2;
            const targetY = rect.top - gameAreaRect.top + rect.height / 2;
            const startX = gameAreaRect.width / 2;
            const startY = questionPanel.offsetTop;
            
            createBullet(startX, startY, targetX, targetY);
            
            // 移除计算题
            setTimeout(() => {
                question.remove();
                const index = gameState.fallingQuestions.indexOf(question);
                if (index > -1) {
                    gameState.fallingQuestions.splice(index, 1);
                }
            }, 500);
            
            break;
        }
    }
    
    if (!found) {
        // 答错了，没有匹配的计算题
        playMissSound();
        // 答案输入框闪烁提示错误
        const answerInput = document.getElementById('answerInput');
        answerInput.style.background = '#ff4757';
        setTimeout(() => {
            answerInput.style.background = 'rgba(255, 255, 255, 0.95)';
        }, 300);
        
        // 查找是否有对应的题目（用户答错了）
        // 如果当前有飘落的题目，用户输入了错误答案，记录为错题
        const fallingQuestions = document.querySelectorAll('.falling-question:not(.hit)');
        if (fallingQuestions.length > 0) {
            // 记录错题（用户输入了错误答案，但题目还在）
            // 选择最接近底部的题目作为用户可能想答的题目
            let closestQuestion = null;
            let maxTop = -1;
            fallingQuestions.forEach(q => {
                const top = parseFloat(q.style.top) || 0;
                if (top > maxTop) {
                    maxTop = top;
                    closestQuestion = q;
                }
            });
            
            if (closestQuestion) {
                // 检查是否已经记录过这道题
                const questionText = closestQuestion.dataset.question;
                const alreadyRecorded = gameState.wrongQuestions.some(wq => wq.question === questionText);
                
                if (!alreadyRecorded) {
                    gameState.wrongQuestions.push({
                        question: questionText,
                        correctAnswer: closestQuestion.dataset.answer,
                        userAnswer: userAnswer
                    });
                }
            }
        }
    }
    
    // 清空答案
    gameState.currentAnswer = '';
    document.getElementById('answerInput').value = '';
    
    // 检查是否所有题目都已完成
    checkGameComplete();
}

// 检查游戏是否完成
function checkGameComplete() {
    // 检查是否所有题目都已生成且处理完成
    const remainingQuestions = document.querySelectorAll('.falling-question:not(.hit)').length;
    
    if (gameState.totalQuestions >= gameState.questionCount && remainingQuestions === 0) {
        // 所有题目都已完成
        setTimeout(() => {
            endGame();
        }, 500);
    }
}

// 创建子弹（从底部射向目标）
function createBullet(startX, startY, targetX, targetY) {
    const bullet = document.createElement('div');
    bullet.className = 'bullet';
    
    const bulletsContainer = document.getElementById('bullets');
    
    bullet.style.left = startX + 'px';
    bullet.style.top = startY + 'px';
    
    bulletsContainer.appendChild(bullet);
    
    const dx = targetX - startX;
    const dy = targetY - startY;
    const duration = 500;
    
    const startTime = Date.now();
    const animate = () => {
        if (!gameState.gameActive) {
            bullet.remove();
            return;
        }
        
        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / duration, 1);
        
        const currentX = startX + dx * progress;
        const currentY = startY + dy * progress;
        
        bullet.style.left = currentX + 'px';
        bullet.style.top = currentY + 'px';
        
        if (progress < 1) {
            requestAnimationFrame(animate);
        } else {
            bullet.remove();
        }
    };
    
    requestAnimationFrame(animate);
    playShootSound();
}

// 绑定数字键盘事件（只绑定一次）
let keyboardBound = false;

function bindNumberKeyboard() {
    if (keyboardBound) return;
    keyboardBound = true;
    
    // 数字键
    document.querySelectorAll('.key-btn[data-key]').forEach(btn => {
        btn.addEventListener('click', (e) => {
            if (!gameState.gameActive) return;
            const key = e.target.dataset.key;
            gameState.currentAnswer += key;
            document.getElementById('answerInput').value = gameState.currentAnswer;
        });
    });
    
    // 删除键
    document.getElementById('deleteBtn').addEventListener('click', () => {
        if (!gameState.gameActive) return;
        gameState.currentAnswer = gameState.currentAnswer.slice(0, -1);
        document.getElementById('answerInput').value = gameState.currentAnswer;
    });
    
    // 确定键
    document.getElementById('submitBtn').addEventListener('click', () => {
        if (!gameState.gameActive) return;
        handleAnswerSubmit();
    });
    
    // 支持键盘输入（全局事件，只绑定一次）
    if (!window.keyboardHandlerBound) {
        window.keyboardHandlerBound = true;
        document.addEventListener('keydown', (e) => {
            if (!gameState.gameActive) return;
            
            if (e.key >= '0' && e.key <= '9') {
                gameState.currentAnswer += e.key;
                document.getElementById('answerInput').value = gameState.currentAnswer;
            } else if (e.key === 'Backspace') {
                gameState.currentAnswer = gameState.currentAnswer.slice(0, -1);
                document.getElementById('answerInput').value = gameState.currentAnswer;
            } else if (e.key === 'Enter') {
                handleAnswerSubmit();
            }
        });
    }
}

// 格式化时间显示（分钟:秒）
function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
}

// 开始游戏
function startGame() {
    // 获取设置
    gameState.numberRange = parseInt(document.getElementById('numberRange').value) || 20;
    gameState.timeLimit = parseFloat(document.getElementById('timeLimit').value) || 2;
    gameState.questionCount = parseInt(document.getElementById('questionCount').value) || 10;
    gameState.timeLeft = Math.floor(gameState.timeLimit * 60); // 转换为秒
    gameState.hitCount = 0;
    gameState.missCount = 0;
    gameState.currentAnswer = '';
    gameState.totalQuestions = 0;
    gameState.wrongQuestions = [];
    gameState.unansweredQuestions = [];
    gameState.gameActive = true;
    
    // 重置统计
    document.getElementById('hitCount').textContent = '0';
    document.getElementById('missCount').textContent = '0';
    document.getElementById('timer').textContent = formatTime(gameState.timeLeft);
    
    // 清空计算题和子弹
    document.getElementById('fallingQuestions').innerHTML = '';
    document.getElementById('bullets').innerHTML = '';
    document.getElementById('answerInput').value = '';
    gameState.fallingQuestions = [];
    
    // 切换到游戏界面
    switchScreen(settingsScreen, gameScreen);
    
    // 绑定数字键盘
    bindNumberKeyboard();
    
    // 开始计时器
    gameState.timer = setInterval(() => {
        gameState.timeLeft--;
        document.getElementById('timer').textContent = formatTime(gameState.timeLeft);
        
        if (gameState.timeLeft <= 0) {
            endGame();
        }
    }, 1000);
    
    // 开始生成飘落的计算题
    gameState.questionInterval = setInterval(() => {
        if (gameState.gameActive && gameState.totalQuestions < gameState.questionCount) {
            createFallingQuestion();
        } else {
            clearInterval(gameState.questionInterval);
        }
    }, 3000 + Math.random() * 2000); // 每3-5秒生成一道题
    
    // 立即创建第一道题
    setTimeout(() => createFallingQuestion(), 1000);
}

// 结束游戏
function endGame() {
    gameState.gameActive = false;
    
    if (gameState.timer) {
        clearInterval(gameState.timer);
    }
    
    if (gameState.questionInterval) {
        clearInterval(gameState.questionInterval);
    }
    
    // 清理所有计算题和子弹
    document.getElementById('fallingQuestions').innerHTML = '';
    document.getElementById('bullets').innerHTML = '';
    gameState.fallingQuestions = [];
    
    // 计算最终统计
    const total = gameState.hitCount + gameState.missCount;
    const accuracy = total > 0 ? Math.round((gameState.hitCount / total) * 100) : 0;
    const wrongCount = gameState.wrongQuestions.length;
    const unansweredCount = gameState.unansweredQuestions.length;
    
    // 显示统计
    document.getElementById('finalHitCount').textContent = gameState.hitCount;
    document.getElementById('finalMissCount').textContent = gameState.missCount;
    document.getElementById('accuracy').textContent = accuracy + '%';
    
    // 显示奖励信息
    const rewardMessage = document.getElementById('rewardMessage');
    const gameOverTitle = document.getElementById('gameOverTitle');
    const wrongQuestionsList = document.getElementById('wrongQuestionsList');
    
    if (wrongCount === 0 && unansweredCount === 0 && gameState.hitCount === gameState.questionCount) {
        // 全部正确
        gameOverTitle.textContent = '🎉 太棒啦！';
        rewardMessage.textContent = '🌟 你太棒啦！全部答对了！🌟';
        rewardMessage.style.display = 'block';
        wrongQuestionsList.innerHTML = '';
    } else {
        // 有错误或未答题
        gameOverTitle.textContent = '🎉 游戏结束！';
        const totalWrong = wrongCount + unansweredCount;
        rewardMessage.textContent = `答错了 ${totalWrong} 道题，还要继续加油哦！💪`;
        rewardMessage.style.display = 'block';
        
        // 显示错题和未答题列表
        let listHTML = '';
        
        if (gameState.wrongQuestions.length > 0) {
            listHTML += '<h3>❌ 答错的题目：</h3>';
            gameState.wrongQuestions.forEach(item => {
                listHTML += `<div class="wrong-question-item">${item.question} 正确答案：${item.correctAnswer}，你的答案：${item.userAnswer}</div>`;
            });
        }
        
        if (gameState.unansweredQuestions.length > 0) {
            listHTML += '<h3>⏰ 未答的题目：</h3>';
            gameState.unansweredQuestions.forEach(item => {
                listHTML += `<div class="wrong-question-item">${item.question} 正确答案：${item.answer}</div>`;
            });
        }
        
        wrongQuestionsList.innerHTML = listHTML;
    }
    
    switchScreen(gameScreen, gameOverScreen);
}

// 停止游戏
function stopGame() {
    gameState.gameActive = false;
    
    if (gameState.timer) {
        clearInterval(gameState.timer);
    }
    
    if (gameState.questionInterval) {
        clearInterval(gameState.questionInterval);
    }
    
    document.getElementById('fallingQuestions').innerHTML = '';
    document.getElementById('bullets').innerHTML = '';
    gameState.fallingQuestions = [];
}

// 初始化游戏
init();
