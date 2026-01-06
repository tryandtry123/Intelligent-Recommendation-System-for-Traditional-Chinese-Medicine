const solarTermsData = require('../data/solarTerms.json');

/**
 * Get the solar term for a specific date.
 * This is a simplified implementation that uses approximate dates.
 * For a production system, a more precise astronomical calculation or library would be better.
 * @param {Date} date 
 * @returns {Object} The solar term object
 */
function getSolarTerm(date) {
    const month = date.getMonth() + 1;
    const day = date.getDate();

    // Simple lookup based on the approximate date in the JSON
    // We find the term that is closest to the current date but not in the future (or closest overall)
    // Actually, let's just find the term that started most recently.

    let currentTerm = solarTermsData[solarTermsData.length - 1]; // Default to last one (Dahan) if early year

    // Convert current date to a comparable number (Month * 100 + Day)
    const dateNum = month * 100 + day;

    for (let i = 0; i < solarTermsData.length; i++) {
        const term = solarTermsData[i];
        const [termMonth, termDay] = term.date_approx.split('-').map(Number);
        const termDateNum = termMonth * 100 + termDay;

        if (dateNum >= termDateNum) {
            currentTerm = term;
        } else {
            // Since terms are ordered chronologically, once we pass the date, the previous one was the current one.
            break;
        }
    }

    // Special case for early January (before Xiaohan), it should be Dongzhi from previous year, 
    // but our logic above might pick Dahan if we loop through. 
    // Actually, if dateNum is smaller than the first term (Lichun 2-4), currentTerm will remain the last initialized value.
    // We initialized with Dahan (1-20) which is wrong if we are in early Jan.
    // If we are before 1-6 (Xiaohan), we are technically in Dongzhi.
    // Let's refine:
    // Sort terms by date just in case (they are already sorted in JSON starting from Feb)
    // The JSON starts with Lichun (Feb).

    // If date is Jan 1, dateNum = 101. Lichun is 204. Loop won't update currentTerm.
    // So currentTerm needs to be Dahan? No, Dahan is Jan 20.
    // If Jan 1, it's before Xiaohan (Jan 6). So it's Dongzhi.
    // If Jan 10, it's Xiaohan.

    // Let's handle the year wrap around properly.
    // The standard solar term order usually starts from Lichun (Spring).

    // Let's try to find the term with the smallest positive difference (past date).

    // Re-evaluating logic:
    // We want the term T where T.date <= current.date and (T+1).date > current.date

    // Let's map all terms to a number M*100 + D
    const termsWithNum = solarTermsData.map(t => {
        const [m, d] = t.date_approx.split('-').map(Number);
        return { ...t, num: m * 100 + d };
    });

    // Sort by date (Lichun 204 ... Dahan 120 -> wait Dahan is 120? No 1-20 is 120)
    // The JSON order is Lichun(2) ... Dongzhi(12), Xiaohan(1), Dahan(1).
    // We should sort them by month/day to be linear.

    termsWithNum.sort((a, b) => a.num - b.num);

    // Now they are sorted: Xiaohan(106), Dahan(120), Lichun(204) ... Dongzhi(1222)

    let foundTerm = termsWithNum[termsWithNum.length - 1]; // Default to Dongzhi (end of year)

    for (let i = 0; i < termsWithNum.length; i++) {
        if (dateNum >= termsWithNum[i].num) {
            foundTerm = termsWithNum[i];
        } else {
            break;
        }
    }

    return foundTerm;
}

module.exports = { getSolarTerm };
