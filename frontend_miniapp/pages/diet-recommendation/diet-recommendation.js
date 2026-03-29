// pages/diet-recommendation/diet-recommendation.js
const app = getApp();

Page({
  data: {
    loading: true,
    errorMsg: '',
    constitution: '',
    wuqi: '',
    mergedColors: [],
    tray: null,
    aiTrayImage: '',
    aiGenerating: false,
    foodList: [],
    weatherInfo: '获取中...',
    loadingTexts: [
      '正在调度 DoWell 饮食模型...',
      '正在读取您的健康体质档案...',
      '正在分析五行脏腑特征...',
      '正在根据节气匹配最佳五色食材...',
      '已生成五色饮食搭配方案...',
      '正在利用 AI 为您极速渲染高清餐盘图...',
      '加入米其林餐厅级质感，打磨细节，马上完成...'
    ],
    currentLoadingStep: 0,
    loadingTimer: null,
    colorMap: {
      'yellow': { name: '黄', hex: '#FFD700' },
      'black': { name: '黑', hex: '#666666' },
      'white': { name: '白', hex: '#FFFFFF' },
      'red': { name: '红', hex: '#FF5A5A' },
      'green': { name: '绿', hex: '#7EC87E' }
    }
  },

  onLoad() {
    this.setData({
      navBarTop: getApp().globalData.navBarTop,
      navBarHeight: getApp().globalData.navBarHeight
    });
    this.fetchRecommendation();
  },

  goBack() {
    wx.navigateBack({ delta: 1 });
  },

  onUnload() {
    this.stopLoadingAnimation();
  },

  startLoadingAnimation() {
    this.setData({ currentLoadingStep: 0 });
    const timer = setInterval(() => {
      if (this.data.currentLoadingStep < this.data.loadingTexts.length - 1) {
        this.setData({ currentLoadingStep: this.data.currentLoadingStep + 1 });
      }
    }, 2800);
    this.setData({ loadingTimer: timer });
  },

  stopLoadingAnimation() {
    if (this.data.loadingTimer) {
      clearInterval(this.data.loadingTimer);
      this.setData({ loadingTimer: null });
    }
  },

  async fetchRecommendation() {
    try {
      this.setData({ loading: true, errorMsg: '', aiTrayImage: '', aiGenerating: false });
      this.startLoadingAnimation();
      
      const weatherData = await this.getWeather();
      this.setData({ weatherInfo: `${weatherData.city} ${weatherData.temp}°C ${weatherData.weather}` });

      let wuqi = '平';
      if (weatherData.temp >= 30) wuqi = '暑';
      else if (weatherData.temp <= 10) wuqi = '寒';
      else if (weatherData.weather.includes('雨')) wuqi = '湿';
      else if (weatherData.weather.includes('风')) wuqi = '风';
      else if (weatherData.temp > 10 && weatherData.temp < 20 && weatherData.weather.includes('晴')) wuqi = '燥';

      const CATEGORY_LABELS = { drink: '饮品', meat: '荤菜', vegetable: '素菜', fruit: '水果', staple: '主食' };

      const res = await app.request({
        url: '/api/recommendation/daily',
        method: 'POST',
        data: { wuqi, temperature: weatherData.temp, weather: weatherData.weather }
      });

      if (res.code === 0) {
        const foodList = ['drink', 'fruit', 'meat', 'vegetable', 'staple']
          .filter(k => res.data.tray[k])
          .map(k => ({ ...res.data.tray[k], category_label: CATEGORY_LABELS[k] }));

        this.setData({
          constitution: res.data.constitution,
          wuqi: res.data.wuqi,
          mergedColors: res.data.mergedColors,
          tray: res.data.tray,
          foodList,
          aiTrayImage: res.data.aiTrayImage || '',
          loading: false
        });
        this.stopLoadingAnimation();
      } else {
        this.setData({ loading: false, errorMsg: res.msg || '获取推荐失败' });
        this.stopLoadingAnimation();
      }

    } catch (err) {
      console.error(err);
      this.setData({ loading: false, errorMsg: '网络或服务异常，请稍后重试' });
      this.stopLoadingAnimation();
    }
  },

  getWeather() {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          city: '北京市',
          temp: 32,
          weather: '晴'
        });
      }, 800);
    });
  },

  retry() {
    this.fetchRecommendation();
  }
});
