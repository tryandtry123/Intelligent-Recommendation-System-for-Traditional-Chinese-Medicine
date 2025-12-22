const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
    id: {
        type: Number,
        required: true,
        unique: true
    },
    question: {
        type: String,
        required: true
    },
    constitutionType: {
        type: String,
        required: true,
        enum: ['平和质', '气虚质', '阳虚质', '阴虚质', '痰湿质', '湿热质', '血瘀质', '气郁质', '特禀质']
    },
    weight: {
        type: Number,
        default: 1.0
    },
    options: [{
        value: Number,
        label: String
    }]
}, {
    timestamps: true
});

module.exports = mongoose.model('Question', questionSchema);
