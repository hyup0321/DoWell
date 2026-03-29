// pages/activities/activities.js
const app = getApp();

Page({
  data: {
    activities: [],
    loading: true,
    showDetail: false,
    currentDetail: null
  },

  onLoad() {
    this.setData({
      navBarTop: getApp().globalData.navBarTop,
      navBarHeight: getApp().globalData.navBarHeight
    });
    this.fetchActivities();
  },

  goBack() {
    wx.navigateBack({ delta: 1 });
  },

  async fetchActivities() {
    this.setData({ loading: true });
    try {
      const res = await app.request({
        url: '/api/activities',
        method: 'GET'
      });
      if (res.code === 0) {
        this.setData({ activities: res.data });
      } else {
        wx.showToast({ title: res.msg || '获取失败', icon: 'none' });
      }
    } catch (err) {
      console.error('Fetch activities error:', err);
      wx.showToast({ title: '网络错误', icon: 'none' });
    } finally {
      this.setData({ loading: false });
    }
  },

  openDetail(e) {
    const item = e.currentTarget.dataset.item;
    this.setData({
      currentDetail: item,
      showDetail: true
    });
  },

  closeDetail() {
    this.setData({ showDetail: false });
  },

  preventTap() {
    // 阻止冒泡
  }
});
