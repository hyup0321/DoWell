// pages/login/login.js
const app = getApp();

Page({
  data: {
    agreed: false
  },

  onAgreeChange(e) {
    this.setData({ agreed: e.detail.value.length > 0 });
  },

  showProtocol() {
    wx.showToast({ title: '协议加载中...', icon: 'none' });
  },

  showPrivacy() {
    wx.showToast({ title: '隐私政策加载中...', icon: 'none' });
  },

  doWxLogin() {
    if (!this.data.agreed) {
      wx.showModal({
        title: '温馨提示',
        content: '为了保障您的权益，请先阅读并勾选底部协议。',
        showCancel: false,
        confirmColor: '#00D37F'
      });
      return;
    }

    wx.showLoading({ title: '一键安全登录中', mask: true });

    wx.login({
      success: (res) => {
        if (res.code) {
          app.request({
            url: '/api/auth/wxlogin',
            method: 'POST',
            data: { code: res.code }
          }).then(loginRes => {
            wx.hideLoading();
            if (loginRes.code === 0) {
              // 登录成功，本地持久化缓存
              app.globalData.isLoggedIn = true;
              app.globalData.userInfo = loginRes.data.user;
              app.globalData.token = loginRes.data.token;
              
              wx.setStorageSync('userInfo', loginRes.data.user);
              wx.setStorageSync('token', loginRes.data.token);
              
              // 检查新手引导进度
              const onboarding = wx.getStorageSync('onboardingComplete');
              
              // 为了更丝滑的体验，立刻跳转
              if (onboarding) {
                wx.switchTab({ url: '/pages/home/home' });
              } else {
                wx.redirectTo({ url: '/pages/onboarding/gender/gender' });
              }
            } else {
              wx.showModal({ 
                title: '登录鉴权失败', 
                content: loginRes.msg || '后端服务异常，请联系客服', 
                showCancel: false 
              });
            }
          }).catch(err => {
            wx.hideLoading();
            console.error(err);
            wx.showModal({ 
              title: '网络状态异常', 
              content: '无法连接到服务器进行微信鉴权，请检查网络设置。', 
              showCancel: false 
            });
          });
        }
      },
      fail: (err) => {
        wx.hideLoading();
        console.error('wx.login 报错:', err);
        wx.showToast({ title: '获取微信运行环境失败', icon: 'none' });
      }
    });
  }
});
