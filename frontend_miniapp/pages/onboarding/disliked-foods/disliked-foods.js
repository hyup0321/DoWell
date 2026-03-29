const app = getApp();
Page({
  data: {
    foods: ['香菜', '葱', '姜', '蒜', '芹菜', '苦瓜', '洋葱', '辣椒', '羊肉', '动物内脏'],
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
        if (this.data.selected[k]) list.push(this.data.foods[k]);
      });
    }
    app.globalData.healthProfile.dislikedFoods = list;
    wx.navigateTo({ url: '/pages/onboarding/allergies/allergies' });
  }
});
