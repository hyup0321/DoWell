const app = getApp();

Page({
  data: {
    isLoggedIn: false,
    isLoggingIn: false,
    userInfo: null,
    deviceState: '🟢 已连接 / 待机中'
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 2 });
    }
    // 检查本地是否有缓存的 token 和 用户信息
    const token = wx.getStorageSync('token');
    const storedUserInfo = wx.getStorageSync('userInfo');
    if (token && storedUserInfo) {
      this.setData({
        isLoggedIn: true,
        userInfo: storedUserInfo
      });
    }
  },

  // === 微信一键登录核心逻辑 ===
  handleWxLogin() {
    if (this.data.isLoggingIn) return;
    this.setData({ isLoggingIn: true });

    wx.showLoading({ title: '安全拉取授权中', mask: true });

    // 1. 获取用户授权 (推荐的做法，也可以选用手机号方案)
    wx.getUserProfile({
      desc: '用于完善会员资料和同步健康档案',
      success: (profileRes) => {
        // 2. 调用 wx.login 获取换取 openId 的临时凭证 code
        wx.login({
          success: (loginRes) => {
            if (loginRes.code) {
              // 3. 将 code 和 解析出来的用户资料发往后端 (我们的 Mock 后台)
              wx.request({
                url: `${app.globalData.baseUrl}/api/user/wxlogin`,
                method: 'POST',
                data: {
                  code: loginRes.code,
                  userInfo: profileRes.userInfo
                },
                success: (res) => {
                  wx.hideLoading();
                  if (res.data.code === 0) {
                    const { token, userInfo: serverUserInfo } = res.data.data;
                    
                    // 为了演示健康卡片的丰富度，我们如果后端没返回这几个字段，就mock一下
                    const completeUserInfo = {
                      ...serverUserInfo,
                      constitution: '气虚质',
                      balanceScore: 85,
                      badges: serverUserInfo.badges || 2,
                      points: serverUserInfo.points || 9800
                    };

                    // 持久化存储
                    wx.setStorageSync('token', token);
                    wx.setStorageSync('userInfo', completeUserInfo);

                    this.setData({
                      isLoggedIn: true,
                      userInfo: completeUserInfo,
                      isLoggingIn: false
                    });
                    
                    wx.showToast({ title: '登录成功！', icon: 'success' });
                  } else {
                    this.setData({ isLoggingIn: false });
                    wx.showToast({ title: '鉴权失败', icon: 'error' });
                  }
                },
                fail: (err) => {
                  wx.hideLoading();
                  this.setData({ isLoggingIn: false });
                  wx.showToast({ title: '网络异常', icon: 'error' });
                  console.error(err);
                }
              });
            } else {
              wx.hideLoading();
              this.setData({ isLoggingIn: false });
              console.log('登录失败！' + loginRes.errMsg)
            }
          },
          fail: () => {
             wx.hideLoading();
             this.setData({ isLoggingIn: false });
          }
        });
      },
      fail: (err) => {
        wx.hideLoading();
        this.setData({ isLoggingIn: false });
        if(err.errMsg !== 'getUserProfile:fail auth deny') {
          wx.showToast({ title: '授权取消', icon: 'none' });
        }
      }
    });
  },

  // 退出登录
  handleLogout() {
    wx.showModal({
      title: '确认退出',
      content: '退出后部分健康数据将无法云同步，确认退出吗？',
      success: (res) => {
        if (res.confirm) {
          wx.removeStorageSync('token');
          wx.removeStorageSync('userInfo');
          this.setData({ isLoggedIn: false, userInfo: null });
        }
      }
    });
  },

  // 原有导航
  goBack() { wx.navigateBack(); },
  
  // 新卡片入口点击互动演示 (加全局登录拦截)
  requireLogin(callback) {
    if (!this.data.isLoggedIn) {
      wx.showToast({ title: '请先完成微信授权', icon: 'none' });
      return;
    }
    callback();
  },

  goHealthProfile() { this.requireLogin(() => wx.showToast({ title: '修改健康档案 (规划中)', icon: 'none' })); },
  goConstitutionRetest() { this.requireLogin(() => wx.navigateTo({ url: '/pages/constitution/intro/intro' })); },
  goMyRecipes() { this.requireLogin(() => wx.showToast({ title: '私房食谱库 (敬请期待)', icon: 'none' })); },
  goMyBadges() { this.requireLogin(() => wx.showToast({ title: '我的养生勋章 (敬请期待)', icon: 'none' })); },

  // 设备操作
  doDeviceClean() { this.requireLogin(() => wx.showToast({ title: '指令已下发: 智能清洗中...', icon: 'none' })); },
  checkFilter() { this.requireLogin(() => wx.showToast({ title: '耗材剩余寿命: 82%', icon: 'none' })); },

  // 列表操作
  goWeeklySummary() { this.requireLogin(() => wx.showToast({ title: '正在生成上周小结...', icon: 'loading' })); },
  goAISettings() { this.requireLogin(() => wx.showToast({ title: 'AI性格音色调节', icon: 'none' })); },
  goConsulting() { this.requireLogin(() => wx.showToast({ title: '专属顾问接入中...', icon: 'loading' })); }
});
