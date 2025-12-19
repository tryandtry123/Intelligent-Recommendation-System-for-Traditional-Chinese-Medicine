import React from 'react';
import { motion } from 'framer-motion';
import { X, Tag } from 'lucide-react';

const PrescriptionModal = ({ prescription, onClose }) => {
    if (!prescription) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={onClose}
                className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />

            <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto relative z-10"
            >
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors"
                >
                    <X className="w-5 h-5" />
                </button>

                <div className="p-8">
                    <div className="text-center mb-8 border-b border-gray-100 pb-6">
                        <h2 className="text-3xl font-bold text-primary mb-2">{prescription.name}</h2>
                        <p className="text-gray-500">出处：{prescription.source}</p>
                    </div>

                    <div className="grid md:grid-cols-2 gap-8 mb-8">
                        <div className="bg-green-50 p-5 rounded-xl">
                            <h3 className="font-bold text-green-800 mb-3 flex items-center">
                                <Tag className="w-4 h-4 mr-2" />
                                功效
                            </h3>
                            <p className="text-green-900 font-medium text-lg">{prescription.functions}</p>
                        </div>
                        <div className="bg-blue-50 p-5 rounded-xl">
                            <h3 className="font-bold text-blue-800 mb-3 flex items-center">
                                <Tag className="w-4 h-4 mr-2" />
                                主治
                            </h3>
                            <div className="flex flex-wrap gap-2">
                                {prescription.indications.map((ind, i) => (
                                    <span key={i} className="bg-white text-blue-700 px-3 py-1 rounded-full text-sm shadow-sm">
                                        {ind}
                                    </span>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="mb-8">
                        <h3 className="text-xl font-bold text-gray-800 mb-4 border-l-4 border-primary pl-3">
                            方剂组成 (君臣佐使)
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {prescription.composition.map((item, i) => (
                                <div key={i} className="flex items-center p-3 border border-gray-100 rounded-lg hover:shadow-md transition-shadow">
                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold mr-3 shrink-0
                  ${item.role === '君药' ? 'bg-red-100 text-red-600' :
                                            item.role === '臣药' ? 'bg-orange-100 text-orange-600' :
                                                item.role === '佐药' ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-600'
                                        }`}>
                                        {item.role || '药'}
                                    </div>
                                    <div>
                                        <div className="font-bold text-gray-800">{item.herbName}</div>
                                        <div className="text-xs text-gray-500">{item.dosage}</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-4 text-sm text-gray-600 bg-gray-50 p-6 rounded-xl">
                        <div>
                            <span className="font-bold text-gray-800">用法：</span>
                            {prescription.usage}
                        </div>
                        {prescription.cautions && (
                            <div>
                                <span className="font-bold text-red-600">禁忌：</span>
                                {prescription.cautions}
                            </div>
                        )}
                        {prescription.targetConstitution && prescription.targetConstitution.length > 0 && (
                            <div>
                                <span className="font-bold text-gray-800">适宜体质：</span>
                                {prescription.targetConstitution.join('、')}
                            </div>
                        )}
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

export default PrescriptionModal;
