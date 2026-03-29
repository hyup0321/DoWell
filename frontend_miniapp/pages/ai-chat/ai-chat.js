// pages/ai-chat/ai-chat.js
const app = getApp();

Page({
  data: {
    inputText: '',
    messages: [], // { role: 'user' | 'assistant', content: '...' }
    loading: false,
    aiTyping: false,
    tips: [
      '你可以呼叫小豆小豆，唤醒我～',
      '帮我分析7月2日的饮食健康数据～',
      '我是气虚质，推荐点能吃的？'
    ],
    navBarTop: 48,
    navBarHeight: 32
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 1 });
    }
    // 可以在这里触发欢迎语
  },

  onLoad() {
    this.setData({
      navBarTop: getApp().globalData.navBarTop,
      navBarHeight: getApp().globalData.navBarHeight
    });
    this.loadHistory();
  },

  goBack() {
    wx.navigateBack();
  },

  onInput(e) {
    this.setData({ inputText: e.detail.value });
  },

  async loadHistory() {
    try {
      this.setData({ loading: true });
      const res = await app.request({ url: '/api/chat/history', method: 'GET' });
      if (res.code === 0 && res.data) {
        this.setData({ messages: res.data });
        this.scrollToBottom();
      }
    } catch (e) {
      console.error('加载历史记录失败', e);
    } finally {
      this.setData({ loading: false });
    }
  },

  async sendMessage() {
    const text = this.data.inputText.trim();
    if (!text || this.data.aiTyping) return;

    // 先压入用户的话，以及一条空的 AI 数据用来拼接流式响应
    const messages = [...this.data.messages, { role: 'user', content: text }, { role: 'assistant', content: '' }];
    this.setData({ 
      messages, 
      inputText: '',
      aiTyping: true
    });
    this.scrollToBottom();

    // 初始化解码器，处理 UTF-8 流数据
    let decoder = null;
    if (typeof TextDecoder !== 'undefined') {
      decoder = new TextDecoder('utf-8');
    }

    let stringBuffer = ''; // 用于拼接被截断的 JSON

    try {
      const token = wx.getStorageSync('token');
      const requestTask = wx.request({
        url: app.globalData.baseUrl + '/api/chat/send',
        method: 'POST',
        header: {
          'Authorization': `Bearer ${token}`
        },
        data: { content: text },
        enableChunked: true,
        success: (res) => {
          this.setData({ aiTyping: false });
        },
        fail: (err) => {
          console.error('发送失败', err);
          wx.showToast({ title: '网络异常，请重试', icon: 'none' });
          this.setData({ aiTyping: false });
        }
      });

      requestTask.onChunkReceived((res) => {
        let chunkText = '';
        if (decoder) {
          // 使用 stream 模式，防止中文多字节字符被从中间切断
          chunkText = decoder.decode(res.data, {stream: true});
        } else {
          // 降级方案
          // 注意这里如果出现半个中文字符可能报错，但这属于很老旧的基础库兜底
          try {
            const uint8Array = new Uint8Array(res.data);
            chunkText = decodeURIComponent(escape(String.fromCharCode.apply(null, uint8Array)));
          } catch(e) {}
        }

        stringBuffer += chunkText;

        // 根据后端约定的分隔符 \n\n 拆分数据包
        const parts = stringBuffer.split('\n\n');
        
        // 最后一部分可能是不完整的 JSON，放回缓存池等待下一块数据
        stringBuffer = parts.pop();

        let appendedText = '';
        for (const part of parts) {
          if (!part.trim()) continue;
          try {
            const data = JSON.parse(part);
            if (data.content) {
              appendedText += data.content;
            }
          } catch(e) {
            console.error('Parse chunk JSON warning:', e, part);
          }
        }

        if (appendedText) {
          const currentMessages = this.data.messages;
          const lastMsgIndex = currentMessages.length - 1;
          const lastMsg = currentMessages[lastMsgIndex];

          if (lastMsg && lastMsg.role === 'assistant') {
            const updatedMessage = { ...lastMsg, content: lastMsg.content + appendedText };
            
            // 当接收到第一份数据时，关闭打字指示器
            const updates = {
              [`messages[${lastMsgIndex}]`]: updatedMessage
            };
            if (this.data.aiTyping) {
              updates.aiTyping = false;
            }
            
            // 使用 setData 的增量更新提高高频渲染性能
            this.setData(updates);
            this.scrollToBottom();
          }
        }
      });
    } catch (e) {
      console.error('调用异常', e);
      this.setData({ aiTyping: false });
    }
  },

  scrollToBottom() {
    setTimeout(() => {
      const len = this.data.messages.length;
      if (len > 0) {
        this.setData({ scrollInto: `msg-${len - 1}` });
      }
    }, 100);
  }
});
