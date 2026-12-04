let mongoose = require('mongoose');

let itemSchema = mongoose.Schema({
    name: {
        type: String,
        trim: true,
        required: true,
        maxlength: 100
    },
    type: {
        type: String,
        enum: ['Lost', 'Found'],
        required: true
    },
    location: {
        type: String,
        trim: true,
        required: true,
        maxlength: 150
    },
    date: {
        type: String,
        default: ''
    },
    description: {
        type: String,
        trim: true,
        required: true,
        maxlength: 1000
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Item', itemSchema);
