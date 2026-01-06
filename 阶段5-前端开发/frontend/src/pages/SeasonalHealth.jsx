import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

const SeasonalHealth = () => {
    const [seasonalData, setSeasonalData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchSeasonalData = async () => {
            try {
                const response = await fetch(`${import.meta.env.VITE_API_URL}/seasonal/current`);
                if (!response.ok) {
                    throw new Error('Failed to fetch seasonal data');
                }
                const data = await response.json();
                setSeasonalData(data);
            } catch (err) {
                console.error(err);
                setError('无法获取节气信息');
            } finally {
                setLoading(false);
            }
        };

        fetchSeasonalData();
    }, []);

    if (loading) {
        return (
            <div className="flex justify-center items-center min-h-screen bg-stone-50">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-stone-600"></div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex justify-center items-center min-h-screen bg-stone-50 text-red-600">
                {error}
            </div>
        );
    }

    const { date, solarTerm } = seasonalData;

    return (
        <div className="min-h-screen bg-stone-50 py-12 px-4 sm:px-6 lg:px-8 font-serif">
            <div className="max-w-3xl mx-auto">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    className="bg-white rounded-2xl shadow-xl overflow-hidden border border-stone-200"
                >
                    <div className="bg-stone-800 text-white p-8 text-center relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-full h-full opacity-10 bg-[url('https://www.toptal.com/designers/subtlepatterns/uploads/chinese_style.png')]"></div>
                        <h1 className="text-4xl font-bold mb-2 relative z-10">{solarTerm.name}</h1>
                        <p className="text-stone-300 relative z-10">{date}</p>
                        <div className="mt-4 text-6xl opacity-20 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 pointer-events-none">
                            {solarTerm.name}
                        </div>
                    </div>

                    <div className="p-8 space-y-8">
                        <section>
                            <h2 className="text-2xl font-bold text-stone-800 mb-4 flex items-center">
                                <span className="text-3xl mr-2">📅</span> 节气养生建议
                            </h2>
                            <p className="text-lg text-stone-600 leading-relaxed bg-stone-50 p-6 rounded-lg border-l-4 border-stone-400">
                                {solarTerm.advice}
                            </p>
                        </section>

                        <section>
                            <h2 className="text-2xl font-bold text-stone-800 mb-4 flex items-center">
                                <span className="text-3xl mr-2">🍲</span> 宜吃食物
                            </h2>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                {solarTerm.foods.map((food, index) => (
                                    <motion.div
                                        key={index}
                                        whileHover={{ scale: 1.05 }}
                                        className="bg-green-50 p-4 rounded-xl text-center border border-green-100 shadow-sm"
                                    >
                                        <span className="text-lg font-medium text-green-800">{food}</span>
                                    </motion.div>
                                ))}
                            </div>
                        </section>
                    </div>
                </motion.div>
            </div>
        </div>
    );
};

export default SeasonalHealth;
