const { getSolarTerm } = require('../utils/dateUtils');
const solarTermsData = require('../data/solarTerms.json');

exports.getCurrentSeasonalAdvice = (req, res) => {
    try {
        const today = new Date();
        const solarTerm = getSolarTerm(today);

        res.json({
            date: today.toISOString().split('T')[0],
            solarTerm: solarTerm
        });
    } catch (error) {
        console.error('Error getting seasonal advice:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

exports.getAllSolarTerms = (req, res) => {
    try {
        res.json(solarTermsData);
    } catch (error) {
        console.error('Error getting all solar terms:', error);
        res.status(500).json({ message: 'Server error' });
    }
};
