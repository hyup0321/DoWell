const app = getApp();

// 体质特征数据
const constitutionFeatures = {
  '阴虚质': {
    body: '从形体上看，阴虚体质的人一般较瘦；脾气一般不太好，易生气；烦心事比一般人多；容易上火，脸色偏红，脑门、光头那部分特别红；睡觉多梦，心中烦急，手心脚心都觉得热；口唇干枯偏红，皮肤也干燥；大便干结，月月紧巴巴的，形似羊屎，比较松硬。',
    nurture: '阴虚者身体热象比较明显，但不是真的火，而是因为阴液不足，所以要补水、润养、适可而止，含水分多的食物。',
    person: '王熙凤', icon: '👩',
    foods: [
      { name: '秋梨', icon: '🍐' }, { name: '甘蔗', icon: '🌾' },
      { name: '薏仁', icon: '🌰' }, { name: '绿豆', icon: '🫘' },
      { name: '黑芝麻', icon: '⚫' }, { name: '小米', icon: '🌾' }, { name: '莲子', icon: '🪷' }
    ]
  },
  '湿热质': {
    body: '男女老少均可见，青年女性尤多，一般体态偏胖，脸色偏黄；皮肤容易生痤疮；易油亮发光；常觉得口苦嘴臭；大便多不畅，往往不好冲；满气一嘴比较浊；耐性差，往往不好说话，口齿色彩、口腔色彩偏暗偏黄。',
    nurture: '可常吃绿豆、红小豆、绿茶、苦荞、西瓜、苦瓜等清凉消热食物；化湿可吃草薏仁冲泡茶。',
    person: '牛魔王', icon: '🐂',
    foods: [
      { name: '白扁豆', icon: '🫘' }, { name: '薏仁', icon: '🌰' },
      { name: '黑芝麻', icon: '⚫' }, { name: '赤小豆', icon: '🔴' },
      { name: '山药', icon: '🥔' }, { name: '莲子', icon: '🪷' }, { name: '菜根', icon: '🥕' }
    ]
  },
  '血瘀质': {
    body: '皮肤在不知不觉中会出现青紫瘀斑；两颧部有细微红丝；身上某处会疼痛；面色晦暗或容易出现褐斑；容易出现黑眼圈；容易忘事；口唇颜色偏紫。',
    nurture: '多吃活血化瘀的食物，如山楂、醋、玫瑰花等；少吃寒凉生冷的食物。',
    person: '林黛玉', icon: '👩',
    foods: [
      { name: '山楂', icon: '🍒' }, { name: '红糖', icon: '🟤' },
      { name: '玫瑰花', icon: '🌹' }, { name: '醋', icon: '🫙' },
      { name: '桃仁', icon: '🍑' }, { name: '黑豆', icon: '⚫' }
    ]
  },
  '平和质': {
    body: '体型匀称健壮，面色润泽，头发浓密有光泽，目光有神，精力充沛，睡眠良好，不易疲劳，性格随和。',
    nurture: '维持当前良好的生活习惯，饮食有节、起居有常、劳逸适度即可。',
    person: '孙悟空', icon: '🐵',
    foods: [
      { name: '五谷', icon: '🌾' }, { name: '蔬菜', icon: '🥬' },
      { name: '水果', icon: '🍎' }, { name: '坚果', icon: '🥜' }
    ]
  },
  '气虚质': {
    body: '容易疲乏、气短、出虚汗，说话声音低弱，容易感冒。',
    nurture: '多吃益气健脾的食物，如黄芪、党参、山药等。',
    person: '猪八戒', icon: '🐷',
    foods: [
      { name: '黄芪', icon: '🌿' }, { name: '山药', icon: '🥔' },
      { name: '红枣', icon: '🫘' }, { name: '鸡肉', icon: '🍗' }
    ]
  },
  '阳虚质': {
    body: '手脚发凉，怕冷，穿得比别人多，吃凉的不舒服。',
    nurture: '多吃温热食物，如羊肉、生姜、桂圆等。',
    person: '唐僧', icon: '🧑',
    foods: [
      { name: '羊肉', icon: '🥩' }, { name: '生姜', icon: '🫚' },
      { name: '桂圆', icon: '🟤' }, { name: '核桃', icon: '🥜' }
    ]
  },
  '痰湿质': {
    body: '体形肥胖，腹部肥满松软，多汗且黏，胸闷痰多。',
    nurture: '饮食清淡，多吃健脾化湿食物。',
    person: '弥勒佛', icon: '🧘',
    foods: [
      { name: '薏仁', icon: '🌰' }, { name: '冬瓜', icon: '🥒' },
      { name: '白萝卜', icon: '🥕' }, { name: '荷叶', icon: '🍃' }
    ]
  },
  '气郁质': {
    body: '多愁善感，情绪低沉，精神紧张焦虑，容易叹气。',
    nurture: '多参加户外活动，常饮玫瑰花茶、佛手等疏肝理气食物。',
    person: '黛玉', icon: '👩',
    foods: [
      { name: '玫瑰花', icon: '🌹' }, { name: '佛手', icon: '🍋' },
      { name: '柑橘', icon: '🍊' }, { name: '百合', icon: '🌸' }
    ]
  },
  '特禀质': {
    body: '过敏体质，容易打喷嚏、鼻塞、起荨麻疹，对药物食物等过敏。',
    nurture: '饮食清淡，远离过敏原，增强体质。',
    person: '沙僧', icon: '🧔',
    foods: [
      { name: '灵芝', icon: '🍄' }, { name: '蜂蜜', icon: '🍯' },
      { name: '大枣', icon: '🫘' }, { name: '山药', icon: '🥔' }
    ]
  }
};

Page({
  data: { topResults: [], allResults: [] },

  onLoad() { 
    this.setData({
      navBarTop: app.globalData.navBarTop,
      navBarHeight: app.globalData.navBarHeight
    });
    this.calculateResults(); 
  },

  calculateResults() {
    const types = app.globalData.constitutionTypes;
    const results = app.globalData.testResults;

    const allResults = types.map(type => {
      const r = results[type.id] || {};
      return {
        id: type.id, name: type.name, color: type.color,
        percentage: Math.max(0, r.transformedScore || 0),
        result: r.result || '否',
        features: constitutionFeatures[type.name] || constitutionFeatures['平和质']
      };
    });

    const sorted = [...allResults].sort((a, b) => b.percentage - a.percentage);
    this.setData({ topResults: sorted.slice(0, 3), allResults: sorted });
  },

  skipToHome() { wx.switchTab({ url: '/pages/home/home' }); },

  goHome() {
    const resultData = {
      timestamp: Date.now(),
      topResults: this.data.topResults,
      allResults: this.data.allResults
    };
    try {
      wx.setStorageSync('tcm_test_result', resultData);
    } catch (e) {}
    // 保存到后端
    if (app.globalData.token) {
      const scoresJson = {};
      this.data.allResults.forEach(r => { scoresJson[r.name] = r.percentage; });
      app.request({
        url: '/api/constitution/save',
        method: 'POST',
        data: {
          scoresJson,
          topResultsJson: this.data.topResults.map(r => ({ name: r.name, score: r.percentage })),
          mainType: this.data.topResults[0] ? this.data.topResults[0].name : ''
        }
      }).catch(e => console.error('保存体质结果失败', e));
    }
    wx.switchTab({ url: '/pages/home/home' });
  }
});
