const app = getApp();
Page({
  data: {
    allergens: ['牛奶', '鸡蛋', '海鲜', '花生', '坚果', '大豆', '小麦', '麸质'],
    selected: {}, noneSelected: true
  },
  onLoad() {
    this.setData({
      navBarTop: app.globalData.navBarTop,
      navBarHeight: app.globalData.navBarHeight
    });
  },
  toggleItem(e) {
    const idx = e.currentTarget.dataset.index;
    const selected = { ...this.data.selected };
    selected[idx] = !selected[idx];
    this.setData({ selected, noneSelected: false });
  },
  selectNone() { this.setData({ selected: {}, noneSelected: true }); },
  selectOther() { wx.showToast({ title: '可在个人中心补充', icon: 'none' }); },
  goPrev() { wx.navigateBack(); },
  goNext() {
    const list = [];
    if (!this.data.noneSelected) {
      Object.keys(this.data.selected).forEach(k => {
        if (this.data.selected[k]) list.push(this.data.allergens[k]);
      });
    }
    app.globalData.healthProfile.allergies = list;
    app.saveHealthProfile();
    wx.setStorageSync('onboardingComplete', true);
    app.globalData.onboardingComplete = true;
    // 同步完整健康档案到后端
    if (app.globalData.token) {
      app.request({
        url: '/api/profile/health',
        method: 'PUT',
        data: app.globalData.healthProfile
      }).catch(e => console.error('同步失败', e));
    }
    wx.redirectTo({ url: '/pages/constitution/intro/intro' });
  }
});
