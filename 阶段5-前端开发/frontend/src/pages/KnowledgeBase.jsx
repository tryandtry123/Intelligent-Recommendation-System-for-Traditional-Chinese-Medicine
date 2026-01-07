import { useState, useEffect } from 'react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const KnowledgeBase = () => {
    const [articles, setArticles] = useState([]);
    const [categories, setCategories] = useState([]);
    const [selectedCategory, setSelectedCategory] = useState('all');
    const [selectedArticle, setSelectedArticle] = useState(null);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');

    // 分类图标映射
    const categoryIcons = {
        '基础理论': '📖',
        '诊断方法': '🔍',
        '体质养生': '🧘',
        '经络穴位': '📍',
        '养生保健': '🌿',
        '其他': '📚'
    };

    // 获取分类
    useEffect(() => {
        const fetchCategories = async () => {
            try {
                const res = await fetch(`${API_URL}/api/knowledge/categories`);
                const data = await res.json();
                if (data.success) {
                    setCategories(data.data);
                }
            } catch (error) {
                console.error('获取分类失败:', error);
            }
        };
        fetchCategories();
    }, []);

    // 获取文章列表
    useEffect(() => {
        const fetchArticles = async () => {
            setLoading(true);
            try {
                let url = `${API_URL}/api/knowledge`;
                const params = new URLSearchParams();
                if (selectedCategory !== 'all') {
                    params.append('category', selectedCategory);
                }
                if (searchQuery) {
                    params.append('search', searchQuery);
                }
                if (params.toString()) {
                    url += `?${params.toString()}`;
                }

                const res = await fetch(url);
                const data = await res.json();
                if (data.success) {
                    setArticles(data.data);
                }
            } catch (error) {
                console.error('获取文章失败:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchArticles();
    }, [selectedCategory, searchQuery]);

    // 获取文章详情
    const fetchArticleDetail = async (id) => {
        try {
            const res = await fetch(`${API_URL}/api/knowledge/${id}`);
            const data = await res.json();
            if (data.success) {
                setSelectedArticle(data.data);
            }
        } catch (error) {
            console.error('获取文章详情失败:', error);
        }
    };

    // 难度颜色
    const getDifficultyColor = (difficulty) => {
        switch (difficulty) {
            case '入门': return '#52c41a';
            case '进阶': return '#faad14';
            case '专业': return '#f5222d';
            default: return '#1890ff';
        }
    };

    return (
        <div style={styles.container}>
            {/* 页面标题 */}
            <div style={styles.header}>
                <h1 style={styles.title}>📚 中医科普知识库</h1>
                <p style={styles.subtitle}>学习中医基础知识，了解传统养生智慧</p>
            </div>

            {/* 搜索栏 */}
            <div style={styles.searchBar}>
                <input
                    type="text"
                    placeholder="搜索文章..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={styles.searchInput}
                />
            </div>

            {/* 分类标签 */}
            <div style={styles.categoryTabs}>
                <button
                    style={{
                        ...styles.categoryTab,
                        ...(selectedCategory === 'all' ? styles.categoryTabActive : {})
                    }}
                    onClick={() => setSelectedCategory('all')}
                >
                    📋 全部
                </button>
                {categories.map(cat => (
                    <button
                        key={cat.name}
                        style={{
                            ...styles.categoryTab,
                            ...(selectedCategory === cat.name ? styles.categoryTabActive : {})
                        }}
                        onClick={() => setSelectedCategory(cat.name)}
                    >
                        {cat.icon || categoryIcons[cat.name]} {cat.name}
                    </button>
                ))}
            </div>

            {/* 文章列表 */}
            {loading ? (
                <div style={styles.loading}>加载中...</div>
            ) : (
                <div style={styles.articleGrid}>
                    {articles.length === 0 ? (
                        <div style={styles.noData}>暂无相关文章</div>
                    ) : (
                        articles.map(article => (
                            <div
                                key={article._id}
                                style={styles.articleCard}
                                onClick={() => fetchArticleDetail(article._id)}
                            >
                                <div style={styles.cardHeader}>
                                    <span style={styles.category}>
                                        {categoryIcons[article.category]} {article.category}
                                    </span>
                                    <span style={{
                                        ...styles.difficulty,
                                        backgroundColor: getDifficultyColor(article.difficulty)
                                    }}>
                                        {article.difficulty}
                                    </span>
                                </div>
                                <h3 style={styles.articleTitle}>{article.title}</h3>
                                <p style={styles.articleSummary}>{article.summary}</p>
                                <div style={styles.cardFooter}>
                                    <span style={styles.readTime}>⏱ {article.readTime}分钟</span>
                                    <span style={styles.viewCount}>👁 {article.viewCount || 0}</span>
                                </div>
                                {article.tags && (
                                    <div style={styles.tags}>
                                        {article.tags.slice(0, 3).map(tag => (
                                            <span key={tag} style={styles.tag}>{tag}</span>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))
                    )}
                </div>
            )}

            {/* 文章详情模态框 */}
            {selectedArticle && (
                <div style={styles.modal} onClick={() => setSelectedArticle(null)}>
                    <div style={styles.modalContent} onClick={e => e.stopPropagation()}>
                        <button
                            style={styles.closeBtn}
                            onClick={() => setSelectedArticle(null)}
                        >
                            ✕
                        </button>
                        <div style={styles.modalHeader}>
                            <span style={styles.modalCategory}>
                                {categoryIcons[selectedArticle.category]} {selectedArticle.category}
                            </span>
                            <span style={{
                                ...styles.difficulty,
                                backgroundColor: getDifficultyColor(selectedArticle.difficulty)
                            }}>
                                {selectedArticle.difficulty}
                            </span>
                        </div>
                        <h2 style={styles.modalTitle}>{selectedArticle.title}</h2>
                        <div style={styles.modalMeta}>
                            <span>⏱ 阅读时间：{selectedArticle.readTime}分钟</span>
                            <span>👁 阅读次数：{selectedArticle.viewCount}</span>
                        </div>
                        <div
                            style={styles.articleContent}
                            dangerouslySetInnerHTML={{ __html: selectedArticle.content }}
                        />
                        {selectedArticle.tags && (
                            <div style={styles.modalTags}>
                                {selectedArticle.tags.map(tag => (
                                    <span key={tag} style={styles.tag}>{tag}</span>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

const styles = {
    container: {
        padding: '20px',
        maxWidth: '1200px',
        margin: '0 auto'
    },
    header: {
        textAlign: 'center',
        marginBottom: '30px'
    },
    title: {
        fontSize: '2rem',
        color: '#1a365d',
        marginBottom: '10px'
    },
    subtitle: {
        color: '#666',
        fontSize: '1rem'
    },
    searchBar: {
        marginBottom: '20px'
    },
    searchInput: {
        width: '100%',
        padding: '12px 20px',
        fontSize: '1rem',
        border: '2px solid #e2e8f0',
        borderRadius: '25px',
        outline: 'none',
        transition: 'border-color 0.3s'
    },
    categoryTabs: {
        display: 'flex',
        flexWrap: 'wrap',
        gap: '10px',
        marginBottom: '25px',
        justifyContent: 'center'
    },
    categoryTab: {
        padding: '10px 20px',
        border: 'none',
        borderRadius: '20px',
        backgroundColor: '#f1f5f9',
        color: '#475569',
        cursor: 'pointer',
        transition: 'all 0.3s',
        fontSize: '0.9rem',
        fontWeight: '500'
    },
    categoryTabActive: {
        backgroundColor: '#3b82f6',
        color: 'white'
    },
    articleGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
        gap: '20px'
    },
    articleCard: {
        backgroundColor: 'white',
        borderRadius: '12px',
        padding: '20px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
        cursor: 'pointer',
        transition: 'transform 0.2s, box-shadow 0.2s'
    },
    cardHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '12px'
    },
    category: {
        color: '#64748b',
        fontSize: '0.85rem'
    },
    difficulty: {
        padding: '4px 10px',
        borderRadius: '12px',
        color: 'white',
        fontSize: '0.75rem',
        fontWeight: '600'
    },
    articleTitle: {
        fontSize: '1.2rem',
        color: '#1e293b',
        marginBottom: '10px'
    },
    articleSummary: {
        color: '#64748b',
        fontSize: '0.9rem',
        lineHeight: '1.6',
        marginBottom: '15px',
        display: '-webkit-box',
        WebkitLineClamp: 3,
        WebkitBoxOrient: 'vertical',
        overflow: 'hidden'
    },
    cardFooter: {
        display: 'flex',
        gap: '15px',
        color: '#94a3b8',
        fontSize: '0.85rem',
        marginBottom: '10px'
    },
    readTime: {},
    viewCount: {},
    tags: {
        display: 'flex',
        flexWrap: 'wrap',
        gap: '8px'
    },
    tag: {
        padding: '4px 10px',
        backgroundColor: '#f1f5f9',
        borderRadius: '12px',
        fontSize: '0.75rem',
        color: '#64748b'
    },
    loading: {
        textAlign: 'center',
        padding: '40px',
        color: '#64748b'
    },
    noData: {
        textAlign: 'center',
        padding: '40px',
        color: '#94a3b8',
        gridColumn: '1 / -1'
    },
    modal: {
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: '20px'
    },
    modalContent: {
        backgroundColor: 'white',
        borderRadius: '16px',
        padding: '30px',
        maxWidth: '800px',
        maxHeight: '85vh',
        overflow: 'auto',
        position: 'relative',
        width: '100%'
    },
    closeBtn: {
        position: 'absolute',
        top: '15px',
        right: '15px',
        background: 'none',
        border: 'none',
        fontSize: '1.5rem',
        cursor: 'pointer',
        color: '#94a3b8'
    },
    modalHeader: {
        display: 'flex',
        gap: '15px',
        alignItems: 'center',
        marginBottom: '15px'
    },
    modalCategory: {
        color: '#64748b',
        fontSize: '0.9rem'
    },
    modalTitle: {
        fontSize: '1.8rem',
        color: '#1e293b',
        marginBottom: '15px'
    },
    modalMeta: {
        display: 'flex',
        gap: '20px',
        color: '#94a3b8',
        fontSize: '0.9rem',
        marginBottom: '25px',
        paddingBottom: '15px',
        borderBottom: '1px solid #e2e8f0'
    },
    articleContent: {
        lineHeight: '1.8',
        color: '#334155',
        fontSize: '1rem'
    },
    modalTags: {
        display: 'flex',
        flexWrap: 'wrap',
        gap: '8px',
        marginTop: '25px',
        paddingTop: '15px',
        borderTop: '1px solid #e2e8f0'
    }
};

export default KnowledgeBase;
