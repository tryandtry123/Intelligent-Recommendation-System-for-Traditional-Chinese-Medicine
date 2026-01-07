import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Clock, Flame, Utensils, BookOpen, Heart, Info } from 'lucide-react';

const RecipeModal = ({ recipe, onClose }) => {
    if (!recipe) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-8">
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={onClose}
                className="absolute inset-0 bg-stone-900/60 backdrop-blur-sm"
            />

            <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden relative z-10 flex flex-col font-serif"
            >
                {/* Header Image/Banner */}
                <div className="h-48 md:h-64 bg-stone-100 relative overflow-hidden shrink-0">
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent z-10"></div>
                    <div className="absolute inset-0 flex items-center justify-center text-8xl opacity-20 grayscale">
                        🍲
                    </div>
                    <button
                        onClick={onClose}
                        className="absolute top-6 right-6 p-2 bg-white/20 hover:bg-white/40 backdrop-blur-md rounded-full text-white transition-all z-30"
                    >
                        <X className="w-6 h-6" />
                    </button>

                    <div className="absolute bottom-8 left-8 right-8 z-20">
                        <div className="flex items-center gap-3 mb-2">
                            <span className="px-3 py-1 bg-emerald-600 text-white text-xs rounded-full font-sans">
                                {recipe.category}
                            </span>
                            <div className="flex items-center gap-4 text-white/80 text-xs font-sans">
                                <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {recipe.cookingTime}</span>
                                <span className="flex items-center gap-1"><Flame className="w-3 h-3" /> {recipe.difficulty}</span>
                            </div>
                        </div>
                        <h2 className="text-3xl md:text-4xl font-bold text-white tracking-wide">{recipe.name}</h2>
                    </div>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-8 md:p-12 space-y-10">
                    {/* Functions & Tips */}
                    <div className="grid md:grid-cols-2 gap-6">
                        <div className="bg-emerald-50/50 p-6 rounded-3xl border border-emerald-100">
                            <h3 className="text-lg font-bold text-emerald-800 mb-3 flex items-center gap-2">
                                <Heart className="w-5 h-5" /> 功效作用
                            </h3>
                            <p className="text-stone-700 leading-relaxed text-sm">
                                {recipe.functions}
                            </p>
                        </div>
                        <div className="bg-amber-50/50 p-6 rounded-3xl border border-amber-100">
                            <h3 className="text-lg font-bold text-amber-800 mb-3 flex items-center gap-2">
                                <Info className="w-5 h-5" /> 温馨提示
                            </h3>
                            <p className="text-stone-700 leading-relaxed text-sm">
                                {recipe.tips}
                            </p>
                        </div>
                    </div>

                    {/* Ingredients */}
                    <div>
                        <h3 className="text-xl font-bold text-stone-800 mb-6 flex items-center gap-2">
                            <Utensils className="w-6 h-6 text-emerald-600" /> 食材清单
                        </h3>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                            {recipe.ingredients.map((ing, idx) => (
                                <div key={idx} className="p-4 bg-stone-50 rounded-2xl border border-stone-100 group hover:border-emerald-200 transition-colors">
                                    <div className="text-stone-800 font-bold mb-1">{ing.name}</div>
                                    <div className="text-stone-500 text-xs font-sans">{ing.amount}</div>
                                    <div className="mt-2">
                                        <span className={`text-[10px] px-2 py-0.5 rounded-md ${ing.type === 'herb' ? 'bg-emerald-100 text-emerald-700' :
                                                ing.type === 'food' ? 'bg-blue-100 text-blue-700' : 'bg-stone-200 text-stone-600'
                                            }`}>
                                            {ing.type === 'herb' ? '药材' : ing.type === 'food' ? '食材' : '调料'}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Steps */}
                    <div>
                        <h3 className="text-xl font-bold text-stone-800 mb-6 flex items-center gap-2">
                            <BookOpen className="w-6 h-6 text-emerald-600" /> 烹饪步骤
                        </h3>
                        <div className="space-y-6">
                            {recipe.steps.map((step, idx) => (
                                <div key={idx} className="flex gap-6 group">
                                    <div className="shrink-0 w-10 h-10 rounded-full bg-stone-100 text-stone-400 flex items-center justify-center font-bold font-sans group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                                        {idx + 1}
                                    </div>
                                    <div className="pt-2 text-stone-700 leading-relaxed border-b border-stone-50 pb-6 flex-1 group-last:border-0">
                                        {step}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="p-6 bg-stone-50 border-t border-stone-100 text-center shrink-0">
                    <p className="text-stone-400 text-xs">
                        适宜体质：{recipe.targetConstitution.join('、')}
                    </p>
                </div>
            </motion.div>
        </div>
    );
};

export default RecipeModal;
