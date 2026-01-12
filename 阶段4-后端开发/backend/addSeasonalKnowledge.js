const fs = require('fs');

const solarTerms = JSON.parse(fs.readFileSync('./src/data/solarTerms.json', 'utf8'));
const knowledge = JSON.parse(fs.readFileSync('./src/data/knowledge.json', 'utf8'));

const seasonalArticles = solarTerms.map((term, index) => ({
    title: `${term.name}节气药膳`,
    pinyin: `${term.pinyin}jieqiyaoshan`,
    category: '时令药膳',
    seasonalTerm: term.name,
    summary: `${term.name}时节，${term.advice.substring(0, 50)}...推荐食用${term.foods.slice(0, 2).join('、')}等食材进行调养。`,
    content: `<h2>${term.name}养生要点</h2>
<p>${term.advice}</p>

<h3>推荐食材</h3>
<ul>
${term.foods.map(f => `    <li><b>${f}：</b>时令佳品，符合节气特点，有助于顺应自然、调养身体。</li>`).join('\n')}
</ul>

<h3>饮食原则</h3>
<p>顺应${term.name}节气特点，调整饮食结构，选择应季食材，达到天人合一的养生效果。建议多食用本节气推荐的食材，配合适当的烹饪方法，既美味又养生。</p>

<h3>养生建议</h3>
<p>除了饮食调理，还应注意作息规律，适当运动，保持心情舒畅，全方位调养身心健康。</p>`,
    imageUrl: `/images/knowledge/seasonal/${term.pinyin}.png`,
    tags: ['时令养生', '药膳', term.name, '二十四节气'],
    difficulty: '入门',
    readTime: 6,
    sortOrder: 40 - index,
    viewCount: 0
}));

const updated = [...knowledge, ...seasonalArticles];
fs.writeFileSync('./src/data/knowledge.json', JSON.stringify(updated, null, 4), 'utf8');

console.log(`Successfully added ${seasonalArticles.length} seasonal articles`);
console.log(`Total articles: ${updated.length}`);
console.log('Updated knowledge.json');
