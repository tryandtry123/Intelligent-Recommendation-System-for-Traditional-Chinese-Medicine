const fs = require('fs');

const recipes = JSON.parse(fs.readFileSync('./src/data/recipes.json', 'utf8'));

// 新增药膳配方 - 补充各体质和类别
const newRecipes = [
    // === 菜肴类 - 补充 ===
    {
        name: "清蒸鲈鱼",
        pinyin: "qingzhengluyu",
        category: "菜肴",
        targetConstitution: ["阴虚质", "气虚质"],
        ingredients: [
            { name: "鲈鱼", amount: "1条(约500g)", type: "food" },
            { name: "生姜", amount: "15g", type: "food" },
            { name: "葱", amount: "2根", type: "food" },
            { name: "料酒", amount: "1勺", type: "seasoning" },
            { name: "蒸鱼豉油", amount: "适量", type: "seasoning" }
        ],
        steps: [
            "鲈鱼去鳞去内脏，洗净沥干",
            "鱼身两面划几刀，抹少许料酒腌制10分钟",
            "姜切丝铺在鱼身上，葱白垫在鱼下",
            "水开后上锅蒸8-10分钟",
            "出锅后淋上蒸鱼豉油，撒葱丝",
            "热油浇在葱丝上激出香味即可"
        ],
        functions: "滋阴补虚，健脾益气，补脑益智",
        tips: "鱼要新鲜，蒸的时间不宜过长，以免肉老",
        cookingTime: "25分钟",
        difficulty: "简单",
        imageUrl: "/images/recipes/qingzhengluyu.jpg"
    },
    {
        name: "木耳炒山药",
        pinyin: "muerchaoshanyao",
        category: "菜肴",
        targetConstitution: ["气虚质", "阴虚质"],
        ingredients: [
            { name: "山药", amount: "300g", type: "herb" },
            { name: "黑木耳", amount: "100g", type: "food" },
            { name: "胡萝卜", amount: "50g", type: "food" },
            { name: "蒜末", amount: "适量", type: "food" },
            { name: "盐", amount: "适量", type: "seasoning" }
        ],
        steps: [
            "山药去皮切片，泡入清水防氧化",
            "黑木耳泡发撕成小朵",
            "胡萝卜切片",
            "热锅下油，爆香蒜末",
            "先放山药胡萝卜翻炒2分钟",
            "加入木耳继续翻炒，调盐出锅"
        ],
        functions: "健脾益肺，滋阴润燥，活血化瘀",
        tips: "山药去皮时戴手套防止过敏",
        cookingTime: "20分钟",
        difficulty: "简单",
        imageUrl: "/images/recipes/muerchaoshanyao.jpg"
    },
    {
        name: "虫草花蒸鸡",
        pinyin: "chongcaohuazhengjjjj",
        category: "菜肴",
        targetConstitution: ["气虚质", "阳虚质"],
        ingredients: [
            { name: "虫草花", amount: "30g", type: "herb" },
            { name: "鸡腿", amount: "2只", type: "food" },
            { name: "红枣", amount: "5颗", type: "food" },
            { name: "枸杞", amount: "10g", type: "herb" },
            { name: "盐", amount: "适量", type: "seasoning" }
        ],
        steps: [
            "虫草花泡发洗净",
            "鸡腿切块，焯水去血沫",
            "将鸡块、虫草花、红枣放入蒸盘",
            "加少许盐拌匀",
            "上锅蒸40分钟",
            "出锅撒枸杞即可"
        ],
        functions: "补肺益肾，增强免疫力",
        tips: "虫草花性平和，适合日常滋补",
        cookingTime: "50分钟",
        difficulty: "简单",
        imageUrl: "/images/recipes/chongcaohuazhengjjjj.jpg"
    },
    {
        name: "蒜蓉西兰花",
        pinyin: "suanrongxilanhua",
        category: "菜肴",
        targetConstitution: ["平和质", "痰湿质"],
        ingredients: [
            { name: "西兰花", amount: "400g", type: "food" },
            { name: "大蒜", amount: "5瓣", type: "food" },
            { name: "蚝油", amount: "1勺", type: "seasoning" },
            { name: "盐", amount: "适量", type: "seasoning" }
        ],
        steps: [
            "西兰花掰成小朵，淡盐水浸泡15分钟",
            "水烧开，加少许油盐，焯烫西兰花1分钟",
            "捞出沥干摆盘",
            "热锅下油，爆香蒜末",
            "加蚝油调匀，浇在西兰花上即可"
        ],
        functions: "清热解毒，增强抵抗力，健脾化湿",
        tips: "焯水时间不宜过长，保持翠绿口感脆嫩",
        cookingTime: "15分钟",
        difficulty: "简单",
        imageUrl: "/images/recipes/suanrongxilanhua.jpg"
    },
    {
        name: "番茄炒蛋",
        pinyin: "fanqiechaodan",
        category: "菜肴",
        targetConstitution: ["平和质", "阴虚质"],
        ingredients: [
            { name: "番茄", amount: "2个", type: "food" },
            { name: "鸡蛋", amount: "3个", type: "food" },
            { name: "葱花", amount: "适量", type: "food" },
            { name: "白糖", amount: "少许", type: "seasoning" },
            { name: "盐", amount: "适量", type: "seasoning" }
        ],
        steps: [
            "番茄切块，鸡蛋打散",
            "热锅下油，炒散鸡蛋盛出",
            "另起油锅炒番茄出汁",
            "加少许糖提鲜",
            "倒入鸡蛋翻炒均匀",
            "撒葱花出锅"
        ],
        functions: "生津止渴，健胃消食，滋阴润燥",
        tips: "加少许糖可以中和番茄酸味",
        cookingTime: "15分钟",
        difficulty: "简单",
        imageUrl: "/images/recipes/fanqiechaodan.jpg"
    },

    // === 甜品类 - 补充 ===
    {
        name: "红豆沙",
        pinyin: "hongdousha",
        category: "甜品",
        targetConstitution: ["痰湿质", "血瘀质"],
        ingredients: [
            { name: "红豆", amount: "200g", type: "food" },
            { name: "陈皮", amount: "一小块", type: "herb" },
            { name: "冰糖", amount: "适量", type: "seasoning" }
        ],
        steps: [
            "红豆洗净浸泡4小时",
            "陈皮泡软刮去白瓤",
            "锅中加水，放入红豆和陈皮",
            "大火煮沸后转小火煮1.5小时",
            "煮至红豆起沙，加冰糖调味"
        ],
        functions: "健脾利湿，活血化瘀，养心安神",
        tips: "陈皮可去腥增香，助消化",
        cookingTime: "100分钟",
        difficulty: "简单",
        imageUrl: "/images/recipes/hongdousha.jpg"
    },
    {
        name: "芝麻糊",
        pinyin: "zhimahu",
        category: "甜品",
        targetConstitution: ["阴虚质", "血虚质"],
        ingredients: [
            { name: "黑芝麻", amount: "100g", type: "food" },
            { name: "糯米粉", amount: "30g", type: "food" },
            { name: "冰糖", amount: "适量", type: "seasoning" }
        ],
        steps: [
            "黑芝麻小火炒香",
            "放入料理机打成细粉",
            "糯米粉小火炒熟",
            "锅中加水煮沸",
            "慢慢加入芝麻粉和糯米粉，边加边搅",
            "加冰糖调味，煮至浓稠即可"
        ],
        functions: "滋补肝肾，乌发润肤，润肠通便",
        tips: "芝麻要炒香才更好吃",
        cookingTime: "30分钟",
        difficulty: "简单",
        imageUrl: "/images/recipes/zhimahu.jpg"
    },
    {
        name: "桂圆红枣羹",
        pinyin: "guiyuanhongzaogeng",
        category: "甜品",
        targetConstitution: ["血虚质", "气虚质"],
        ingredients: [
            { name: "桂圆肉", amount: "30g", type: "food" },
            { name: "红枣", amount: "10颗", type: "food" },
            { name: "红糖", amount: "适量", type: "seasoning" },
            { name: "鸡蛋", amount: "1个", type: "food" }
        ],
        steps: [
            "红枣去核切块",
            "锅中加水，放入桂圆和红枣",
            "大火煮沸后转小火煮20分钟",
            "打入鸡蛋，煮成蛋花",
            "加红糖调味即可"
        ],
        functions: "补血养心，安神益智",
        tips: "特别适合女性经期后食用",
        cookingTime: "30分钟",
        difficulty: "简单",
        imageUrl: "/images/recipes/guiyuanhongzaogeng.jpg"
    },
    {
        name: "杏仁豆腐",
        pinyin: "xingrendoufu",
        category: "甜品",
        targetConstitution: ["阴虚质", "平和质"],
        ingredients: [
            { name: "杏仁粉", amount: "50g", type: "herb" },
            { name: "牛奶", amount: "500ml", type: "food" },
            { name: "吉利丁片", amount: "15g", type: "food" },
            { name: "糖", amount: "30g", type: "seasoning" }
        ],
        steps: [
            "吉利丁片冷水泡软",
            "牛奶加热，加入杏仁粉和糖搅匀",
            "加入泡软的吉利丁片搅至融化",
            "倒入容器冷藏4小时",
            "切块配水果食用"
        ],
        functions: "润肺止咳，美白润肤",
        tips: "可加入水果丁增加口感",
        cookingTime: "20分钟(不含冷藏)",
        difficulty: "中等",
        imageUrl: "/images/recipes/xingrendoufu.jpg"
    },

    // === 汤品类 - 补充特殊体质 ===
    {
        name: "五指毛桃煲鸡",
        pinyin: "wuzhimaotaobaoji",
        category: "汤品",
        targetConstitution: ["气虚质", "痰湿质"],
        ingredients: [
            { name: "五指毛桃", amount: "50g", type: "herb" },
            { name: "土鸡", amount: "半只", type: "food" },
            { name: "红枣", amount: "5颗", type: "food" },
            { name: "生姜", amount: "3片", type: "food" },
            { name: "盐", amount: "适量", type: "seasoning" }
        ],
        steps: [
            "五指毛桃洗净浸泡",
            "土鸡斩块焯水",
            "所有材料放入砂锅",
            "加足量清水，大火烧开",
            "转小火煲2小时",
            "调盐出锅"
        ],
        functions: "健脾补肺，祛湿化痰，有淡淡椰香",
        tips: "广东经典老火汤，四季皆宜",
        cookingTime: "130分钟",
        difficulty: "简单",
        imageUrl: "/images/recipes/wuzhimaotaobaoji.jpg"
    },
    {
        name: "清补凉",
        pinyin: "qingbuliang",
        category: "汤品",
        targetConstitution: ["阴虚质", "平和质"],
        ingredients: [
            { name: "沙参", amount: "15g", type: "herb" },
            { name: "玉竹", amount: "15g", type: "herb" },
            { name: "莲子", amount: "20g", type: "food" },
            { name: "百合", amount: "15g", type: "herb" },
            { name: "薏米", amount: "20g", type: "herb" },
            { name: "瘦肉", amount: "300g", type: "food" }
        ],
        steps: [
            "所有药材洗净浸泡30分钟",
            "瘦肉切块焯水",
            "所有材料放入锅中",
            "加足量水，大火煮沸",
            "转小火煲1.5小时",
            "调盐即可"
        ],
        functions: "滋阴清热，润肺生津，清心安神",
        tips: "夏季清热解暑必备",
        cookingTime: "100分钟",
        difficulty: "简单",
        imageUrl: "/images/recipes/qingbuliang.jpg"
    },
    {
        name: "祛湿健脾汤",
        pinyin: "qushijianpitang",
        category: "汤品",
        targetConstitution: ["痰湿质", "湿热质"],
        ingredients: [
            { name: "茯苓", amount: "20g", type: "herb" },
            { name: "白术", amount: "15g", type: "herb" },
            { name: "薏米", amount: "30g", type: "herb" },
            { name: "陈皮", amount: "6g", type: "herb" },
            { name: "瘦肉", amount: "250g", type: "food" }
        ],
        steps: [
            "药材洗净浸泡",
            "瘦肉切块焯水",
            "所有材料入锅加水",
            "大火煮沸转小火",
            "煲1.5小时",
            "调味出锅"
        ],
        functions: "健脾祛湿，理气和中",
        tips: "春夏潮湿季节适合饮用",
        cookingTime: "100分钟",
        difficulty: "简单",
        imageUrl: "/images/recipes/qushijianpitang.jpg"
    },

    // === 粥品类 - 补充 ===
    {
        name: "南瓜小米粥",
        pinyin: "nanguaxiaomizhou",
        category: "粥品",
        targetConstitution: ["气虚质", "脾虚质"],
        ingredients: [
            { name: "南瓜", amount: "200g", type: "food" },
            { name: "小米", amount: "100g", type: "food" },
            { name: "冰糖", amount: "少许", type: "seasoning" }
        ],
        steps: [
            "南瓜去皮切小块",
            "小米淘洗干净",
            "锅中加水，放入小米和南瓜",
            "大火煮沸转小火慢熬",
            "熬至南瓜软烂，小米开花",
            "加少许冰糖调味"
        ],
        functions: "健脾和胃，补中益气，养胃护胃",
        tips: "早餐食用养胃效果最佳",
        cookingTime: "40分钟",
        difficulty: "简单",
        imageUrl: "/images/recipes/nanguaxiaomizhou.jpg"
    },
    {
        name: "八宝粥",
        pinyin: "babaozhou",
        category: "粥品",
        targetConstitution: ["气虚质", "血虚质", "平和质"],
        ingredients: [
            { name: "糯米", amount: "50g", type: "food" },
            { name: "红豆", amount: "30g", type: "food" },
            { name: "花生", amount: "20g", type: "food" },
            { name: "莲子", amount: "20g", type: "food" },
            { name: "桂圆", amount: "15g", type: "food" },
            { name: "红枣", amount: "5颗", type: "food" },
            { name: "冰糖", amount: "适量", type: "seasoning" }
        ],
        steps: [
            "红豆、花生、莲子提前浸泡4小时",
            "所有材料洗净入锅",
            "加足量水大火煮沸",
            "转小火慢煮1.5小时",
            "加冰糖调味即可"
        ],
        functions: "补益气血，健脾养胃，滋阴补肾",
        tips: "冬季暖身佳品，老少皆宜",
        cookingTime: "100分钟",
        difficulty: "简单",
        imageUrl: "/images/recipes/babaozhou.jpg"
    },

    // === 茶饮类 - 补充 ===
    {
        name: "柠檬蜂蜜水",
        pinyin: "ningmengfengmishui",
        category: "茶饮",
        targetConstitution: ["平和质", "阴虚质"],
        ingredients: [
            { name: "柠檬", amount: "2片", type: "food" },
            { name: "蜂蜜", amount: "1勺", type: "food" },
            { name: "温水", amount: "300ml", type: "food" }
        ],
        steps: [
            "柠檬切片",
            "放入杯中",
            "加入约40度温水",
            "待水温降至适口时加蜂蜜",
            "搅拌均匀即可饮用"
        ],
        functions: "美白养颜，润肠通便，生津止渴",
        tips: "蜂蜜不能用开水冲泡，会破坏营养",
        cookingTime: "5分钟",
        difficulty: "简单",
        imageUrl: "/images/recipes/ningmengfengmishui.jpg"
    },
    {
        name: "红枣桂圆茶",
        pinyin: "hongzaoguiyuancha",
        category: "茶饮",
        targetConstitution: ["血虚质", "气虚质"],
        ingredients: [
            { name: "红枣", amount: "5颗", type: "food" },
            { name: "桂圆", amount: "10颗", type: "food" },
            { name: "枸杞", amount: "10g", type: "herb" },
            { name: "红糖", amount: "适量", type: "seasoning" }
        ],
        steps: [
            "红枣去核切开",
            "桂圆剥壳",
            "所有材料放入养生壶",
            "加水煮沸后转小火煮15分钟",
            "加红糖调味"
        ],
        functions: "补血养颜，安神助眠",
        tips: "女性经期后饮用效果更佳",
        cookingTime: "20分钟",
        difficulty: "简单",
        imageUrl: "/images/recipes/hongzaoguiyuancha.jpg"
    },
    {
        name: "薄荷柠檬茶",
        pinyin: "bohenigmengcha",
        category: "茶饮",
        targetConstitution: ["湿热质", "气郁质"],
        ingredients: [
            { name: "薄荷叶", amount: "10g", type: "herb" },
            { name: "柠檬", amount: "2片", type: "food" },
            { name: "蜂蜜", amount: "适量", type: "food" }
        ],
        steps: [
            "薄荷叶洗净",
            "放入杯中用热水冲泡",
            "待稍凉后加入柠檬片",
            "加蜂蜜调味即可"
        ],
        functions: "疏肝解郁，清热解暑，提神醒脑",
        tips: "夏季冰镇饮用更清爽",
        cookingTime: "10分钟",
        difficulty: "简单",
        imageUrl: "/images/recipes/bohenigmengcha.jpg"
    }
];

// 合并并保存
const updated = [...recipes, ...newRecipes];
fs.writeFileSync('./src/data/recipes.json', JSON.stringify(updated, null, 4), 'utf8');

console.log(`Added ${newRecipes.length} new recipes`);
console.log(`Total recipes: ${updated.length}`);

// 统计
const cats = {};
updated.forEach(r => { cats[r.category] = (cats[r.category] || 0) + 1 });
console.log('By category:', cats);
