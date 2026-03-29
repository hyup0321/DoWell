const app = getApp();
Page({
  data: {
    diseases: ['呼吸道感染', '气管炎', '湿疹', '哮喘', '肠胃疾病', '病毒感染', '腹泻', '尿频'],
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
        if (this.data.selected[k]) list.push(this.data.diseases[k]);
      });
    }
    app.globalData.healthProfile.diseases = list;
    wx.navigateTo({ url: '/pages/onboarding/disliked-foods/disliked-foods' });
  }
});
