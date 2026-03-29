const express = require('express');
const axios = require('axios');
const db = require('../db/connection');
const { authToken } = require('../middleware/auth');
const router = express.Router();

// 发送消息
router.post('/send', authToken, async (req, res) => {
  try {
    const { content } = req.body;
    if (!content) return res.json({ code: 1, msg: '消息不能为空' });

    // 保存用户消息
    await db.query('INSERT INTO chat_messages (user_id, role, content) VALUES (?,?,?)', [req.user.id, 'user', content]);

    // 获取系统配置
    const [rows] = await db.query('SELECT setting_key, setting_value FROM system_settings');
    const settings = {};
    rows.forEach(r => settings[r.setting_key] = r.setting_value);
    
    const apiKey = settings.volcengine_api_key;
    // 新版火山引擎支持直接使用模型名称，不再需要 endpoint ID
    let model = settings.ai_text_model_name;
    // 如果是旧的 endpoint ID 格式（ep-xxx）或未配置，使用默认模型
    if (!model || model.startsWith('ep-')) {
      model = 'doubao-1.5-pro-32k-250115';
    }
    
    if (!apiKey) {
      return res.json({ code: 1, msg: '管理员尚未配置AI API Key' });
    }

    // 获取用户体质信息作为上下文
    const [constRows] = await db.query(
      'SELECT main_type FROM constitution_results WHERE user_id = ? ORDER BY created_at DESC LIMIT 1',
      [req.user.id]
    );
    let constitution = '未知';
    if (constRows.length > 0 && constRows[0].main_type) {
      constitution = constRows[0].main_type;
    }

    // 获取最近的聊天历史上下文 (最多取近10条)
    const [historyRows] = await db.query(
      'SELECT role, content FROM chat_messages WHERE user_id = ? ORDER BY created_at DESC LIMIT 10',
      [req.user.id]
    );
    const historyMessages = historyRows.reverse().map(msg => ({
      role: msg.role === 'user' ? 'user' : 'assistant', // Volcengine uses 'user' and 'assistant'
      content: msg.content
    }));

    // 构建系统Prompt
    const systemPrompt = `你叫Xiao Dou（小豆），是一个专业、耐心、温暖的AI营养师和健康管理大师。
你的任务是为用户提供饮食健康建议。
已知当前用户的体质类型为：${constitution}。
回答时：
1. 请根据用户的体质特点给出专业建议。
2. 回答要口语化、简洁明了、语气友好，像一个真实的专属营养师一样。
3. 请不要输出复杂的Markdown结构，纯文本回复即可，可适当使用emoji以增加亲切感。`;

    // 组合请求体
    const messages = [
      { role: 'system', content: systemPrompt },
      ...historyMessages
    ];

    console.log(`[AI Chat] Sending to Doubao for user ${req.user.id}, constitution: ${constitution}`);
    
    const apiUrl = 'https://ark.cn-beijing.volces.com/api/v3/chat/completions';
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Transfer-Encoding', 'chunked');
    
    const response = await axios.post(apiUrl, {
      model: model,
      messages: messages,
      stream: true,
      temperature: 0.7,
      max_tokens: 800
    }, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      responseType: 'stream'
    });

    let fullReply = '';

    response.data.on('data', chunk => {
      const lines = chunk.toString().split('\n').filter(line => line.trim() !== '');
      for (const line of lines) {
        if (line.startsWith('data: ') && line !== 'data: [DONE]') {
          try {
            const data = JSON.parse(line.trim().slice(6));
            if (data.choices && data.choices[0].delta && data.choices[0].delta.content) {
              const token = data.choices[0].delta.content;
              fullReply += token;
              // 包装后分片发给小程序，使用特殊分隔符避免粘包
              res.write(JSON.stringify({ content: token }) + '\n\n');
            }
          } catch (err) {
            // 解析单行失败通常是因为截断，实际中axios在stream模式下会自动处理拼接或者直接交由更健壮的处理，这里简单忽略无法解析的片段
          }
        }
      }
    });

    response.data.on('end', async () => {
      // 结束时持久化数据库
      if (fullReply) {
        await db.query('INSERT INTO chat_messages (user_id, role, content) VALUES (?,?,?)', [req.user.id, 'ai', fullReply]);
      }
      res.write(JSON.stringify({ done: true }) + '\n\n');
      res.end();
    });

    response.data.on('error', err => {
      console.error('[AI Chat] Stream transfer error', err);
      res.end();
    });

  } catch (e) {
    console.error('[AI Chat] API Error:', e.response ? e.response.statusText : e.message);
    if (!res.headersSent) {
      res.json({ code: 1, msg: 'AI响应超时或服务异常，请稍后再试' });
    } else {
      res.end();
    }
  }
});

// 获取聊天历史
router.get('/history', authToken, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const offset = (page - 1) * limit;
    const [rows] = await db.query(
      'SELECT role, content, created_at FROM chat_messages WHERE user_id=? ORDER BY created_at DESC LIMIT ? OFFSET ?',
      [req.user.id, limit, offset]
    );
    
    // Convert 'ai' roles from old tests to 'assistant' for consistency
    const formattedRows = rows.map(r => ({
      role: r.role === 'ai' ? 'assistant' : r.role,
      content: r.content,
      created_at: r.created_at
    }));

    res.json({ code: 0, data: formattedRows.reverse() });
  } catch (e) {
    res.json({ code: 1, msg: e.message });
  }
});

module.exports = router;
