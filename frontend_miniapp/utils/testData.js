// 中医体质测试数据配置
export const constitutionTests = [
  {
    id: 'A', name: '平和质', color: '#8B9467',
    reverseItems: [1, 2, 3, 4, 5, 7, 8],
    questions: [
      '您体力充沛吗？', '您容易疲乏吗？',
      '您说话声音低弱无力吗？', '您感觉胸闷不乐，情绪低沉吗？',
      '您比一般人耐受不了寒冷吗？', '您能适应外界自然和社会环境变化吗？',
      '您容易失眠吗？', '您容易忘事（健忘）吗？'
    ]
  },
  {
    id: 'B', name: '气虚质', color: '#A8B5C8', reverseItems: [],
    questions: [
      '您容易疲乏吗？', '您容易气短（呼吸短促，喘不上气吗）？',
      '您容易心慌吗？', '您容易头晕或站起时眩晕吗？',
      '您比别人容易患感冒吗？', '您喜欢安静，懒得说话吗？',
      '您说话声音低弱无力吗？', '您活动量稍大就容易出虚汗吗？'
    ]
  },
  {
    id: 'C', name: '阳虚质', color: '#7FB069', reverseItems: [],
    questions: [
      '您手脚发凉吗？', '您胃脘部、背部、腰膝部怕冷吗？',
      '您感到怕冷，衣服比别人穿得多吗？',
      '您冬天更怕冷？（夏天不喜欢冷空调、电扇等）吗？',
      '您比别人更容易患感冒吗？',
      '您吃（喝）凉的东西会感到不舒服或者怕吃（喝）凉的东西吗？',
      '您受凉或吃（喝）凉的东西，容易腹泻拉肚子吗？'
    ]
  },
  {
    id: 'D', name: '阴虚质', color: '#E8B4B8', reverseItems: [],
    questions: [
      '您感到脚心发热吗？', '您感觉身体、脸上发热吗？',
      '您皮肤或口唇干吗？', '您口唇的颜色比一般人红吗？',
      '您容易便秘或大便干燥吗？', '您面部两颧潮红或偏红吗？',
      '您感到眼睛干涩吗？', '您感到口干咽燥，总想喝水吗？'
    ]
  },
  {
    id: 'E', name: '痰湿质', color: '#9B8AA0', reverseItems: [],
    questions: [
      '您感到胸闷或腹部胀满吗？', '您感觉身体沉重不轻松或不爽快吗？',
      '您腹部肥满松软吗？', '您有额部油脂分泌多的现象吗？',
      '您上眼睑比别人肿吗？', '您嘴里有黏腻的感觉吗？',
      '您平时痰多，特别是感到咽喉部总有痰堵着吗？',
      '您舌苔厚腻或有舌苔厚厚的感觉吗？'
    ]
  },
  {
    id: 'F', name: '湿热质', color: '#E08E79', reverseItems: [],
    questions: [
      '您面部或鼻部有油腻感或者油亮发光吗？',
      '您脸上容易生座疮或皮肤容易生疮疖吗？',
      '您感到口苦或嘴里有苦味吗？',
      '您大便有粘滞不爽，有解不尽的感觉吗？',
      '您小便时尿道有发热感、尿色浓（深）吗？',
      '您带下色黄（白带颜色发黄）吗？（限女性回答）',
      '您的阴囊潮湿吗？（限男性回答）'
    ]
  },
  {
    id: 'G', name: '血瘀质', color: '#D2B48C', reverseItems: [],
    questions: [
      '您的皮肤在不知不觉中会出现青紫瘀斑吗？',
      '您两颧部有细微红丝吗？', '您身上有哪里疼痛吗？',
      '您有额部油脂分泌多的现象吗？',
      '您面色晦暗或容易出现褐斑吗？', '您会出现黑眼圈吗？',
      '您容易忘事（健忘）吗？', '您口唇颜色偏紫吗？'
    ]
  },
  {
    id: 'H', name: '气郁质', color: '#87CEEB', reverseItems: [],
    questions: [
      '您感到闷闷不乐、情绪低沉吗？', '您精神紧张、焦虑不安吗？',
      '您多愁善感、感情脆弱吗？', '您容易感到害怕或受到惊吓吗？',
      '您胁肋部或乳房胀痛吗？', '您无缘无故叹气吗？',
      '您咽喉部有异物感，且吐之不出，咽之不下吗？'
    ]
  },
  {
    id: 'I', name: '特禀质', color: '#9F9F9F', reverseItems: [],
    questions: [
      '您没有感冒也会打喷嚏吗？', '您没有感冒也会鼻塞、流鼻涕吗？',
      '您有因季节变化、地理变化或异味等原因而咳嗽的现象吗？',
      '您容易过敏吗？', '您的皮肤起寻麻疹吗？',
      '您的皮肤因过敏出现紫癜吗？', '您的皮肤一抓就红，并出现抓痕吗？'
    ]
  }
];

// 评分公式
export const scoringFormula = {
  calculateRawScore: (answers, reverseItems = []) => {
    return answers.reduce((sum, answer, index) => {
      let score = answer || 1;
      if (reverseItems.includes(index)) {
        score = 6 - score;
      }
      return sum + score;
    }, 0);
  },

  calculateTransformedScore: (rawScore, questionCount) => {
    return Math.round(((rawScore - questionCount) / (questionCount * 4)) * 100);
  },

  // 修正后的判定逻辑
  judgeConstitution: (transformedScore, constitutionId, allScores) => {
    if (constitutionId === 'A') {
      const otherScores = Object.keys(allScores)
        .filter(id => id !== 'A')
        .map(id => allScores[id]);
      const allBelow30 = otherScores.every(s => s < 30);
      const allBelow40 = otherScores.every(s => s < 40);
      if (transformedScore >= 60 && allBelow30) return '是';
      if (transformedScore >= 60 && allBelow40) return '基本是';
      return '否';
    } else {
      if (transformedScore >= 40) return '是';
      if (transformedScore >= 30) return '倾向是';
      return '否';
    }
  }
};
