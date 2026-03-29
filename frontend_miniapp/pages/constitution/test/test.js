import { constitutionTests, scoringFormula } from '../../../utils/testData.js';
const app = getApp();

Page({
  data: {
    currentIndex: 0,
    totalTests: constitutionTests.length,
    currentTest: constitutionTests[0],
    answers: [],
    questionSymbols: ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧']
  },

  onLoad() { 
    this.setData({
      navBarTop: getApp().globalData.navBarTop,
      navBarHeight: getApp().globalData.navBarHeight
    });
    this.initializeTest(); 
  },

  initializeTest() {
    const idx = app.globalData.currentTestIndex || 0;
    const test = constitutionTests[idx];
    const answers = new Array(test.questions.length).fill(1);
    const saved = app.globalData.testResults[test.id];
    if (saved && saved.answers && saved.answers.length > 0) {
      saved.answers.forEach((v, i) => { answers[i] = v || 1; });
    }
    this.setData({ currentIndex: idx, currentTest: test, answers });
  },

  selectAnswer(e) {
    const qi = e.currentTarget.dataset.question;
    const val = e.currentTarget.dataset.value;
    const answers = [...this.data.answers];
    answers[qi] = val;
    this.setData({ answers });
  },

  saveCurrentAnswers() {
    const { currentTest, answers } = this.data;
    const rawScore = scoringFormula.calculateRawScore(answers, currentTest.reverseItems || []);
    const transformedScore = scoringFormula.calculateTransformedScore(rawScore, currentTest.questions.length);
    app.globalData.testResults[currentTest.id] = {
      answers: [...answers],
      rawScore,
      transformedScore,
      percentage: Math.max(0, transformedScore),
      result: ''
    };
  },

  prevTest() {
    this.saveCurrentAnswers();
    if (this.data.currentIndex > 0) {
      app.globalData.currentTestIndex = this.data.currentIndex - 1;
      this.initializeTest();
    }
  },

  nextTest() {
    this.saveCurrentAnswers();
    if (this.data.currentIndex < this.data.totalTests - 1) {
      app.globalData.currentTestIndex = this.data.currentIndex + 1;
      this.initializeTest();
    }
  },

  submitTest() {
    this.saveCurrentAnswers();
    // 计算所有转化分用于平和质联合判定
    const allTransformed = {};
    app.globalData.constitutionTypes.forEach(type => {
      const r = app.globalData.testResults[type.id];
      allTransformed[type.id] = r ? r.transformedScore : 0;
    });
    // 更新判定结果
    app.globalData.constitutionTypes.forEach(type => {
      const r = app.globalData.testResults[type.id];
      if (r) {
        r.result = scoringFormula.judgeConstitution(r.transformedScore, type.id, allTransformed);
      }
    });
    wx.showLoading({ title: '正在分析...' });
    setTimeout(() => {
      wx.hideLoading();
      wx.redirectTo({ url: '/pages/constitution/result/result' });
    }, 1500);
  }
});
