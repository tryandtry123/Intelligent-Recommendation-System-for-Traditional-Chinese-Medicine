/**
 * =========================================================================
 *                日期与节气工具类 (Date & Solar Terms Utils)
 * =========================================================================
 * 
 * 【模块职责】
 * 提供中医药系统特有的时间计算功能。
 * 核心功能是计算并返回给定日期所属的“二十四节气”。
 * 
 * 【算法说明】
 * 由于节气在公历中的日期相对固定（误差在1-2天内），本模块采用静态日期映射算法。
 * 1. 将日期转化为有序的线性数值 (Month * 100 + Day)。
 * 2. 在有序的节气数组中执行线性搜索，寻找“小于且最接近”当前数值的节气节点。
 * 3. 处理跨年循环边界，确保 1 月初的日期能正确回溯到上一年的冬至/小寒。
 */

const solarTermsData = require('../data/solarTerms.json');

/**
 * 根据日期获取对应的二十四节气
 * 
 * @param {Date} date 输入日期
 * @returns {Object} 包含条目名、大致日期、养生建议索引的节气对象
 */
function getSolarTerm(date) {
    const month = date.getMonth() + 1;
    const day = date.getDate();

    // 1. 将输入日期转换为可比较的数值 (例如：3月5日 -> 305)
    const dateNum = month * 100 + day;

    // 2. 映射节气数据并提取日期数值
    const termsWithNum = solarTermsData.map(t => {
        const [m, d] = t.date_approx.split('-').map(Number);
        return { ...t, num: m * 100 + d };
    });

    // 3. 按照日期数值升序排列，建立线性时间轴
    // 顺序：小寒(105) -> 大寒(120) -> 立春(204) ... -> 冬至(1222)
    termsWithNum.sort((a, b) => a.num - b.num);

    // 4. 执行插值搜索，寻找当前时刻所属的节气区间
    // 默认初始值为最后一个节气（处理1月初尚未到达小寒的情况，回溯到上一年的冬至）
    let foundTerm = termsWithNum[termsWithNum.length - 1]; 

    for (let i = 0; i < termsWithNum.length; i++) {
        if (dateNum >= termsWithNum[i].num) {
            foundTerm = termsWithNum[i];
        } else {
            // 一旦发现某个节气的开始时间超过了输入日期，说明其前一个节气是当前所属节气
            break;
        }
    }

    return foundTerm;
}

module.exports = { getSolarTerm };
