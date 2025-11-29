const mongoose = require('mongoose');

const prescriptionSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Prescription name is required'],
        unique: true,
        trim: true
    },
    pinyin: {
        type: String,
        required: [true, 'Pinyin is required'],
        trim: true,
        lowercase: true
    },
    category: {
        type: String,
        required: [true, 'Category is required']
    },
    composition: [{
        herb: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Herb'
        },
        herbName: {
            type: String,
            required: true
        },
        dosage: {
            type: String,
            required: true
        },
        role: {
            type: String,
            enum: ['君药', '臣药', '佐药', '使药', '']
        }
    }],
    functions: {
        type: String,
        required: [true, 'Functions are required']
    },
    indications: [{
        type: String,
        required: true
    }],
    source: {
        type: String,
        default: ''
    },
    targetConstitution: [{
        type: String,
        enum: ['平和质', '气虚质', '阳虚质', '阴虚质', '痰湿质', '湿热质', '血瘀质', '血虚质', '气郁质', '特禀质']
    }],
    usage: {
        type: String,
        default: ''
    },
    cautions: {
        type: String,
        default: ''
    },
    modifications: [{
        condition: String,
        herbs: String
    }],
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

// Indexes are automatically created from schema definitions

module.exports = mongoose.model('Prescription', prescriptionSchema);
