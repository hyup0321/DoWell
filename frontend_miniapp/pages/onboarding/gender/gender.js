const app = getApp();
Page({
  data: { gender: '' },
  onLoad() {
    this.setData({
      navBarTop: app.globalData.navBarTop,
      navBarHeight: app.globalData.navBarHeight
    });
    const g = app.globalData.healthProfile.gender;
    if (g) this.setData({ gender: g });
  },
  selectGender(e) {
    this.setData({ gender: e.currentTarget.dataset.gender });
  },
  goPrev() { wx.navigateBack(); },
  goNext() {
    if (!this.data.gender) {
      wx.showToast({ title: '请选择性别', icon: 'none' }); return;
    }
    app.globalData.healthProfile.gender = this.data.gender;
    wx.navigateTo({ url: '/pages/onboarding/birthday/birthday' });
  }
});
