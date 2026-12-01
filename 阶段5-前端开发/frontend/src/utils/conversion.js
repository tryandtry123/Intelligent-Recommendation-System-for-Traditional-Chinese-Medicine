/**
 * 商业转化与问诊导流工具函数
 *
 * 统一封装从智能辨证、方剂详情、节气养生、药膳食疗跳转至名医问诊/下单页的 URL 构建与主诉预填逻辑，
 * 避免各页面重复拼接查询参数。
 */

export const SOURCE_LABELS = {
    doctors: '名医问诊',
    recommend: '智能辨证推荐',
    prescription: '方剂详情解析',
    seasonal: '二十四节气养生',
    recipe: '药膳食疗',
    direct: '直接发起'
};

/**
 * 构建带转化上下文的名医列表页链接
 */
export const buildDoctorsConversionUrl = ({
    specialty = '',
    constitution = '',
    symptoms = '',
    context = '',
    source = 'doctors'
} = {}) => {
    const params = new URLSearchParams();
    if (specialty) params.set('specialty', specialty);
    if (constitution) params.set('constitution', constitution);
    if (Array.isArray(symptoms) && symptoms.length > 0) {
        params.set('symptoms', symptoms.join('、'));
    } else if (typeof symptoms === 'string' && symptoms.trim()) {
        params.set('symptoms', symptoms.trim());
    }
    if (context) params.set('context', context);
    if (source) params.set('source', source);

    const qs = params.toString();
    return qs ? `/doctors?${qs}` : '/doctors';
};

/**
 * 构建前往新建问诊/下单页的链接
 */
export const buildConsultationStartUrl = (
    doctorId,
    { constitution = '', symptoms = '', context = '', source = 'doctors', orderId = '' } = {}
) => {
    const params = new URLSearchParams();
    if (doctorId) params.set('doctorId', doctorId);
    if (orderId) params.set('orderId', orderId);
    if (constitution) params.set('constitution', constitution);
    if (symptoms) params.set('symptoms', symptoms);
    if (context) params.set('context', context);
    if (source) params.set('source', source);
    return `/consultation/new?${params.toString()}`;
};

/**
 * 根据携带的体质、症状与参考上下文生成结构化主诉预填文本
 */
export const formatConsultationPrefill = ({ constitution = '', symptoms = '', context = '' } = {}) => {
    const lines = [];
    if (constitution) lines.push(`【体质倾向】${constitution}`);
    if (symptoms) lines.push(`【主要症状】${symptoms}`);
    if (context) lines.push(`【参考内容】${context}`);
    if (lines.length === 0) return '';
    lines.push('【咨询诉求】希望结合我的体质与目前情况，帮我评估调理建议与日常注意事项。');
    return lines.join('\n');
};
