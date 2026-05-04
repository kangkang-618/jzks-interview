class InterviewSystem {
    constructor() {
        this.currentPhase = 'ready';
        this.phaseDurations = {
            structural: 5 * 60,
            teaching: 10 * 60,
            defense: 5 * 60
        };
        this.totalDuration = 20 * 60;
        
        this.phaseTimeLeft = 0;
        this.totalTimeLeft = 0;
        this.timerInterval = null;
        
        this.structuralQuestions = [];
        this.currentQuestionIndex = 0;
        this.teachingTopic = null;
        this.defenseQuestions = [];
        this.currentDefenseIndex = 0;
        
        this.answers = {
            structural: [],
            teaching: '',
            defense: []
        };
        
        this.phaseStartTime = 0;
        this.evaluationResults = {
            structural: null,
            teaching: null,
            defense: null
        };
        
        this.subject = 'yuwen';
        this.grade = 'chuzhong';
        
        this.recognition = null;
        this.isRecording = false;
        
        this.init();
    }

    init() {
        this.bindEvents();
        this.initVoiceInput();
        this.showScreen('start-screen');
    }

    initVoiceInput() {
        const voiceBtn = document.getElementById('voice-input-btn');
        const voiceStatus = document.getElementById('voice-status');
        const answerInput = document.getElementById('answer-input');
        
        if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            this.recognition = new SpeechRecognition();
            this.recognition.continuous = true;
            this.recognition.interimResults = true;
            this.recognition.lang = 'zh-CN';
            
            voiceStatus.textContent = '🎤 语音功能已就绪';
            voiceStatus.classList.add('supported');
            
            this.recognition.onresult = (event) => {
                let finalTranscript = '';
                let interimTranscript = '';
                
                for (let i = event.resultIndex; i < event.results.length; i++) {
                    const transcript = event.results[i][0].transcript;
                    if (event.results[i].isFinal) {
                        finalTranscript += transcript;
                    } else {
                        interimTranscript += transcript;
                    }
                }
                
                if (finalTranscript) {
                    answerInput.value += finalTranscript;
                }
            };
            
            this.recognition.onerror = (event) => {
                console.error('语音识别错误:', event.error);
                this.isRecording = false;
                voiceBtn.classList.remove('recording');
                voiceStatus.textContent = '语音识别出错: ' + event.error;
            };
            
            this.recognition.onend = () => {
                if (this.isRecording) {
                    this.recognition.start();
                }
            };
            
            voiceBtn.addEventListener('click', () => {
                if (this.isRecording) {
                    this.recognition.stop();
                    this.isRecording = false;
                    voiceBtn.classList.remove('recording');
                    voiceStatus.textContent = '🎤 语音输入已停止';
                    voiceStatus.classList.remove('listening');
                } else {
                    this.recognition.start();
                    this.isRecording = true;
                    voiceBtn.classList.add('recording');
                    voiceStatus.textContent = '🔴 正在聆听...';
                    voiceStatus.classList.add('listening');
                }
            });
            
        } else {
            voiceBtn.style.display = 'none';
            voiceStatus.textContent = '您的浏览器不支持语音识别，请使用Chrome浏览器';
        }
    }

    bindEvents() {
        document.getElementById('start-btn').addEventListener('click', () => this.startInterview());
        document.getElementById('submit-answer').addEventListener('click', () => this.submitAnswer());
        document.getElementById('next-question').addEventListener('click', () => this.nextQuestion());
        document.getElementById('end-interview').addEventListener('click', () => this.endInterview());
        document.getElementById('restart-btn').addEventListener('click', () => this.restart());
        document.getElementById('export-btn').addEventListener('click', () => this.exportReport());
        
        document.getElementById('subject-select').addEventListener('change', (e) => {
            this.subject = e.target.value;
        });
        
        document.getElementById('grade-select').addEventListener('change', (e) => {
            this.grade = e.target.value;
        });
    }

    configureAI() {
        const endpoint = document.getElementById('api-endpoint').value.trim();
        const apiKey = document.getElementById('api-key').value.trim();
        const model = document.getElementById('ai-model').value;
        
        if (!endpoint || !apiKey) {
            throw new Error('请先配置AI接口的API地址和密钥');
        }
        
        aiAdapter.configure(endpoint, apiKey, model);
    }

    showScreen(screenId) {
        document.querySelectorAll('.screen').forEach(screen => {
            screen.classList.remove('active');
        });
        document.getElementById(screenId).classList.add('active');
    }

    async startInterview() {
        try {
            this.configureAI();
        } catch (error) {
            if (!confirm('AI接口未配置，将无法进行AI评价。是否继续面试？')) {
                return;
            }
        }

        this.subject = document.getElementById('subject-select').value;
        this.grade = document.getElementById('grade-select').value;
        
        this.structuralQuestions = QuestionBank.structural.getRandomQuestions(2);
        this.teachingTopic = QuestionBank.teaching.getRandomTopic(this.subject, this.grade);
        this.defenseQuestions = QuestionBank.defense.generateQuestions(this.teachingTopic, this.subject);
        
        this.answers = {
            structural: [],
            teaching: '',
            defense: []
        };
        
        this.evaluationResults = {
            structural: null,
            teaching: null,
            defense: null
        };
        
        this.currentQuestionIndex = 0;
        this.currentDefenseIndex = 0;
        
        this.totalTimeLeft = this.totalDuration;
        this.phaseTimeLeft = this.phaseDurations.structural;
        this.phaseStartTime = Date.now();
        
        this.currentPhase = 'structural';
        
        this.showScreen('interview-screen');
        this.updatePhaseDisplay();
        this.displayCurrentQuestion();
        this.startTimer();
    }

    updatePhaseDisplay() {
        const phaseNames = {
            'structural': '结构化问答',
            'teaching': '试讲',
            'defense': '答辩'
        };
        
        document.getElementById('current-phase').textContent = phaseNames[this.currentPhase];
        
        const questionContent = document.getElementById('question-content');
        if (this.currentPhase === 'structural') {
            questionContent.innerHTML = '<p class="placeholder">请阅读题目后作答</p>';
        } else if (this.currentPhase === 'teaching') {
            questionContent.innerHTML = `
                <div class="topic-info">
                    <p class="question-number">试讲题目</p>
                    <p class="question-text"><strong>${this.teachingTopic.title}</strong></p>
                    <p style="margin-top: 10px;">科目：${this.teachingTopic.subject} | 年级：${this.teachingTopic.grade} | 类型：${this.teachingTopic.type}</p>
                    <div style="margin-top: 15px; padding: 10px; background: #e8f4fd; border-radius: 8px;">
                        <strong>教学重点：</strong>${(this.teachingTopic.points || []).join('、')}
                    </div>
                    <div style="margin-top: 10px; color: #666;">
                        <strong>要求：</strong>${this.teachingTopic.requirements}
                    </div>
                </div>
            `;
        } else if (this.currentPhase === 'defense') {
            questionContent.innerHTML = '<p class="placeholder">准备好后点击"下一题"获取答辩问题</p>';
        }
        
        document.getElementById('answer-input').value = '';
        document.getElementById('answer-input').placeholder = this.currentPhase === 'teaching' 
            ? '请在此输入你的试讲稿（可按：导入↔新授↔巩固↔小结↔作业 的结构组织）...' 
            : '请在此输入你的回答...';
        
        const nextBtn = document.getElementById('next-question');
        nextBtn.style.display = this.currentPhase === 'teaching' ? 'inline-block' : 'none';
    }

    displayCurrentQuestion() {
        const questionContent = document.getElementById('question-content');
        
        if (this.currentPhase === 'structural') {
            const question = this.structuralQuestions[this.currentQuestionIndex];
            questionContent.innerHTML = `
                <p class="question-number">第${this.currentQuestionIndex + 1}题（${question.type}）</p>
                <p class="question-text">${question.content}</p>
                <p style="margin-top: 10px; color: #999; font-size: 0.9em;">难度：${question.difficulty}</p>
            `;
        } else if (this.currentPhase === 'defense') {
            const question = this.defenseQuestions[this.currentDefenseIndex];
            questionContent.innerHTML = `
                <p class="question-number">答辩问题 ${this.currentDefenseIndex + 1}</p>
                <p class="question-text">${question}</p>
            `;
        }
    }

    startTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
        }
        
        this.updateTimerDisplay();
        
        this.timerInterval = setInterval(() => {
            this.totalTimeLeft--;
            this.phaseTimeLeft--;
            
            this.updateTimerDisplay();
            
            if (this.totalTimeLeft <= 0) {
                this.endInterview();
                return;
            }
            
            if (this.phaseTimeLeft <= 0) {
                this.transitionToNextPhase();
            }
        }, 1000);
    }

    updateTimerDisplay() {
        const timerEl = document.getElementById('timer');
        const totalTimerEl = document.getElementById('total-timer');
        
        const phaseMinutes = Math.floor(this.phaseTimeLeft / 60);
        const phaseSeconds = this.phaseTimeLeft % 60;
        timerEl.textContent = `${String(phaseMinutes).padStart(2, '0')}:${String(phaseSeconds).padStart(2, '0')}`;
        
        const totalMinutes = Math.floor(this.totalTimeLeft / 60);
        const totalSeconds = this.totalTimeLeft % 60;
        totalTimerEl.textContent = `${String(totalMinutes).padStart(2, '0')}:${String(totalSeconds).padStart(2, '0')}`;
        
        timerEl.classList.remove('warning', 'danger');
        if (this.phaseTimeLeft <= 60) {
            timerEl.classList.add('danger');
        } else if (this.phaseTimeLeft <= 120) {
            timerEl.classList.add('warning');
        }
        
        const progressPercent = (this.phaseTimeLeft / this.phaseDurations[this.currentPhase]) * 100;
        document.getElementById('phase-bar').style.width = `${progressPercent}%`;
    }

    async transitionToNextPhase() {
        const phases = ['structural', 'teaching', 'defense'];
        const currentIndex = phases.indexOf(this.currentPhase);
        
        if (currentIndex < phases.length - 1) {
            const nextPhase = phases[currentIndex + 1];
            
            if (this.answers.structural.length > 0 && this.evaluationResults.structural === null) {
                await this.evaluateStructuralPhase();
            }
            
            this.currentPhase = nextPhase;
            this.phaseTimeLeft = this.phaseDurations[nextPhase];
            this.phaseStartTime = Date.now();
            this.currentQuestionIndex = 0;
            this.currentDefenseIndex = 0;
            
            if (nextPhase === 'teaching') {
                document.getElementById('answer-input').value = '';
            }
            
            this.updatePhaseDisplay();
            
            this.showPhaseTransition(phases[currentIndex], nextPhase);
        } else {
            this.endInterview();
        }
    }

    showPhaseTransition(fromPhase, toPhase) {
        const phaseNames = {
            'structural': '结构化问答',
            'teaching': '试讲',
            'defense': '答辩'
        };
        
        const transitionEl = document.createElement('div');
        transitionEl.className = 'phase-transition active';
        transitionEl.innerHTML = `
            <h2>即将进入：${phaseNames[toPhase]}</h2>
            <p>请准备好后开始${phaseNames[toPhase]}</p>
        `;
        document.body.appendChild(transitionEl);
        
        setTimeout(() => {
            transitionEl.classList.remove('active');
            setTimeout(() => {
                transitionEl.remove();
            }, 300);
        }, 2000);
    }

    async submitAnswer() {
        const answer = document.getElementById('answer-input').value.trim();
        
        if (!answer) {
            alert('请先输入回答内容');
            return;
        }
        
        const submitBtn = document.getElementById('submit-answer');
        submitBtn.disabled = true;
        submitBtn.textContent = '提交中...';
        
        try {
            if (this.currentPhase === 'structural') {
                this.answers.structural.push({
                    question: this.structuralQuestions[this.currentQuestionIndex],
                    answer: answer,
                    duration: Date.now() - this.phaseStartTime
                });
                
                if (this.currentQuestionIndex < this.structuralQuestions.length - 1) {
                    this.currentQuestionIndex++;
                    this.phaseStartTime = Date.now();
                    this.phaseTimeLeft = Math.min(this.phaseTimeLeft, this.phaseDurations.structural / 2);
                    this.displayCurrentQuestion();
                    document.getElementById('answer-input').value = '';
                } else {
                    this.phaseTimeLeft = 0;
                }
                
            } else if (this.currentPhase === 'teaching') {
                this.answers.teaching = answer;
                this.phaseTimeLeft = 0;
                
            } else if (this.currentPhase === 'defense') {
                this.answers.defense.push({
                    question: this.defenseQuestions[this.currentDefenseIndex],
                    answer: answer,
                    duration: Date.now() - this.phaseStartTime
                });
                
                if (this.currentDefenseIndex < this.defenseQuestions.length - 1) {
                    this.currentDefenseIndex++;
                    this.phaseStartTime = Date.now();
                    this.displayCurrentQuestion();
                    document.getElementById('answer-input').value = '';
                } else {
                    this.phaseTimeLeft = 0;
                }
            }
        } catch (error) {
            alert('提交失败：' + error.message);
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = '提交回答';
        }
    }

    nextQuestion() {
        if (this.currentPhase === 'structural') {
            if (this.currentQuestionIndex < this.structuralQuestions.length - 1) {
                this.currentQuestionIndex++;
                this.phaseStartTime = Date.now();
                this.displayCurrentQuestion();
                document.getElementById('answer-input').value = '';
            }
        } else if (this.currentPhase === 'teaching') {
            alert('试讲环节请在计时结束前完成试讲稿的输入，点击"提交回答"结束试讲');
        }
    }

    async evaluateStructuralPhase() {
        const feedbackEl = document.getElementById('ai-feedback');
        const feedbackContent = document.getElementById('feedback-content');
        
        feedbackEl.style.display = 'block';
        feedbackContent.innerHTML = '<p>正在分析回答...</p>';
        
        try {
            let totalScore = 0;
            let contentScores = [];
            
            for (const item of this.answers.structural) {
                const phaseDuration = item.duration || (this.phaseDurations.structural / 2 * 1000);
                const evaluation = await aiAdapter.evaluateStructuralAnswer(
                    item.question.content,
                    item.answer,
                    phaseDuration
                );
                
                const parsed = aiAdapter.parseAIResponse(evaluation);
                contentScores.push(parsed);
                totalScore += parsed.totalScore || 0;
            }
            
            this.evaluationResults.structural = {
                scores: contentScores,
                averageScore: totalScore / this.answers.structural.length
            };
            
            feedbackContent.innerHTML = `
                <div style="margin-bottom: 15px;">
                    <strong>综合得分：</strong>${this.evaluationResults.structural.averageScore.toFixed(1)}分
                </div>
                ${contentScores.map((score, i) => `
                    <div style="margin-bottom: 15px; padding: 10px; background: #f5f5f5; border-radius: 8px;">
                        <strong>第${i + 1}题得分：</strong>${score.totalScore}分<br>
                        ${score.overallComment || ''}
                    </div>
                `).join('')}
            `;
            
        } catch (error) {
            feedbackContent.innerHTML = `<p style="color: #ff4757;">评价失败：${error.message}</p>`;
        }
    }

    async evaluateAllPhases() {
        const overallFeedback = {
            structural: null,
            teaching: null,
            defense: null
        };
        
        try {
            if (this.answers.structural.length > 0) {
                let totalScore = 0;
                for (const item of this.answers.structural) {
                    const evaluation = await aiAdapter.evaluateStructuralAnswer(
                        item.question.content,
                        item.answer,
                        item.duration || 150000
                    );
                    const parsed = aiAdapter.parseAIResponse(evaluation);
                    totalScore += parsed.totalScore || 0;
                }
                overallFeedback.structural = {
                    score: totalScore / this.answers.structural.length,
                    details: '结构化问答已完成'
                };
            }
        } catch (e) {
            overallFeedback.structural = { score: 0, details: '评价失败' };
        }
        
        try {
            if (this.answers.teaching) {
                const evaluation = await aiAdapter.evaluateTeaching(
                    this.teachingTopic,
                    this.answers.teaching,
                    this.phaseDurations.teaching * 1000
                );
                const parsed = aiAdapter.parseAIResponse(evaluation);
                overallFeedback.teaching = {
                    score: parsed.totalScore || 0,
                    details: parsed
                };
            }
        } catch (e) {
            overallFeedback.teaching = { score: 0, details: '评价失败' };
        }
        
        try {
            if (this.answers.defense.length > 0) {
                let totalScore = 0;
                for (let i = 0; i < this.answers.defense.length; i++) {
                    const item = this.answers.defense[i];
                    const evaluation = await aiAdapter.evaluateDefense(
                        this.teachingTopic,
                        item.question,
                        item.answer,
                        item.duration || 150000
                    );
                    const parsed = aiAdapter.parseAIResponse(evaluation);
                    totalScore += parsed.totalScore || 0;
                }
                overallFeedback.defense = {
                    score: totalScore / this.answers.defense.length,
                    details: '答辩环节已完成'
                };
            }
        } catch (e) {
            overallFeedback.defense = { score: 0, details: '评价失败' };
        }
        
        return overallFeedback;
    }

    async endInterview() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
        
        if (this.answers.structural.length > 0) {
            this.submitAnswer();
        }
        
        this.showScreen('result-screen');
        
        const totalScoreEl = document.getElementById('total-score');
        totalScoreEl.textContent = '评分中...';
        totalScoreEl.className = 'total-score';
        
        const results = await this.evaluateAllPhases();
        
        const finalResults = {
            structural: results.structural?.score || 0,
            teaching: results.teaching?.score || 0,
            defense: results.defense?.score || 0
        };
        
        finalResults.total = (finalResults.structural * 0.2 + finalResults.teaching * 0.5 + finalResults.defense * 0.3);
        
        document.getElementById('structural-score').textContent = `${finalResults.structural.toFixed(1)}分`;
        document.getElementById('teaching-score').textContent = `${finalResults.teaching.toFixed(1)}分`;
        document.getElementById('defense-score').textContent = `${finalResults.defense.toFixed(1)}分`;
        
        document.getElementById('structural-feedback').textContent = results.structural?.details || '暂无评价';
        document.getElementById('teaching-feedback').textContent = results.teaching?.details?.overallComment || '暂无评价';
        document.getElementById('defense-feedback').textContent = results.defense?.details || '暂无评价';
        
        totalScoreEl.textContent = `${finalResults.total.toFixed(1)}分`;
        
        if (finalResults.total >= 90) {
            totalScoreEl.classList.add('excellent');
        } else if (finalResults.total >= 75) {
            totalScoreEl.classList.add('good');
        } else if (finalResults.total >= 60) {
            totalScoreEl.classList.add('pass');
        } else {
            totalScoreEl.classList.add('fail');
        }
    }

    restart() {
        this.currentPhase = 'ready';
        this.phaseTimeLeft = 0;
        this.totalTimeLeft = 0;
        
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
        
        this.structuralQuestions = [];
        this.currentQuestionIndex = 0;
        this.teachingTopic = null;
        this.defenseQuestions = [];
        this.currentDefenseIndex = 0;
        
        this.answers = {
            structural: [],
            teaching: '',
            defense: []
        };
        
        this.evaluationResults = {
            structural: null,
            teaching: null,
            defense: null
        };
        
        document.getElementById('answer-input').value = '';
        document.getElementById('ai-feedback').style.display = 'none';
        
        this.showScreen('start-screen');
    }

    exportReport() {
        const report = {
            面试时间: new Date().toLocaleString('zh-CN'),
            面试科目: this.subject,
            年级: this.grade,
            试讲题目: this.teachingTopic?.title || '未知',
            各环节得分: {
                结构化问答: this.evaluationResults.structural?.averageScore || 0,
                试讲: this.evaluationResults.teaching?.totalScore || 0,
                答辩: this.evaluationResults.defense?.averageScore || 0
            },
            结构化问题与回答: this.answers.structural.map((item, i) => ({
                题目: item.question.content,
                回答: item.answer
            })),
            试讲内容: this.answers.teaching,
            答辩问题与回答: this.answers.defense.map((item, i) => ({
                问题: item.question,
                回答: item.answer
            }))
        };
        
        const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `教资面试报告_${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
    }
}

const interview = new InterviewSystem();
