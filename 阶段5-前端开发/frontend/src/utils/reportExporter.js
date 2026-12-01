/**
 * 个人中医调养卷轴高清长图生成工具 (2x Retina Pure HTML5 Canvas Exporter)
 *
 * 采用纯原生 Canvas 绘制古风卷轴排版的 2x Retina 高清长图，无需外部截图库，
 * 避免跨域画布污染与字体截断，支持稳定下载为 .png 长图。
 */

const wrapText = (ctx, text, maxWidth) => {
    const str = String(text || '').trim();
    if (!str) return [];
    const lines = [];
    let current = '';
    for (const ch of str) {
        if (ch === '\n') {
            lines.push(current);
            current = '';
            continue;
        }
        const next = current + ch;
        if (ctx.measureText(next).width > maxWidth && current.length > 0) {
            lines.push(current);
            current = ch;
        } else {
            current = next;
        }
    }
    if (current) lines.push(current);
    return lines;
};

const drawRoundedRect = (ctx, x, y, w, h, r) => {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
};

/**
 * 渲染并返回长图 DataURL ('image/png')
 */
export function renderHealthScrollPng(payload) {
    const {
        holderName = '贵客',
        generatedDate = new Date().toLocaleDateString('zh-CN'),
        solarTerm = '',
        constitution = '平和质',
        principle = '',
        summary = '',
        constitutionScores = [],
        scoresSourceLabel = '',
        tongueReport = null,
        safetyRedlines = [],
        avoidFood = [],
        prescriptions = [],
        recipes = [],
        acupoints = [],
        lifestyleAdvice = [],
        seasonalAdvice = null
    } = payload;

    const width = 820;
    const margin = 44;
    const innerWidth = width - margin * 2;
    const fontSerif = '"Noto Serif SC", "Songti SC", "SimSun", serif';
    const fontSans = '"PingFang SC", "Microsoft YaHei", system-ui, sans-serif';

    // 第一遍排版计算所需总高度
    const measureCanvas = document.createElement('canvas');
    const mctx = measureCanvas.getContext('2d');

    const computeLayout = (ctx, draw = false) => {
        let y = 0;

        // 顶部卷轴轴杆与锦缎横幅
        if (draw) {
            ctx.fillStyle = '#FAF7F0';
            ctx.fillRect(0, 0, width, totalHeight);

            // 宣纸外双金框
            ctx.strokeStyle = 'rgba(196, 145, 82, 0.55)';
            ctx.lineWidth = 2;
            ctx.strokeRect(18, 18, width - 36, totalHeight - 36);
            ctx.strokeStyle = 'rgba(35, 79, 45, 0.22)';
            ctx.lineWidth = 1;
            ctx.strokeRect(25, 25, width - 50, totalHeight - 50);

            // 顶部卷轴装饰头
            const grad = ctx.createLinearGradient(0, 25, width, 200);
            grad.addColorStop(0, '#132D19');
            grad.addColorStop(0.6, '#234F2D');
            grad.addColorStop(1, '#2D6038');
            ctx.fillStyle = grad;
            drawRoundedRect(ctx, margin, 40, innerWidth, 148, 18);
            ctx.fill();
            ctx.strokeStyle = '#E6C79C';
            ctx.lineWidth = 1.5;
            ctx.stroke();

            // 右上红印章：岐黄调养印
            ctx.fillStyle = '#B8332A';
            drawRoundedRect(ctx, width - margin - 68, 56, 48, 48, 8);
            ctx.fill();
            ctx.strokeStyle = '#FCE7C3';
            ctx.lineWidth = 1;
            ctx.strokeRect(width - margin - 64, 60, 40, 40);
            ctx.fillStyle = '#FFFDF7';
            ctx.font = `bold 13px ${fontSerif}`;
            ctx.textAlign = 'center';
            ctx.fillText('岐黄', width - margin - 44, 77);
            ctx.fillText('印记', width - margin - 44, 94);

            // 标题文案
            ctx.textAlign = 'left';
            ctx.fillStyle = '#E6C79C';
            ctx.font = `bold 13px ${fontSans}`;
            ctx.fillText('TCM PERSONALIZED WELLNESS SCROLL · 四诊合参调养档案', margin + 24, 72);

            ctx.fillStyle = '#FFFFFF';
            ctx.font = `bold 30px ${fontSerif}`;
            ctx.fillText('个人中医调养卷轴报告', margin + 24, 114);

            ctx.fillStyle = 'rgba(255,255,255,0.88)';
            ctx.font = `14px ${fontSans}`;
            const metaText = `调养人：${holderName}    |    判定日期：${generatedDate}${solarTerm ? `    |    当前节气：${solarTerm}` : ''}`;
            ctx.fillText(metaText, margin + 24, 152);
        }
        y = 214;

        const drawSectionHeader = (num, title, subtitle) => {
            if (draw) {
                ctx.fillStyle = '#C49152';
                drawRoundedRect(ctx, margin, y, 32, 24, 6);
                ctx.fill();
                ctx.fillStyle = '#FFFFFF';
                ctx.font = `bold 12px ${fontSans}`;
                ctx.textAlign = 'center';
                ctx.fillText(num, margin + 16, y + 16);

                ctx.textAlign = 'left';
                ctx.fillStyle = '#234F2D';
                ctx.font = `bold 19px ${fontSerif}`;
                ctx.fillText(title, margin + 42, y + 18);

                if (subtitle) {
                    ctx.fillStyle = '#9B6C33';
                    ctx.font = `12px ${fontSans}`;
                    ctx.textAlign = 'right';
                    ctx.fillText(subtitle, width - margin, y + 17);
                    ctx.textAlign = 'left';
                }

                ctx.strokeStyle = 'rgba(35, 79, 45, 0.14)';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(margin, y + 30);
                ctx.lineTo(width - margin, y + 30);
                ctx.stroke();
            }
            y += 46;
        };

        // --- 01 体质总纲与九种体质得分 ---
        drawSectionHeader('01', '核心体质与九种倾向评估', scoresSourceLabel);
        ctx.font = `14px ${fontSans}`;
        const summaryLines = wrapText(ctx, `调养原则：${principle || '顺时调和'}。${summary}`, innerWidth - 36);
        const cardH1 = 56 + summaryLines.length * 22 + constitutionScores.length * 26 + 18;
        if (draw) {
            ctx.fillStyle = '#FFFFFF';
            drawRoundedRect(ctx, margin, y, innerWidth, cardH1, 14);
            ctx.fill();
            ctx.strokeStyle = 'rgba(35, 79, 45, 0.14)';
            ctx.stroke();

            ctx.fillStyle = '#234F2D';
            ctx.font = `bold 24px ${fontSerif}`;
            ctx.fillText(`主导体质：${constitution}`, margin + 20, y + 36);

            let ty = y + 62;
            ctx.fillStyle = '#3E4B42';
            ctx.font = `14px ${fontSans}`;
            summaryLines.forEach((line) => {
                ctx.fillText(line, margin + 20, ty);
                ty += 22;
            });

            ty += 8;
            constitutionScores.forEach((item, idx) => {
                const isMain = item.constitution === constitution;
                ctx.fillStyle = isMain ? '#234F2D' : '#5A655D';
                ctx.font = `${isMain ? 'bold ' : ''}13px ${fontSans}`;
                ctx.fillText(item.constitution, margin + 20, ty + 14);

                const barX = margin + 96;
                const barW = innerWidth - 170;
                ctx.fillStyle = '#EFEBE0';
                drawRoundedRect(ctx, barX, ty + 3, barW, 12, 6);
                ctx.fill();

                const fillW = Math.max(8, Math.round((Math.min(100, item.score) / 100) * barW));
                ctx.fillStyle = isMain ? '#234F2D' : idx === 1 ? '#C49152' : '#84A968';
                drawRoundedRect(ctx, barX, ty + 3, fillW, 12, 6);
                ctx.fill();

                ctx.textAlign = 'right';
                ctx.fillStyle = isMain ? '#234F2D' : '#5A655D';
                ctx.fillText(`${item.score} 分`, width - margin - 20, ty + 14);
                ctx.textAlign = 'left';

                ty += 26;
            });
        }
        y += cardH1 + 24;

        // --- 02 AI 望舌自查结论 ---
        drawSectionHeader('02', 'AI 望舌辨证摘要', tongueReport ? '已结合舌象自查' : '待补充望舌');
        const tongueText = tongueReport
            ? `舌质：${tongueReport.observation?.tongueColor || '-'}  |  舌苔：${tongueReport.observation?.coatingColor || '-'}（${tongueReport.observation?.coatingThickness || '适中'}）  |  津润度：${tongueReport.observation?.moisture || '适中'}\n解读：${tongueReport.summary || ''}`
            : '当前暂未关联个人望舌记录。建议前往系统「AI 望舌辨证馆」上传自然光舌面照片或选择样本完成印证。';
        ctx.font = `13.5px ${fontSans}`;
        const tongueLines = wrapText(ctx, tongueText, innerWidth - 36);
        const cardH2 = 24 + tongueLines.length * 22;
        if (draw) {
            ctx.fillStyle = '#FFFFFF';
            drawRoundedRect(ctx, margin, y, innerWidth, cardH2, 14);
            ctx.fill();
            ctx.strokeStyle = 'rgba(196, 145, 82, 0.3)';
            ctx.stroke();

            let ty = y + 28;
            ctx.fillStyle = '#1B241E';
            ctx.font = `13.5px ${fontSans}`;
            tongueLines.forEach((line) => {
                ctx.fillText(line, margin + 18, ty);
                ty += 22;
            });
        }
        y += cardH2 + 24;

        // --- 03 人群安全忌口红线 ---
        drawSectionHeader('03', '安全用药警示与膳食忌口红线', safetyRedlines.length > 0 ? '高优先风控提醒' : '常规饮食忌口');
        const redlineItems = [
            ...safetyRedlines.map((r) => `【${r.title}】${r.detail}`),
            ...(avoidFood.length > 0 ? [`【体质忌口】少食或忌食：${avoidFood.join('、')}`] : [])
        ];
        if (redlineItems.length === 0) {
            redlineItems.push('当前未申报孕期、过敏或基础慢病禁忌，日常遵循辨证食养原则、避免过度生冷辛燥即可。');
        }
        ctx.font = `13.5px ${fontSans}`;
        const redlineLinesList = redlineItems.flatMap((t) => wrapText(ctx, `• ${t}`, innerWidth - 36));
        const cardH3 = 22 + redlineLinesList.length * 22;
        if (draw) {
            ctx.fillStyle = safetyRedlines.length > 0 ? '#FFF5F5' : '#FFFBF2';
            drawRoundedRect(ctx, margin, y, innerWidth, cardH3, 14);
            ctx.fill();
            ctx.strokeStyle = safetyRedlines.length > 0 ? '#F43F5E' : '#C49152';
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.lineWidth = 1;

            let ty = y + 28;
            ctx.fillStyle = safetyRedlines.length > 0 ? '#9F1239' : '#7C4F19';
            ctx.font = `13.5px ${fontSans}`;
            redlineLinesList.forEach((line) => {
                ctx.fillText(line, margin + 18, ty);
                ty += 22;
            });
        }
        y += cardH3 + 24;

        // --- 04 参考经典方剂与推荐药膳清单 ---
        drawSectionHeader('04', '经方参考与药膳食疗清单', '药食同源');
        const formulaItems = [
            ...(prescriptions.slice(0, 2).map((p) => `【参考经方 · ${p.name}】${p.functions || ''}`)),
            ...(recipes.slice(0, 3).map((r) => {
                const ings = (r.ingredients || []).slice(0, 4).map((i) => i.name || i).join('、');
                return `【推荐药膳 · ${r.name}】${r.functions || ''}${ings ? `（食材：${ings}）` : ''}`;
            }))
        ];
        if (formulaItems.length === 0) {
            formulaItems.push('暂无匹配方膳，请结合具体症状前往智能辨证页面获取个性化方案。');
        }
        ctx.font = `13.5px ${fontSans}`;
        const formulaLines = formulaItems.flatMap((t) => wrapText(ctx, t, innerWidth - 36));
        const cardH4 = 24 + formulaLines.length * 22;
        if (draw) {
            ctx.fillStyle = '#FFFFFF';
            drawRoundedRect(ctx, margin, y, innerWidth, cardH4, 14);
            ctx.fill();
            ctx.strokeStyle = 'rgba(35, 79, 45, 0.14)';
            ctx.stroke();

            let ty = y + 28;
            ctx.fillStyle = '#1B241E';
            formulaLines.forEach((line) => {
                ctx.fillText(line, margin + 18, ty);
                ty += 22;
            });
        }
        y += cardH4 + 24;

        // --- 05 经络穴位、起居及二十四节气贴士 ---
        drawSectionHeader('05', '经络保健穴位与四时起居箴言', solarTerm || '顺应四时');
        const tipItems = [
            ...(acupoints.length > 0 ? [`【推荐穴位】${acupoints.join('  ·  ')}`] : []),
            ...(lifestyleAdvice.slice(0, 2).map((l) => `【起居功法】${l}`)),
            ...(seasonalAdvice ? [`【${seasonalAdvice.name || solarTerm}时令】${seasonalAdvice.advice || ''}`] : [])
        ];
        ctx.font = `13.5px ${fontSans}`;
        const tipLines = tipItems.flatMap((t) => wrapText(ctx, t, innerWidth - 36));
        const cardH5 = 24 + tipLines.length * 22;
        if (draw) {
            ctx.fillStyle = '#F3F6F1';
            drawRoundedRect(ctx, margin, y, innerWidth, cardH5, 14);
            ctx.fill();
            ctx.strokeStyle = 'rgba(35, 79, 45, 0.18)';
            ctx.stroke();

            let ty = y + 28;
            ctx.fillStyle = '#17351D';
            tipLines.forEach((line) => {
                ctx.fillText(line, margin + 18, ty);
                ty += 22;
            });
        }
        y += cardH5 + 26;

        // 页脚免责声明与卷轴尾轴
        if (draw) {
            ctx.textAlign = 'center';
            ctx.fillStyle = '#7C857E';
            ctx.font = `12px ${fontSans}`;
            ctx.fillText('岐黄智推 · 中医药智能推荐系统   |   报告仅供养生自查参考，急重症或处方抓药请遵执业医师面诊医嘱', width / 2, y + 12);
            ctx.textAlign = 'left';
        }
        y += 42;

        return y;
    };

    const totalHeight = computeLayout(mctx, false);

    // 第二遍用 2x Retina 尺寸绘制清晰图像
    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = totalHeight * scale;
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);

    computeLayout(ctx, true);

    return canvas.toDataURL('image/png');
}
