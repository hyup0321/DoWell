Page({
  data: {
    weekday: '星期一',
    weather: '阴',
    time: '07:30',
    navBarTop: 48,
    navBarHeight: 32
  },
  onLoad() { 
    this.setData({
      navBarTop: getApp().globalData.navBarTop,
      navBarHeight: getApp().globalData.navBarHeight
    });
    this.updateTime(); 
  },
  onShow() {
    // 强制同步自定义悬浮导航栏的高光选中态
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 0 });
    }
    this.updateTime();
  },
  updateTime() {
    const now = new Date();
    const days = ['星期日','星期一','星期二','星期三','星期四','星期五','星期六'];
    const h = String(now.getHours()).padStart(2, '0');
    const m = String(now.getMinutes()).padStart(2, '0');
    this.setData({ weekday: days[now.getDay()], time: h + ':' + m });
  },
  goConstitution() {
    wx.navigateTo({ url: '/pages/constitution/intro/intro' });
  },
  goDiet() {
    wx.navigateTo({ url: '/pages/diet-recommendation/diet-recommendation' });
  },
  goActivities() {
    wx.navigateTo({ url: '/pages/activities/activities' });
  },
  goCalendar() {
    wx.navigateTo({ url: '/pages/calendar/calendar' });
  }
});
