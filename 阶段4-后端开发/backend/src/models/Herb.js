const mongoose = require('mongoose');

const herbSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Herb name is required'],
        unique: true,
        trim: true
    },
    pinyin: {
        type: String,
        required: [true, 'Pinyin is required'],
        trim: true,
        lowercase: true
    },
    alias: [{
        type: String,
        trim: true
    }],
    properties: {
        type: String,
        required: [true, 'Properties are required'],
        enum: ['温', '寒', '热', '凉', '平', '微温', '微寒', '微凉', '大热', '大寒']
    },
    taste: {
        type: String,
        required: [true, 'Taste is required']
    },
    meridians: [{
        type: String,
        required: true
    }],
    functions: {
        type: String,
        required: [true, 'Functions are required']
    },
    indications: {
        type: String,
        required: [true, 'Indications are required']
    },
    dosage: {
        type: String,
        required: [true, 'Dosage is required']
    },
    contraindications: {
        type: String,
        default: ''
    },
    imageUrl: {
        type: String,
        default: ''
    },
    description: {
        type: String,
        default: ''
    },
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

// Indexes are automatically created from schema definitions (unique: true)

module.exports = mongoose.model('Herb', herbSchema);
