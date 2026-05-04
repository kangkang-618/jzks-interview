class AIAdapter {
    constructor() {
        this.endpoint = '';
        this.apiKey = '';
        this.model = 'gpt-4';
        this.configured = false;
    }

    configure(endpoint, apiKey, model) {
        this.endpoint = endpoint.replace(/\/$/, '');
        this.apiKey = apiKey;
        this.model = model;
        this.configured = !!(endpoint && apiKey);
    }

    isConfigured() {
        return this.configured;
    }

    getModelDisplayName() {
        const names = {
            'gpt-4': 'GPT-4',
            'gpt-3.5-turbo': 'GPT-3.5 Turbo',
            'qwen-max': '通义千问Max',
            'qwen-plus': '通义千问Plus',
            'spark-4': '讯飞星火V4',
            'custom': '自定义模型'
        };
        return names[this.model] || this.model;
    }

    async chat(messages, systemPrompt = '') {
        if (!this.isConfigured()) {
            throw new Error('AI接口未配置，请先在设置中配置API地址和密钥');
        }

        const fullMessages = [];
        
        if (systemPrompt) {
            fullMessages.push({ role: 'system', content: systemPrompt });
        }
        
        fullMessages.push(...messages);

        try {
            const response = await fetch(`${this.endpoint}/chat/completions`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.apiKey}`
                },
                body: JSON.stringify({
                    model: this.model,
                    messages: fullMessages,
                    temperature: 0.7,
                    max_tokens: 2000
                })
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(`API请求失败: ${response.status} - ${errorData.error?.message || response.statusText}`);
            }

            const data = await response.json();
            
            if (data.choices && data.choices[0] && data.choices[0].message) {
                return data.choices[0].message.content;
            } else {
                throw new Error('API返回数据格式错误');
            }
        } catch (error) {
            if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
                throw new Error('网络连接失败，请检查API地址是否正确以及网络是否畅通');
            }
            throw error;
        }
    }

    async evaluateStructuralAnswer(question, answer, phaseDuration) {
        const systemPrompt = `你是一位资深教师资格面试考官，具有多年的教师招聘面试经验。你的任务是评估考生在教师资格证面试结构化问答环节的表现。

评估标准：
1. 内容维度（40%）：回答是否切题、内容是否充实、有无正确教育理念
2. 逻辑维度（30%）：表达是否清晰、逻辑是否连贯、层次是否分明
3. 表达维度（20%）：语言是否流畅、语速是否适中、语气是否恰当
4. 仪态维度（10%）：是否自信从容、态度是否端正

请根据以上标准对考生的回答进行点评，给出：
1. 各维度得分（满分100）
2. 综合得分（满分100）
3. 具体改进建议
4. 亮点肯定

请用JSON格式返回，格式如下：
{
    "scores": {
        "content": 85,
        "logic": 80,
        "expression": 88,
        "demeanor": 90
    },
    "totalScore": 85,
    "strengths": ["亮点1", "亮点2"],
    "improvements": ["建议1", "建议2"],
    "overallComment": "总体评价..."
}`;

        const userMessage = `【题目】
${question}

【考生回答】
${answer}

【答题时长】
约${Math.round(phaseDuration / 60)}分钟`;

        return await this.chat([{ role: 'user', content: userMessage }], systemPrompt);
    }

    async evaluateTeaching(teachingTopic, teachingContent, phaseDuration) {
        const systemPrompt = `你是一位资深教师资格面试考官，具有多年的教师招聘面试经验。你的任务是评估考生在教师资格证面试试讲环节的表现。

评估标准：
1. 教学设计（25%）：教学目标是否明确、重难点是否突出、教学过程是否合理
2. 教学内容（25%）：知识讲解是否准确、内容是否充实、是否体现学科特点
3. 教学方法（20%）：是否灵活多样、是否注重师生互动、是否关注学生主体
4. 教学素养（20%）：板书设计是否合理、语言表达是否清晰、教态是否自然
5. 教学效果（10%）：时间把控是否得当、目标达成度如何

请根据以上标准对考生的试讲进行点评，给出：
1. 各维度得分（满分100）
2. 综合得分（满分100）
3. 具体改进建议
4. 亮点肯定

请用JSON格式返回，格式如下：
{
    "scores": {
        "design": 82,
        "content": 85,
        "methods": 80,
        "quality": 88,
        "effect": 85
    },
    "totalScore": 84,
    "strengths": ["亮点1", "亮点2"],
    "improvements": ["建议1", "建议2"],
    "overallComment": "总体评价..."
}`;

        const userMessage = `【试讲题目】
${teachingTopic.title}
科目：${teachingTopic.subject} | 年级：${teachingTopic.grade} | 类型：${teachingTopic.type}

【教学要求】
${teachingTopic.requirements}

【试讲内容】
${teachingContent}

【试讲时长】
约${Math.round(phaseDuration / 60)}分钟`;

        return await this.chat([{ role: 'user', content: userMessage }], systemPrompt);
    }

    async evaluateDefense(teachingTopic, question, answer, phaseDuration) {
        const systemPrompt = `你是一位资深教师资格面试考官，具有多年的教师招聘面试经验。你的任务是评估考生在教师资格证面试答辩环节的表现。

评估标准：
1. 回答针对性（35%）：是否紧扣问题、是否切中要害
2. 专业基础（30%）：专业知识是否扎实、是否能理论联系实际
3. 应变能力（20%）：反应是否敏捷、思路是否清晰
4. 表达沟通（15%）：语言是否流畅、态度是否诚恳

请根据以上标准对考生的答辩进行点评，给出：
1. 各维度得分（满分100）
2. 综合得分（满分100）
3. 具体改进建议
4. 亮点肯定

请用JSON格式返回，格式如下：
{
    "scores": {
        "relevance": 85,
        "knowledge": 80,
        "adaptability": 82,
        "communication": 88
    },
    "totalScore": 84,
    "strengths": ["亮点1", "亮点2"],
    "improvements": ["建议1", "建议2"],
    "overallComment": "总体评价..."
}`;

        const userMessage = `【试讲题目】
${teachingTopic.title}（${teachingTopic.subject} - ${teachingTopic.grade}）

【答辩问题】
${question}

【考生回答】
${answer}

【答辩时长】
约${Math.round(phaseDuration / 60)}分钟`;

        return await this.chat([{ role: 'user', content: userMessage }], systemPrompt);
    }

    async generateDefenseQuestion(teachingTopic, previousQuestions = []) {
        const systemPrompt = `你是一位资深教师资格面试考官，具有多年的教师招聘面试经验。你需要根据考生试讲的内容，提出2-3个针对性的答辩问题。

问题类型可以包括：
1. 教学设计类：关于教学目标、重难点、教学流程的问题
2. 专业知识类：关于学科专业知识的追问
3. 教学反思类：关于教学效果、改进措施的问题
4. 教学理念类：关于新课程改革、教育理念的问题

请用JSON格式返回，格式如下：
{
    "questions": [
        {
            "type": "问题类型",
            "content": "问题内容"
        }
    ]
}`;

        const userMessage = `【考生试讲信息】
题目：${teachingTopic.title}
科目：${teachingTopic.subject}
年级：${teachingTopic.grade}
类型：${teachingTopic.type}
教学重点：${teachingTopic.points?.join('、') || '略'}
教学要求：${teachingTopic.requirements}

【已问过的问题】(请避免重复)
${previousQuestions.map((q, i) => `${i + 1}. ${q}`).join('\n') || '无'}`;

        return await this.chat([{ role: 'user', content: userMessage }], systemPrompt);
    }

    parseAIResponse(responseText) {
        try {
            const jsonMatch = responseText.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                return JSON.parse(jsonMatch[0]);
            }
            throw new Error('无法解析AI返回的数据');
        } catch (error) {
            console.error('解析AI响应失败:', error);
            return {
                scores: {},
                totalScore: 0,
                strength: '无法准确评估',
                improvements: ['请检查AI配置是否正确'],
                overallComment: responseText || '评估失败'
            };
        }
    }
}

const aiAdapter = new AIAdapter();

if (typeof module !== 'undefined' && module.exports) {
    module.exports = AIAdapter;
}
