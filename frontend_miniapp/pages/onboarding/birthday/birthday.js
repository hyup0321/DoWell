const app = getApp();
Page({
  data: {
    years: [], months: [], days: [],
    pickerValue: [27, 8, 25],
    age: 28
  },
  onLoad() {
    this.setData({
      navBarTop: app.globalData.navBarTop,
      navBarHeight: app.globalData.navBarHeight
    });
    const years = [], months = [], days = [];
    const currentYear = new Date().getFullYear();
    for (let i = 1960; i <= currentYear; i++) years.push(i);
    for (let i = 1; i <= 12; i++) months.push(i);
    for (let i = 1; i <= 31; i++) days.push(i);
    this.setData({ years, months, days, pickerValue: [currentYear - 1960 - 28, 8, 25] });
  },
  onDateChange(e) {
    const val = e.detail.value;
    const year = this.data.years[val[0]];
    const month = this.data.months[val[1]];
    const day = this.data.days[val[2]];
    const now = new Date();
    let age = now.getFullYear() - year;
    if (now.getMonth() + 1 < month || (now.getMonth() + 1 === month && now.getDate() < day)) age--;
    this.setData({ pickerValue: val, age: Math.max(0, age) });
  },
  goPrev() { wx.navigateBack(); },
  goNext() {
    const val = this.data.pickerValue;
    const y = this.data.years[val[0]], m = this.data.months[val[1]], d = this.data.days[val[2]];
    app.globalData.healthProfile.birthday = `${y}-${m}-${d}`;
    wx.navigateTo({ url: '/pages/onboarding/diseases/diseases' });
  }
});
