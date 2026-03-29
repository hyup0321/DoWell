App({
  globalData: {
    userInfo: null,
    token: '',
    isLoggedIn: false,
    onboardingComplete: false,
    // 后端API地址
    baseUrl: 'http://49.232.21.43:3000',
    // 体质测试相关
    testResults: {},
    currentTestIndex: 0,
    constitutionTypes: [
      { id: 'A', name: '平和质', color: '#8B9467' },
      { id: 'B', name: '气虚质', color: '#A8B5C8' },
      { id: 'C', name: '阳虚质', color: '#7FB069' },
      { id: 'D', name: '阴虚质', color: '#E8B4B8' },
      { id: 'E', name: '痰湿质', color: '#9B8AA0' },
      { id: 'F', name: '湿热质', color: '#E08E79' },
      { id: 'G', name: '血瘀质', color: '#D2B48C' },
      { id: 'H', name: '气郁质', color: '#87CEEB' },
      { id: 'I', name: '特禀质', color: '#9F9F9F' }
    ],
    healthProfile: {
      gender: '',
      birthday: '',
      diseases: [],
      dislikedFoods: [],
      allergies: []
    }
  },

  onLaunch() {
    this.initSystemInfo();
    this.initTestData();
    this.loadUserData();
  },

  initSystemInfo() {
    try {
      const menuButtonInfo = wx.getMenuButtonBoundingClientRect();
      const systemInfo = wx.getSystemInfoSync();
      // 精确计算胶囊按钮距离屏幕顶部的绝对 px 位置与高度
      this.globalData.navBarTop = menuButtonInfo.top;
      this.globalData.navBarHeight = menuButtonInfo.height;
      this.globalData.navBarRight = systemInfo.windowWidth - menuButtonInfo.right;
    } catch(e) {
      this.globalData.navBarTop = 48;
      this.globalData.navBarHeight = 32;
      this.globalData.navBarRight = 10;
    }
  },

  // 封装请求方法
  request(options) {
    const { url, method = 'GET', data = {} } = options;
    return new Promise((resolve, reject) => {
      wx.request({
        url: this.globalData.baseUrl + url,
        method,
        data,
        header: {
          'Content-Type': 'application/json',
          'Authorization': this.globalData.token ? 'Bearer ' + this.globalData.token : ''
        },
        success: (res) => resolve(res.data),
        fail: (err) => reject(err)
      });
    });
  },

  initTestData() {
    this.globalData.testResults = {};
    this.globalData.constitutionTypes.forEach(type => {
      this.globalData.testResults[type.id] = {
        score: 0, percentage: 0, answers: [], transformedScore: 0, result: '不是'
      };
    });
  },

  loadUserData() {
    try {
      const userInfo = wx.getStorageSync('userInfo');
      const token = wx.getStorageSync('token');
      const healthProfile = wx.getStorageSync('healthProfile');
      const onboardingComplete = wx.getStorageSync('onboardingComplete');
      if (userInfo) this.globalData.userInfo = userInfo;
      if (token) this.globalData.token = token;
      if (healthProfile) this.globalData.healthProfile = healthProfile;
      if (onboardingComplete) this.globalData.onboardingComplete = true;
      if (userInfo && token) this.globalData.isLoggedIn = true;
    } catch (e) {
      console.error('加载用户数据失败', e);
    }
  },

  saveHealthProfile() {
    try {
      wx.setStorageSync('healthProfile', this.globalData.healthProfile);
      // 同步到后端
      if (this.globalData.token) {
        this.request({
          url: '/api/profile/health',
          method: 'PUT',
          data: this.globalData.healthProfile
        }).catch(e => console.error('同步健康档案失败', e));
      }
    } catch (e) {
      console.error('保存健康档案失败', e);
    }
  }
});
