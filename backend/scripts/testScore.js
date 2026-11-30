// Vérifie que le score IA fonctionne : node scripts/testScore.js   (ou : npm run test:score)
require('dotenv').config();
const { analyzeCv, MODELS_TO_TRY } = require('../scoring');

const jobDescription =
  'Développeur Full-Stack : React, Node.js, Express, PostgreSQL. 3 ans d\'expérience minimum, travail en équipe agile, anglais courant.';
const cases = {
  'CV adapté': 'Amel Trabelsi, ingénieure logiciel. 4 ans d\'expérience en développement web avec React, Node.js, Express et PostgreSQL. Méthode Scrum. Master en informatique, anglais courant.',
  'CV sans rapport': 'Karim Ben Ali, boulanger-pâtissier depuis 8 ans. Pain artisanal, viennoiseries, gestion de stock et de l\'équipe de production. CAP pâtisserie.',
};

(async () => {
  console.log('Modèles testés dans l\'ordre :', MODELS_TO_TRY.join(', '));
  for (const [name, cvText] of Object.entries(cases)) {
    try {
      const r = await analyzeCv({ jobTitle: 'Développeur Full-Stack', jobDescription, cvText });
      console.log(`\n${name} -> ${r.score}/100 (modèle ${r.model})`);
      console.log(`  compétences ${r.skills}, expérience ${r.experience}, formation ${r.education}`);
      console.log(`  ${r.summary}`);
    } catch (err) {
      console.error(`\n${name} -> ÉCHEC : ${err.message}`);
      process.exitCode = 1;
    }
  }
})();
