Page({
  startTest() {
    const app = getApp();
    app.initTestData();
    app.globalData.currentTestIndex = 0;
    wx.navigateTo({ url: '/pages/constitution/test/test' });
  },
  skipToResult() {
    wx.switchTab({ url: '/pages/home/home' });
  },
  onLoad() {
    this.setData({
      navBarTop: getApp().globalData.navBarTop,
      navBarHeight: getApp().globalData.navBarHeight
    });
  }
});
