const { getSolarTerm } = require('../utils/dateUtils');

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
