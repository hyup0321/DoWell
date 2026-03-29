// pages/calendar/calendar.js
const app = getApp();

Page({
  data: {
    dateList: [],       // 最近14天的日期对象数组
    selectedDate: '',   // 当前选中的日期 YYYY-MM-DD
    selectedDateStr: '',// 格式化的展示日期，如 "3月29日"
    isToday: true,
    scrollIntoId: '',   // 用于让 scroll-view 滚到特定 ID
    
    currentLog: null,   // 选生日期的打卡记录详情
    
    colorNameMap: {
      'yellow': '黄色(健脾)',
      'black': '黑色(益肾)',
      'white': '白色(润肺)',
      'red': '红色(养心)',
      'green': '绿色(疏肝)'
    }
  },

  onLoad() {
    this.setData({
      navBarTop: getApp().globalData.navBarTop,
      navBarHeight: getApp().globalData.navBarHeight
    });
    this.initDateList();
    this.fetchMonthLogs();
  },

  goBack() {
    wx.navigateBack({ delta: 1 });
  },

  // 初始化前后7天，共14天的日期带
  initDateList() {
    const list = [];
    const today = new Date();
    // 往前算7天，往后算6天
    for (let i = -7; i <= 6; i++) {
      let d = new Date(today);
      d.setDate(today.getDate() + i);
      
      const fullDate = d.toISOString().split('T')[0];
      const day = d.getDate();
      const weekdays = ['日', '一', '二', '三', '四', '五', '六'];
      const weekday = weekdays[d.getDay()];

      list.push({
        fullDate,
        day,
        weekday: i === 0 ? '今' : weekday,
        hasLog: false,
        color: ''
      });
    }

    const todayStr = today.toISOString().split('T')[0];
    const todayMonth = today.getMonth() + 1;
    const todayDate = today.getDate();

    this.setData({
      dateList: list,
      selectedDate: todayStr,
      selectedDateStr: `${todayMonth}月${todayDate}日`,
      isToday: true,
      // 滚到今天的 ID（微信小程序里 scroll-into-view 可用索引）
      scrollIntoId: 'date-7' 
    });
  },

  // 点击日期
  selectDate(e) {
    const ds = e.currentTarget.dataset.date;
    const dObj = new Date(ds);
    const m = dObj.getMonth() + 1;
    const d = dObj.getDate();
    
    const todayStr = new Date().toISOString().split('T')[0];

    this.setData({
      selectedDate: ds,
      selectedDateStr: `${m}月${d}日`,
      isToday: ds === todayStr
    });
    
    this.fetchDayLog(ds);
  },

  // 获取该月的记录（用于点亮日历下面的五色小圆点）
  async fetchMonthLogs() {
    try {
      const res = await app.request({ url: '/api/calendar/month', method: 'GET' });
      if (res.code === 0 && res.data) {
        // res.data 是一个数组 [{date: '2026-03-29', color: 'red'}, ...]
        const logsMap = {};
        res.data.forEach(item => {
          logsMap[item.date] = item.color;
        });

        // 刷新 dateList
        const list = this.data.dateList.map(item => {
          if (logsMap[item.fullDate]) {
            item.hasLog = true;
            item.color = logsMap[item.fullDate];
          } else {
            item.hasLog = false;
            item.color = '';
          }
          return item;
        });

        this.setData({ dateList: list });
        
        // 顺便拉一下今天详情
        this.fetchDayLog(this.data.selectedDate);
      }
    } catch (err) {
      console.error(err);
    }
  },

  // 获取特定日期的详情
  async fetchDayLog(date) {
    try {
      const res = await app.request({ 
        url: '/api/calendar/day', 
        method: 'GET',
        data: { date }
      });
      if (res.code === 0) {
        this.setData({ currentLog: res.data });
      } else {
        this.setData({ currentLog: null });
      }
    } catch (err) {
      console.error(err);
      this.setData({ currentLog: null });
    }
  },

  // 模拟一键随机补打卡
  async mockCheckin() {
    wx.showLoading({ title: 'AI 识别中...' });
    try {
      const res = await app.request({
        url: '/api/calendar/checkin',
        method: 'POST',
        data: { date: this.data.selectedDate }
      });
      wx.hideLoading();
      if (res.code === 0) {
        wx.showToast({ title: '打卡成功', icon: 'success' });
        // 重新拉取所有数据刷新视图
        this.fetchMonthLogs();
      } else {
        wx.showToast({ title: res.msg || '失败', icon: 'none' });
      }
    } catch (err) {
      wx.hideLoading();
      wx.showToast({ title: '网络异常', icon: 'none' });
    }
  }
});
