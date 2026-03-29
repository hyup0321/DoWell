Component({
  data: {
    selected: 0,
    list: [{
      pagePath: "/pages/home/home",
      text: "主页"
    }, {
      pagePath: "/pages/ai-chat/ai-chat",
      text: "AI"
    }, {
      pagePath: "/pages/profile/profile",
      text: "我的"
    }]
  },
  methods: {
    switchTab(e) {
      const data = e.currentTarget.dataset;
      const url = data.path;
      wx.switchTab({ url });
    }
  }
});
