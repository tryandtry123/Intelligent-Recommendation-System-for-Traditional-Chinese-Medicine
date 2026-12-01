require('dotenv').config();
const mongoose = require('mongoose');
const Herb = require('./models/Herb');
const Prescription = require('./models/Prescription');
const Question = require('./models/Question');
const Knowledge = require('./models/Knowledge');
const Recipe = require('./models/Recipe');

const herbsData = require('./data/herbs.json');
const prescriptionsData = require('./data/prescriptions.json');
const questionsData = require('./data/questions.json');
const knowledgeData = require('./data/knowledge.json');
const recipesData = require('./data/recipes.json');

const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('MongoDB Connected');
    } catch (error) {
        console.error(`Error: ${error.message}`);
        process.exit(1);
    }
};

const importData = async () => {
    try {
        await connectDB();

        // Clear existing data
        console.log('Clearing existing data...');
        await Herb.deleteMany();
        await Prescription.deleteMany();
        await Question.deleteMany();
        await Knowledge.deleteMany();
        await Recipe.deleteMany();
        console.log('Existing data cleared');

        // Import herbs
        console.log('Importing herbs...');
        const importedHerbs = await Herb.insertMany(herbsData);
        console.log(`✓ ${importedHerbs.length} herbs imported successfully`);

        // Create a map of herb names to their ObjectIds
        const herbMap = {};
        importedHerbs.forEach(herb => {
            herbMap[herb.name] = herb._id;
        });

        // Update prescriptions with herb references
        console.log('Linking prescriptions with herbs...');
        const prescriptionsWithRefs = prescriptionsData.map(prescription => {
            const composition = prescription.composition.map(comp => {
                const herbId = herbMap[comp.herbName];
                return {
                    herb: herbId || null,
                    herbName: comp.herbName,
                    dosage: comp.dosage,
                    role: comp.role
                };
            });

            return {
                ...prescription,
                composition
            };
        });

        // Import prescriptions
        console.log('Importing prescriptions...');
        const importedPrescriptions = await Prescription.insertMany(prescriptionsWithRefs);
        console.log(`✓ ${importedPrescriptions.length} prescriptions imported successfully`);

        // Import questions
        console.log('Importing questions...');
        const importedQuestions = await Question.insertMany(questionsData);
        console.log(`✓ ${importedQuestions.length} questions imported successfully`);

        // Import knowledge articles
        console.log('Importing knowledge articles...');
        const importedKnowledge = await Knowledge.insertMany(knowledgeData);
        console.log(`✓ ${importedKnowledge.length} knowledge articles imported successfully`);

        // Import recipes
        console.log('Importing recipes...');
        const importedRecipes = await Recipe.insertMany(recipesData);
        console.log(`✓ ${importedRecipes.length} recipes imported successfully`);

        console.log('\n✅ Data import completed successfully!');
        console.log(`Total herbs: ${importedHerbs.length}`);
        console.log(`Total prescriptions: ${importedPrescriptions.length}`);
        console.log(`Total questions: ${importedQuestions.length}`);
        console.log(`Total knowledge articles: ${importedKnowledge.length}`);
        console.log(`Total recipes: ${importedRecipes.length}`);

        process.exit(0);
    } catch (error) {
        console.error(`❌ Error importing data: ${error.message}`);
        process.exit(1);
    }
};

const destroyData = async () => {
    try {
        await connectDB();

        console.log('Destroying all data...');
        await Herb.deleteMany();
        await Prescription.deleteMany();
        await Recipe.deleteMany();

        console.log('✓ All data destroyed successfully');
        process.exit(0);
    } catch (error) {
        console.error(`❌ Error destroying data: ${error.message}`);
        process.exit(1);
    }
};

// Check command line arguments
if (process.argv[2] === '-d') {
    destroyData();
} else {
    importData();
}
